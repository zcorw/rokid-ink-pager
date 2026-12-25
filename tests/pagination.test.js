import test from 'node:test';
import assert from 'node:assert/strict';
import * as srcApi from '../src/index.js';
import * as distApi from '../dist/ink-pager.js';
import {
  buildAnnotatedPages,
  createReflowAnchor,
  isSafeUtf16Boundary,
  isValidUtf16Range,
  pageIndexForOffset,
  pageIndexForRange,
  pageIndexForSpan,
  paginateSections,
  paginateText,
  resolveReflowAnchor,
  spanForPage,
  validateTextSpans,
} from '../src/pagination.js';

function makeAnnotatedSample() {
  let text = '自作の見出し😀\r\n';
  const spans = [];
  for (let i = 1; i <= 12; i++) {
    const body = `第${i}段自作正文😀。かな\u3099と家族👨‍👩‍👧‍👦を保持。`.repeat(4);
    const start = text.length;
    text += body + (i % 2 ? '\r\n' : '\n');
    spans.push({ id: i, start_utf16: start, end_utf16: start + body.length, text: body });
  }
  text += '末尾の脚注。'.repeat(10);
  return { text, spans };
}

test('paginateText preserves exact source text and contiguous UTF-16 offsets', () => {
  const { text } = makeAnnotatedSample();
  const pages = paginateText(text, { columns: 20, lines: 4 });
  assert.equal(pages.map((p) => p.text).join(''), text);
  assert.equal(pages.flatMap((p) => p.lines).join(''), text);
  let cursor = 0;
  for (const [index, page] of pages.entries()) {
    assert.equal(page.index, index);
    assert(page.lines.length >= 1 && page.lines.length <= 4);
    assert.equal(page.start_utf16, cursor);
    assert.equal(page.text, text.slice(page.start_utf16, page.end_utf16));
    assert(!/^[\udc00-\udfff]/.test(page.text));
    assert(!/[\ud800-\udbff]$/.test(page.text));
    cursor = page.end_utf16;
  }
  assert.equal(cursor, text.length);
});

test('paginateSections preserves section order, paragraph boundaries and group-relative UTF-16 ranges', () => {
  const sections = [
    { key: 'intro', label: '引言', paragraphIndex: 0, text: '第一部分测试文本。'.repeat(10) },
    { key: 'body', label: '正文', paragraphIndex: 0, text: '第二部分第一段内容。'.repeat(15) },
    { key: 'body', label: '正文', paragraphIndex: 1, text: '第二部分第二段内容。'.repeat(20) },
  ];
  const pages = paginateSections(sections, { columns: 10, lines: 3 });
  for (const section of sections) {
    const group = pages.filter((p) => p.sectionKey === section.key && p.paragraphIndex === section.paragraphIndex);
    assert.equal(group.map((p) => p.text).join(''), section.text);
    assert.equal(group[0].start_utf16, 0);
    assert.equal(group.at(-1).end_utf16, section.text.length);
  }
});

test('buildAnnotatedPages injects inline prefixes verbatim and remaps span UTF-16 coordinates', () => {
  const { text, spans } = makeAnnotatedSample();
  const result = buildAnnotatedPages(text, spans, {
    columns: 21,
    lines: 6,
    formatPrefix: (span) => `[${span.id}]`,
  });
  assert.equal(result.pages.map((p) => p.text).join(''), result.text);
  for (const span of result.spans) {
    const slice = result.text.slice(span.start_utf16, span.end_utf16);
    assert.equal(slice, `[${span.id}]${span.text}`);
    const pageIdx = pageIndexForSpan(result.pages, result.spans, span.id);
    const page = result.pages[pageIdx];
    assert(page.end_utf16 > span.start_utf16 && page.start_utf16 < span.end_utf16);
  }
  // Header page maps to first span; trailing footer page maps to last span
  assert.equal(spanForPage(result.pages, result.spans, 0).id, 1);
  assert.equal(spanForPage(result.pages, result.spans, result.pages.length - 1).id, 12);
});

test('pageIndexForOffset clamps end-of-text offset to the last page instead of page 0', () => {
  const text = '这是一段测试长文本用于验证偏移定位。'.repeat(25);
  const pages = paginateText(text, { columns: 12, lines: 4 });
  assert(pages.length > 2);
  assert.equal(pageIndexForOffset(pages, 0), 0);
  assert.equal(pageIndexForOffset(pages, pages[1].start_utf16), 1);
  assert.equal(pageIndexForOffset(pages, text.length), pages.length - 1);
  assert.equal(pageIndexForOffset(pages, text.length + 50), pages.length - 1);
});

test('reflow anchor preserves exact section and paragraph position across round-trip layout changes', () => {
  const sections = [
    { key: 'a', label: 'A', paragraphIndex: 0, text: '完全自创的阅读正文。'.repeat(60) },
    { key: 'b', label: 'B', paragraphIndex: 0, text: '第一段解说。'.repeat(50) },
    { key: 'b', label: 'B', paragraphIndex: 1, text: '第二段解说。'.repeat(80) },
  ];
  const oldPages = paginateSections(sections, { columns: 20, lines: 4 });
  const oldIndex = oldPages.findIndex((p) => p.sectionKey === 'b' && p.paragraphIndex === 1) + 2;
  const anchor = createReflowAnchor(oldPages, oldIndex);

  const widePages = paginateSections(sections, { columns: 22, lines: 10 });
  const wideIndex = resolveReflowAnchor(widePages, anchor);
  assert.equal(widePages[wideIndex].sectionKey, 'b');
  assert.equal(widePages[wideIndex].paragraphIndex, 1);
  assert(widePages[wideIndex].start_utf16 <= anchor.offset_utf16);
  assert(anchor.offset_utf16 < widePages[wideIndex].end_utf16);

  const restoredIndex = resolveReflowAnchor(oldPages, anchor);
  assert.equal(restoredIndex, oldIndex, 'round-trip reflow must not drift');
});

test('surrogate pair boundaries and malformed spans fail explicitly', () => {
  const text = '前😀后';
  const split = text.indexOf('😀') + 1;
  assert.equal(isSafeUtf16Boundary(text, split), false);
  assert.equal(isValidUtf16Range(text, { start_utf16: split, end_utf16: split + 1 }), false);
  const pages = paginateText(text, { columns: 10, lines: 2 });
  assert.throws(() => pageIndexForRange(pages, { start_utf16: split, end_utf16: split + 1 }), { code: 'INVALID_TARGET' });
  assert.throws(() => validateTextSpans('abcdef', [
    { start_utf16: 0, end_utf16: 4 },
    { start_utf16: 3, end_utf16: 5 },
  ]), { code: 'INVALID_DATA' });
  assert.throws(() => paginateText('abc', { columns: 0 }), { code: 'INVALID_LAYOUT' });
  assert.throws(() => pageIndexForSpan(pages, [], 'missing'), { code: 'NO_SPAN' });
});

test('single-file bundle dist/ink-pager.js exports the exact same API surface as src/index.js', () => {
  assert.deepEqual(Object.keys(distApi).sort(), Object.keys(srcApi).sort());
  const pages = distApi.paginateText('测试打包产物一致性。'.repeat(10), { columns: 10, lines: 3 });
  assert.equal(pages.map((p) => p.text).join(''), '测试打包产物一致性。'.repeat(10));
});
