import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_GEOMETRY,
  getAgentLayout,
  getHostViewport,
  highlightLineFields,
  layoutForViewport,
  lineFields,
  MAX_READER_LINES,
  menuWindow,
  resolveGeometry,
} from '../src/layout.js';

test('getAgentLayout uses host viewport with safe 480x352 fallback and 1-column safety margin', () => {
  assert.deepEqual(getAgentLayout(), { columns: 21, lines: 10 });
  assert.deepEqual(getAgentLayout({ innerWidth: 448, innerHeight: 352 }), { columns: 19, lines: 10 });
  assert.deepEqual(getAgentLayout({ innerWidth: 480, innerHeight: 512 }), { columns: 21, lines: 16 });
  assert.deepEqual(getAgentLayout({ innerWidth: 480, innerHeight: 640 }), { columns: 21, lines: 16 });
  assert.deepEqual(getAgentLayout({ innerWidth: NaN, innerHeight: 0 }), { columns: 21, lines: 10 });
  assert.deepEqual(getAgentLayout({ get innerWidth() { throw new Error('unavailable'); } }), { columns: 21, lines: 10 });
  assert.deepEqual(getHostViewport({ innerWidth: 480.9, innerHeight: 640.2 }), { width: 480, height: 640 });
});

test('custom geometry overrides recompute reservedHeight and layout bounds cleanly', () => {
  const custom = resolveGeometry({ paddingY: 12, headerHeight: 20, headerGap: 6, lineHeight: 24, maxLines: 20 });
  assert.equal(custom.reservedHeight, 50);
  assert.deepEqual(layoutForViewport(480, 350, custom), { columns: 21, lines: 12 });
  assert.equal(DEFAULT_GEOMETRY.maxLines, MAX_READER_LINES);
});

test('menuWindow keeps focused choiceIndex inside compact custom viewport heights', () => {
  assert.deepEqual(menuWindow(6, 0, 352), { menuStart: 0, menuEnd: 6, capacity: 7 });
  assert.deepEqual(menuWindow(6, 0, 148), { menuStart: 0, menuEnd: 2, capacity: 2 });
  assert.deepEqual(menuWindow(6, 3, 148), { menuStart: 2, menuEnd: 4, capacity: 2 });
  assert.deepEqual(menuWindow(6, 5, 148), { menuStart: 4, menuEnd: 6, capacity: 2 });
});

test('lineFields populates all 16 static slots, strips trailing newlines, and clears unused slots', () => {
  const fields = lineFields(['自创一行\r\n', '第二行\n']);
  assert.equal(Object.keys(fields).length, 16);
  assert.equal(fields.line1, '自创一行');
  assert.equal(fields.line2, '第二行');
  for (let i = 3; i <= 16; i++) assert.equal(fields[`line${i}`], '');
});

test('highlightLineFields slices exact UTF-16 spans across multiple lines and supports both start/end and start_utf16/end_utf16', () => {
  const rawLines = ['前文（诗15:\n', '1）后文\n'];
  const fields = highlightLineFields(rawLines, 100, [{ start: 103, end: 109 }]);
  assert.equal(fields.line1Pre, '前文（');
  assert.equal(fields.line1Hl, '诗15:');
  assert.equal(fields.line1Post, '');
  assert.equal(fields.line2Pre, '');
  assert.equal(fields.line2Hl, '1');
  assert.equal(fields.line2Post, '）后文');
  for (let i = 3; i <= 16; i++) {
    assert.equal(fields[`line${i}Pre`], '');
    assert.equal(fields[`line${i}Hl`], '');
    assert.equal(fields[`line${i}Post`], '');
  }

  // Whitespace-separated adjacent ranges merge; disjoint ranges on the same line retain the first range.
  const merged = highlightLineFields(['AA BB CC DD\n'], 0, [
    { start_utf16: 0, end_utf16: 2 },
    { start_utf16: 3, end_utf16: 5 },
    { start_utf16: 9, end_utf16: 11 },
  ]);
  assert.equal(merged.line1Pre, '');
  assert.equal(merged.line1Hl, 'AA BB');
  assert.equal(merged.line1Post, ' CC DD');
});
