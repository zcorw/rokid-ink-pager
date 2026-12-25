import { wrapLines } from './text-wrap.js';

export class PagerError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'PagerError';
    this.code = code;
  }
}

function _isInt(value, minimum = 0) {
  return Number.isSafeInteger(value) && value >= minimum;
}

function _isObj(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function _validateGrid(columns, lines) {
  if (!_isInt(columns, 1) || columns > 1000 || !_isInt(lines, 1) || lines > 1000) {
    throw new PagerError('INVALID_LAYOUT', 'Reader columns and lines must be integers from 1 to 1000');
  }
}

function _readRange(range) {
  if (!_isObj(range)) return null;
  const start = range.start_utf16 !== undefined ? range.start_utf16 : range.start;
  const end = range.end_utf16 !== undefined ? range.end_utf16 : range.end;
  if (!_isInt(start) || !_isInt(end)) return null;
  return { start, end };
}

export function isSafeUtf16Boundary(text, offset) {
  if (typeof text !== 'string' || !_isInt(offset) || offset > text.length) return false;
  if (offset <= 0 || offset >= text.length) return true;
  const previous = text.charCodeAt(offset - 1);
  const next = text.charCodeAt(offset);
  return !(previous >= 0xd800 && previous <= 0xdbff && next >= 0xdc00 && next <= 0xdfff);
}

export function isValidUtf16Range(text, range) {
  if (typeof text !== 'string') return false;
  const parsed = _readRange(range);
  if (!parsed) return false;
  return parsed.end > parsed.start && parsed.end <= text.length
    && isSafeUtf16Boundary(text, parsed.start) && isSafeUtf16Boundary(text, parsed.end);
}

/**
 * Validate UTF-16 annotated spans against source text without altering source characters.
 */
export function validateTextSpans(text, spans, { allowOverlap = false, requireMatch = false } = {}) {
  if (typeof text !== 'string' || !Array.isArray(spans)) {
    throw new PagerError('INVALID_DATA', 'Expected text string and spans array');
  }
  let previousEnd = 0;
  for (const span of spans) {
    const parsed = _readRange(span);
    if (!parsed || !isValidUtf16Range(text, parsed)) {
      throw new PagerError('INVALID_DATA', 'Span has an invalid or split-surrogate UTF-16 range');
    }
    if (!allowOverlap && parsed.start < previousEnd) {
      throw new PagerError('INVALID_DATA', 'Spans must be ordered and non-overlapping');
    }
    if (requireMatch && typeof span.text === 'string' && text.slice(parsed.start, parsed.end) !== span.text) {
      throw new PagerError('INVALID_DATA', 'Span text does not match source slice');
    }
    previousEnd = Math.max(previousEnd, parsed.end);
  }
  return spans;
}

/**
 * Paginate a single text string into strict fixed-line pages with exact UTF-16 offsets.
 * Every page keeps original characters verbatim, including line terminators.
 */
export function paginateText(text, options = {}) {
  if (typeof text !== 'string') throw new PagerError('INVALID_DATA', 'Text must be a string');
  const { columns = 20, lines = 4, ...wrapOptions } = options;
  _validateGrid(columns, lines);
  if (!text.length) return [];
  const wrapped = wrapLines(text, columns * 2, wrapOptions);
  const pages = [];
  let offset = 0;
  for (let i = 0; i < wrapped.length; i += lines) {
    const pageLines = wrapped.slice(i, i + lines);
    const chunk = pageLines.join('');
    pages.push({
      index: pages.length,
      text: chunk,
      lines: pageLines,
      start_utf16: offset,
      end_utf16: offset + chunk.length,
    });
    offset += chunk.length;
  }
  if (offset !== text.length) {
    throw new PagerError('INVALID_DATA', 'Paginated text length does not match source length');
  }
  return pages;
}

/**
 * Paginate ordered logical sections/paragraphs into strict fixed-line pages.
 * Each page records its sectionKey, sectionLabel, paragraphIndex, and section-relative UTF-16 range.
 */
export function paginateSections(sections, options = {}) {
  if (!Array.isArray(sections)) throw new PagerError('INVALID_DATA', 'Sections must be an array');
  const { columns = 20, lines = 4, ...wrapOptions } = options;
  _validateGrid(columns, lines);
  const pages = [];
  for (let s = 0; s < sections.length; s++) {
    const section = sections[s];
    if (!_isObj(section) || typeof section.text !== 'string') {
      throw new PagerError('INVALID_DATA', 'Each section must be an object with a text string');
    }
    if (!section.text.length) continue;
    const sectionKey = section.key !== undefined ? String(section.key) : String(s);
    const sectionLabel = section.label !== undefined ? String(section.label) : '';
    const paragraphIndex = _isInt(section.paragraphIndex) ? section.paragraphIndex : 0;
    const wrapped = wrapLines(section.text, columns * 2, wrapOptions);
    let offset = 0;
    for (let i = 0; i < wrapped.length; i += lines) {
      const pageLines = wrapped.slice(i, i + lines);
      const chunk = pageLines.join('');
      const page = {
        index: pages.length,
        sectionKey,
        sectionLabel,
        paragraphIndex,
        text: chunk,
        lines: pageLines,
        start_utf16: offset,
        end_utf16: offset + chunk.length,
      };
      if (section.meta !== undefined) page.meta = section.meta;
      pages.push(page);
      offset += chunk.length;
    }
    if (offset !== section.text.length) {
      throw new PagerError('INVALID_DATA', 'Section paginated length does not match source length');
    }
  }
  return pages;
}

/**
 * Build display pages with optional inline prefix markers injected before annotated spans
 * (e.g., verse numbers `[1]`, section tags) while preserving every source character verbatim
 * and remapping all span UTF-16 coordinates to the display text.
 */
export function buildAnnotatedPages(text, spans = [], options = {}) {
  if (typeof text !== 'string') throw new PagerError('INVALID_DATA', 'Text must be a string');
  const { columns = 20, lines = 4, formatPrefix = null, ...wrapOptions } = options;
  _validateGrid(columns, lines);
  validateTextSpans(text, spans, { allowOverlap: false });

  if (typeof formatPrefix !== 'function') {
    const normalizedSpans = spans.map((span) => {
      const parsed = _readRange(span);
      return {
        ...span,
        start_utf16: parsed.start,
        end_utf16: parsed.end,
        source_start_utf16: parsed.start,
        source_end_utf16: parsed.end,
      };
    });
    return {
      text,
      spans: normalizedSpans,
      pages: paginateText(text, { columns, lines, ...wrapOptions }),
    };
  }

  let displayText = '';
  let cursor = 0;
  const mappedSpans = [];
  for (let i = 0; i < spans.length; i++) {
    const span = spans[i];
    const parsed = _readRange(span);
    if (parsed.start > cursor) displayText += text.slice(cursor, parsed.start);
    const displayStart = displayText.length;
    const prefix = formatPrefix(span, i);
    if (prefix !== null && prefix !== undefined && prefix !== '') {
      if (typeof prefix !== 'string') {
        throw new PagerError('INVALID_DATA', 'formatPrefix must return a string, null, or undefined');
      }
      displayText += prefix;
    }
    displayText += text.slice(parsed.start, parsed.end);
    const displayEnd = displayText.length;
    cursor = parsed.end;
    mappedSpans.push({
      ...span,
      start_utf16: displayStart,
      end_utf16: displayEnd,
      source_start_utf16: parsed.start,
      source_end_utf16: parsed.end,
    });
  }
  if (cursor < text.length) displayText += text.slice(cursor);

  return {
    text: displayText,
    spans: mappedSpans,
    pages: paginateText(displayText, { columns, lines, ...wrapOptions }),
  };
}

function _reconstructPages(pages) {
  if (!Array.isArray(pages) || !pages.length) {
    throw new PagerError('INVALID_DATA', 'Pages must be a non-empty array');
  }
  let end = 0;
  let text = '';
  for (const page of pages) {
    if (!_isObj(page) || page.start_utf16 !== end || typeof page.text !== 'string'
      || !page.text.length || page.end_utf16 !== end + page.text.length) {
      throw new PagerError('INVALID_DATA', 'Pages must form a contiguous UTF-16 sequence');
    }
    end = page.end_utf16;
    text += page.text;
  }
  return text;
}

/** Locate the page containing a UTF-16 offset, clamping out-of-end offsets to the last page. */
export function pageIndexForOffset(pages, offset) {
  const text = _reconstructPages(pages);
  if (!_isInt(offset)) throw new PagerError('INVALID_TARGET', 'Offset must be a non-negative integer');
  if (offset >= text.length) return pages.length - 1;
  const idx = pages.findIndex((page) => page.end_utf16 > offset);
  return idx >= 0 ? idx : pages.length - 1;
}

/** Locate the first page overlapping a verified UTF-16 range. */
export function pageIndexForRange(pages, range) {
  const text = _reconstructPages(pages);
  if (!isValidUtf16Range(text, range)) {
    throw new PagerError('INVALID_TARGET', 'Target UTF-16 range is invalid or splits a surrogate pair');
  }
  const parsed = _readRange(range);
  const result = pages.findIndex((page) => page.end_utf16 > parsed.start && page.start_utf16 < parsed.end);
  if (result < 0) throw new PagerError('INVALID_TARGET', 'Target range does not overlap any page');
  return result;
}

/** Locate the first page overlapping a span identified by id/key or predicate function. */
export function pageIndexForSpan(pages, spans, idOrPredicate) {
  if (!Array.isArray(spans)) throw new PagerError('INVALID_DATA', 'Spans must be an array');
  const matcher = typeof idOrPredicate === 'function'
    ? idOrPredicate
    : (item) => item && (item.id === idOrPredicate || item.key === idOrPredicate);
  const span = spans.find(matcher);
  if (!span) throw new PagerError('NO_SPAN', 'Matching span not found');
  return pageIndexForRange(pages, span);
}

/**
 * Find the active span for a page: keeps the current/next span;
 * header-only pages map to the first span and trailing notes map to the last span.
 */
export function spanForPage(pages, spans, pageIndex) {
  if (!Array.isArray(pages) || !_isInt(pageIndex) || pageIndex >= pages.length) {
    throw new PagerError('INVALID_PAGE', 'Page index is out of range');
  }
  if (!Array.isArray(spans) || !spans.length) return null;
  const start = pages[pageIndex].start_utf16;
  return spans.find((span) => {
    const parsed = _readRange(span);
    return parsed && parsed.end > start;
  }) || spans[spans.length - 1];
}

/** Capture a layout-independent reading anchor for lossless reflow across viewport changes. */
export function createReflowAnchor(pages, pageIndex) {
  if (!Array.isArray(pages) || !pages.length) return null;
  const clamped = Math.max(0, Math.min(pages.length - 1, _isInt(pageIndex) ? pageIndex : 0));
  const page = pages[clamped];
  return {
    sectionKey: page.sectionKey !== undefined ? page.sectionKey : null,
    paragraphIndex: _isInt(page.paragraphIndex) ? page.paragraphIndex : 0,
    offset_utf16: _isInt(page.start_utf16) ? page.start_utf16 : 0,
  };
}

/** Resolve a reflow anchor to the page index in a newly paginated page list. */
export function resolveReflowAnchor(pages, anchor) {
  if (!Array.isArray(pages) || !pages.length || !anchor) return 0;
  const offset = _isInt(anchor.offset_utf16) ? anchor.offset_utf16 : 0;
  const hasSection = anchor.sectionKey !== null && anchor.sectionKey !== undefined;
  let lastMatch = -1;
  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    if (hasSection) {
      if (page.sectionKey !== anchor.sectionKey) continue;
      if ((_isInt(page.paragraphIndex) ? page.paragraphIndex : 0) !== (anchor.paragraphIndex || 0)) continue;
    }
    lastMatch = i;
    if (page.end_utf16 > offset) return i;
  }
  return lastMatch >= 0 ? lastMatch : 0;
}
