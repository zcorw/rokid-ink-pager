import { stripLineEnding } from './text-wrap.js';

export const MAX_READER_LINES = 16;

export const DEFAULT_GEOMETRY = Object.freeze({
  fallbackWidth: 480,
  fallbackHeight: 352,
  paddingX: 20,
  paddingY: 16,
  headerHeight: 24,
  headerGap: 8,
  reservedHeight: 64,
  fontSize: 20,
  lineHeight: 28,
  safetyColumns: 1,
  minColumns: 1,
  maxColumns: 60,
  maxLines: MAX_READER_LINES,
  menuItemHeight: 34,
  menuGap: 6,
});

function _posNum(value, fallback) {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function _nonNegNum(value, fallback) {
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

export function resolveGeometry(overrides = {}) {
  const input = overrides && typeof overrides === 'object' ? overrides : {};
  const paddingX = _nonNegNum(input.paddingX, DEFAULT_GEOMETRY.paddingX);
  const paddingY = _nonNegNum(input.paddingY, DEFAULT_GEOMETRY.paddingY);
  const headerHeight = _nonNegNum(input.headerHeight, DEFAULT_GEOMETRY.headerHeight);
  const headerGap = _nonNegNum(input.headerGap, DEFAULT_GEOMETRY.headerGap);
  const hasExplicitReserved = Number.isFinite(input.reservedHeight) && input.reservedHeight >= 0;
  const reservedHeight = hasExplicitReserved
    ? input.reservedHeight
    : (paddingY * 2 + headerHeight + headerGap);
  const minColumns = Math.max(1, Math.floor(_posNum(input.minColumns, DEFAULT_GEOMETRY.minColumns)));
  const maxColumns = Math.max(minColumns, Math.floor(_posNum(input.maxColumns, DEFAULT_GEOMETRY.maxColumns)));
  const maxLines = Math.max(1, Math.floor(_posNum(input.maxLines, DEFAULT_GEOMETRY.maxLines)));
  return {
    fallbackWidth: Math.floor(_posNum(input.fallbackWidth, DEFAULT_GEOMETRY.fallbackWidth)),
    fallbackHeight: Math.floor(_posNum(input.fallbackHeight, DEFAULT_GEOMETRY.fallbackHeight)),
    paddingX,
    paddingY,
    headerHeight,
    headerGap,
    reservedHeight,
    fontSize: _posNum(input.fontSize, DEFAULT_GEOMETRY.fontSize),
    lineHeight: _posNum(input.lineHeight, DEFAULT_GEOMETRY.lineHeight),
    safetyColumns: Math.floor(_nonNegNum(input.safetyColumns, DEFAULT_GEOMETRY.safetyColumns)),
    minColumns,
    maxColumns,
    maxLines,
    menuItemHeight: _posNum(input.menuItemHeight, DEFAULT_GEOMETRY.menuItemHeight),
    menuGap: _nonNegNum(input.menuGap, DEFAULT_GEOMETRY.menuGap),
  };
}

export function getHostViewport(
  viewport = typeof window !== 'undefined' ? window : undefined,
  geometry = DEFAULT_GEOMETRY,
) {
  const g = resolveGeometry(geometry);
  let width = g.fallbackWidth;
  let height = g.fallbackHeight;
  try {
    if (Number.isFinite(viewport?.innerWidth) && viewport.innerWidth > 0) width = Math.floor(viewport.innerWidth);
    if (Number.isFinite(viewport?.innerHeight) && viewport.innerHeight > 0) height = Math.floor(viewport.innerHeight);
  } catch {
    // Hosts without accessible window dimensions retain the configured fallback baseline.
  }
  return { width, height };
}

export function layoutForViewport(width, height, geometry = DEFAULT_GEOMETRY) {
  const g = resolveGeometry(geometry);
  const safeWidth = Number.isFinite(width) && width > 0 ? width : g.fallbackWidth;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : g.fallbackHeight;
  const rawColumns = Math.floor((safeWidth - g.paddingX * 2) / g.fontSize) - g.safetyColumns;
  const rawLines = Math.floor((safeHeight - g.reservedHeight) / g.lineHeight);
  return {
    columns: Math.max(g.minColumns, Math.min(g.maxColumns, rawColumns)),
    lines: Math.max(1, Math.min(g.maxLines, rawLines)),
  };
}

export function getAgentLayout(
  viewport = typeof window !== 'undefined' ? window : undefined,
  geometry = DEFAULT_GEOMETRY,
) {
  const { width, height } = getHostViewport(viewport, geometry);
  return layoutForViewport(width, height, geometry);
}

/** Sliding window [menuStart, menuEnd) keeping choiceIndex visible inside any viewport height. */
export function menuWindow(total, choiceIndex, effectiveHeight = DEFAULT_GEOMETRY.fallbackHeight, geometry = DEFAULT_GEOMETRY) {
  const g = resolveGeometry(geometry);
  const safeTotal = Math.max(0, Math.floor(total || 0));
  const safeHeight = Number.isFinite(effectiveHeight) ? effectiveHeight : g.fallbackHeight;
  const bodyHeight = Math.max(g.menuItemHeight, safeHeight - g.reservedHeight);
  const stride = g.menuItemHeight + g.menuGap;
  const capacity = Math.max(1, Math.floor((bodyHeight + g.menuGap) / stride));
  if (safeTotal <= capacity) return { menuStart: 0, menuEnd: safeTotal, capacity };
  const clamped = Math.max(0, Math.min(safeTotal - 1, choiceIndex || 0));
  const start = Math.max(0, Math.min(safeTotal - capacity, clamped - capacity + 1));
  return { menuStart: start, menuEnd: start + capacity, capacity };
}

/** Populate fixed static scalar line slots (line1..lineN), clearing all unused slots. */
export function lineFields(lines = [], { maxLines = MAX_READER_LINES, stripNewline = true, prefix = 'line' } = {}) {
  const count = Math.max(1, Math.floor(Number.isFinite(maxLines) ? maxLines : MAX_READER_LINES));
  const fields = {};
  for (let i = 0; i < count; i++) {
    const raw = lines[i] || '';
    fields[`${prefix}${i + 1}`] = stripNewline ? stripLineEnding(raw) : raw;
  }
  return fields;
}

function _normalizeHighlightRange(range) {
  if (!range || typeof range !== 'object') return null;
  const start = range.start !== undefined ? range.start : range.start_utf16;
  const end = range.end !== undefined ? range.end : range.end_utf16;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end <= start) return null;
  return { start, end };
}

/**
 * Project UTF-16 highlight ranges onto fixed scalar Pre/Hl/Post slots.
 * Each line holds at most one contiguous highlight triplet (adjacent whitespace-separated ranges merge;
 * multiple disjoint ranges on the same line retain the first range).
 * rawLines should preserve original trailing line terminators so UTF-16 cursor math stays exact.
 */
export function highlightLineFields(
  rawLines = [],
  baseOffset = 0,
  ranges = [],
  { maxLines = MAX_READER_LINES, prefix = 'line' } = {},
) {
  const count = Math.max(1, Math.floor(Number.isFinite(maxLines) ? maxLines : MAX_READER_LINES));
  const fields = {};
  const valid = Array.isArray(ranges)
    ? ranges.map(_normalizeHighlightRange).filter(Boolean).sort((a, b) => a.start - b.start)
    : [];
  let cursor = Number.isSafeInteger(baseOffset) ? baseOffset : 0;
  for (let i = 0; i < count; i++) {
    const key = `${prefix}${i + 1}`;
    const raw = rawLines[i] || '';
    const display = stripLineEnding(raw);
    const lineStart = cursor;
    const lineEnd = cursor + display.length;
    cursor += raw.length;
    let hlStart = -1;
    let hlEnd = -1;
    if (display.length && valid.length) {
      for (const range of valid) {
        if (range.end <= lineStart) continue;
        if (range.start >= lineEnd) break;
        const s = Math.max(0, range.start - lineStart);
        const e = Math.min(display.length, range.end - lineStart);
        if (e <= s) continue;
        if (hlStart < 0) {
          hlStart = s;
          hlEnd = e;
        } else if (/^\s*$/.test(display.slice(hlEnd, s))) {
          hlEnd = Math.max(hlEnd, e);
        }
      }
    }
    if (hlStart >= 0 && hlEnd > hlStart) {
      fields[`${key}Pre`] = display.slice(0, hlStart);
      fields[`${key}Hl`] = display.slice(hlStart, hlEnd);
      fields[`${key}Post`] = display.slice(hlEnd);
    } else {
      fields[`${key}Pre`] = '';
      fields[`${key}Hl`] = '';
      fields[`${key}Post`] = '';
    }
  }
  return fields;
}
