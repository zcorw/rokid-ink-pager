import test from 'node:test';
import assert from 'node:assert/strict';
import {
  measureGraphemeWidth,
  measureTextWidth,
  segmentGraphemes,
  stripLineEnding,
  wrapLines,
} from '../src/text-wrap.js';

test('wrapLines retains every character across long CJK text and respects column budget', () => {
  const text = '自作文章の表示試験を続けます。異なる長さの文でも順序を守ります。'.repeat(30);
  const lines = wrapLines(text, 40); // 20 fullwidth columns
  assert.equal(lines.join(''), text);
  for (const line of lines) {
    assert(measureTextWidth(line) <= 40, `line exceeded 40 halfwidth cells: ${line}`);
  }
});

test('mixed Latin uses halfwidth cells relative to CJK fullwidth cells', () => {
  assert.deepEqual(wrapLines('ABCD日本', 4), ['ABCD', '日本']);
  assert.equal(measureTextWidth('ABCD'), 4);
  assert.equal(measureTextWidth('日本'), 4);
});

test('explicit newlines, blank lines, spaces and CRLF reconstruct unchanged', () => {
  const text = '  自作\r\n\r\n文章\n次の行\r末尾  \n';
  const lines = wrapLines(text, 6);
  assert.equal(lines.join(''), text);
  for (const line of lines) {
    assert.doesNotMatch(stripLineEnding(line), /[\r\n]/);
  }
});

test('kinsoku rules avoid opening punctuation at line end and closing punctuation at line start', () => {
  const text = 'あいうえお。かき「くけこ」さしす。';
  const lines = wrapLines(text, 10); // 5 fullwidth columns
  assert.equal(lines[0], 'あいうえ');
  for (const line of lines) {
    assert.doesNotMatch(line, /^[。、」]/);
    assert.doesNotMatch(line, /[「（]$/);
  }
  assert.equal(lines.join(''), text);
});

test('multi-digit markers like [50] stay together when room permits', () => {
  const text = '一二三四五六[50]七八';
  const lines = wrapLines(text, 14); // 7 fullwidth = 14 halfwidth; '一二三四五六' = 12, '[5' would split '50'
  assert.equal(lines.join(''), text);
  assert(!lines[0].endsWith('5'), 'should not split 50 across lines');
});

test('East Asian wide punctuation counts as fullwidth to prevent line overflow', () => {
  const samples = [
    'あいうえおかきくけこさしすせそたちつてと，……なにぬねの。',
    '“中文弯引号测试”——加上破折号与间隔号·看看单行会不会超出列宽。',
  ];
  for (const text of samples) {
    const lines = wrapLines(text, 42); // 21 fullwidth columns
    assert.equal(lines.join(''), text);
    for (const line of lines) {
      assert(Array.from(line).length <= 21, `line exceeded 21 fullwidth chars: ${line}`);
    }
  }
});

test('emoji, flags, combining kana and accented graphemes remain intact', () => {
  const clusters = ['👨‍👩‍👧‍👦', '🇯🇵', '👍🏽', 'か\u3099', 'e\u0301', '1️⃣'];
  const text = clusters.join('');
  assert.deepEqual(segmentGraphemes(text), clusters);
  assert.deepEqual(wrapLines(text, 2), clusters);
  assert.equal(measureGraphemeWidth('👨‍👩‍👧‍👦'), 2);
});

test('fallback without Intl.Segmenter retains emoji, flags and combining graphemes', () => {
  const original = Intl.Segmenter;
  try {
    Intl.Segmenter = undefined;
    const clusters = ['👩🏽‍💻', '🇺🇸', 'か\u3099', 'e\u0301', '1️⃣', 'क\u093e'];
    assert.deepEqual(wrapLines(clusters.join(''), 2), clusters);
  } finally {
    Intl.Segmenter = original;
  }
});

test('oversized grapheme throws by default and advances safely when overflow is force', () => {
  assert.throws(() => wrapLines('\t自作', 2), /exceeds/);
  const forced = wrapLines('\t自作', 2, { overflow: 'force' });
  assert.deepEqual(forced, ['\t', '自', '作']);
  assert.equal(forced.join(''), '\t自作');
});

test('fallback oversized indivisible cluster fails under throw mode', () => {
  const original = Intl.Segmenter;
  try {
    Intl.Segmenter = undefined;
    assert.throws(() => wrapLines('A\u200dB\u200dC', 2), /exceeds/);
  } finally {
    Intl.Segmenter = original;
  }
});

test('empty string returns empty lines and invalid inputs throw explicitly', () => {
  assert.deepEqual(wrapLines('', 10), []);
  assert.throws(() => wrapLines(123, 10), TypeError);
  assert.throws(() => wrapLines('abc', 0), RangeError);
  assert.throws(() => wrapLines('abc', 4, { overflow: 'bad' }), RangeError);
});
