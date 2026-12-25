// Grapheme segmentation, East Asian wide-punctuation measurement, and zero-drop line wrapping.

export const DEFAULT_OPENING = new Set(Array.from('（〔［｛〈《「『【〘〖〝‘“«([{'));
export const DEFAULT_CLOSING = new Set(Array.from(
  '、。，．・：；？！‼⁇⁈⁉゛゜ヽヾゝゞ々ー〜～…‥’”）〕］｝〉》」』】〙〗〟»'
  + 'ァィゥェォッャュョヮヵヶぁぃぅぇぉっゃゅょゎ%‰℃°)]},.!?:;'
));

let _markPattern;
try { _markPattern = new RegExp('\\p{Mark}', 'u'); } catch { _markPattern = null; }

function _inRange(point, first, last) {
  return point >= first && point <= last;
}

// Explicit ranges keep fallback grapheme segmentation usable on hosts without Intl.Segmenter or \p{Mark}.
function _isCombining(point) {
  return (_markPattern !== null && _markPattern.test(String.fromCodePoint(point)))
    || _inRange(point, 0x0300, 0x036f) || _inRange(point, 0x0483, 0x0489)
    || _inRange(point, 0x0591, 0x05bd) || point === 0x05bf || _inRange(point, 0x05c1, 0x05c2)
    || _inRange(point, 0x0610, 0x061a) || _inRange(point, 0x064b, 0x065f)
    || point === 0x0670 || _inRange(point, 0x06d6, 0x06ed)
    || _inRange(point, 0x1ab0, 0x1aff) || _inRange(point, 0x1dc0, 0x1dff)
    || _inRange(point, 0x20d0, 0x20ff) || _inRange(point, 0xfe20, 0xfe2f)
    || _inRange(point, 0x3099, 0x309a);
}

function _isExtension(point) {
  return _isCombining(point) || _inRange(point, 0xfe00, 0xfe0f)
    || _inRange(point, 0xe0100, 0xe01ef) || _inRange(point, 0x1f3fb, 0x1f3ff)
    || _inRange(point, 0xe0020, 0xe007f) || point === 0x20e3;
}

function _isRegional(point) {
  return _inRange(point, 0x1f1e6, 0x1f1ff);
}

function _fallbackSegments(value) {
  const result = [];
  let regionalCount = 0;
  for (const character of Array.from(value)) {
    const point = character.codePointAt(0);
    const previous = result[result.length - 1];
    const previousPoints = previous ? Array.from(previous) : [];
    const lastPoint = previousPoints.length ? previousPoints[previousPoints.length - 1].codePointAt(0) : -1;
    const attach = previous && (
      (lastPoint === 0x0d && point === 0x0a)
      || (point !== 0x0d && point !== 0x0a && lastPoint !== 0x0d && lastPoint !== 0x0a
        && (_isExtension(point) || point === 0x200d || lastPoint === 0x200d
          || (_isRegional(point) && regionalCount % 2 === 1)))
    );
    if (attach) result[result.length - 1] += character;
    else result.push(character);
    regionalCount = _isRegional(point) ? regionalCount + 1 : 0;
  }
  return result;
}

function _isWide(point) {
  return _inRange(point, 0x1100, 0x115f)
    || point === 0x00b0 || point === 0x00b7 || point === 0x00d7 || point === 0x00f7
    || _inRange(point, 0x2013, 0x2015) || _inRange(point, 0x2018, 0x201f)
    || point === 0x2025 || point === 0x2026 || point === 0x203b
    || _inRange(point, 0x2190, 0x2199)
    || point === 0x2329 || point === 0x232a
    || _inRange(point, 0x2e80, 0xa4cf) || _inRange(point, 0xac00, 0xd7a3)
    || _inRange(point, 0xf900, 0xfaff) || _inRange(point, 0xfe10, 0xfe19)
    || _inRange(point, 0xfe30, 0xfe6f) || _inRange(point, 0xff01, 0xff60)
    || _inRange(point, 0xffe0, 0xffe6) || _inRange(point, 0x20000, 0x3fffd);
}

function _isEmoji(point) {
  return _inRange(point, 0x1f000, 0x1faff) || _inRange(point, 0x2600, 0x27bf);
}

function _isLineBreak(value) {
  return value === '\n' || value === '\r' || value === '\r\n';
}

function _toCharSet(value, fallback) {
  if (value === undefined) return fallback;
  if (value instanceof Set) return value;
  return new Set(Array.from(value));
}

export function stripLineEnding(line) {
  if (typeof line !== 'string') return '';
  return line.replace(/(?:\r\n|\r|\n)$/, '');
}

export function segmentGraphemes(text, { locale } = {}) {
  if (typeof text !== 'string') throw new TypeError('Text must be a string');
  if (!text.length) return [];
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
      return Array.from(new Intl.Segmenter(locale, { granularity: 'grapheme' }).segment(text), (part) => part.segment);
    }
  } catch {
    // Older or partially implemented hosts still preserve CJK/emoji clusters below.
  }
  return _fallbackSegments(text);
}

export function measureGraphemeWidth(cluster, { tabWidth = 4 } = {}) {
  if (typeof cluster !== 'string' || !cluster.length) return 0;
  const safeTab = Number.isSafeInteger(tabWidth) && tabWidth >= 1 ? tabWidth : 4;
  const points = Array.from(cluster, (character) => character.codePointAt(0));
  if (points.some(_isEmoji) || points.includes(0x20e3)) return 2;
  let result = 0;
  for (const point of points) {
    if (_isExtension(point) || point === 0x200d || point === 0x200b || point === 0x2060 || point === 0xfeff) continue;
    result += point === 0x09 ? safeTab : _isWide(point) ? 2 : 1;
  }
  return result;
}

export function measureTextWidth(text, options = {}) {
  let total = 0;
  for (const cluster of segmentGraphemes(text, options)) {
    if (_isLineBreak(cluster)) continue;
    total += measureGraphemeWidth(cluster, options);
  }
  return total;
}

/**
 * Wrap text into visual lines without losing any character or line terminator.
 * capacity is measured in halfwidth cells (1 CJK fullwidth column = 2 halfwidth cells).
 */
export function wrapLines(text, capacity, options = {}) {
  if (typeof text !== 'string') throw new TypeError('Text must be a string');
  if (!Number.isSafeInteger(capacity) || capacity < 1) {
    throw new RangeError('Line capacity must be a positive integer');
  }
  const {
    locale,
    tabWidth = 4,
    opening,
    closing,
    keepDigitsTogether = true,
    overflow = 'throw',
  } = options;
  if (overflow !== 'throw' && overflow !== 'force') {
    throw new RangeError('overflow must be "throw" or "force"');
  }
  const openingSet = _toCharSet(opening, DEFAULT_OPENING);
  const closingSet = _toCharSet(closing, DEFAULT_CLOSING);
  const tokens = segmentGraphemes(text, { locale });
  const result = [];
  let start = 0;
  while (start < tokens.length) {
    let end = start;
    let used = 0;
    let explicitBreak = false;
    while (end < tokens.length) {
      if (_isLineBreak(tokens[end])) {
        end++;
        explicitBreak = true;
        break;
      }
      const size = measureGraphemeWidth(tokens[end], { tabWidth });
      if (size > capacity) {
        if (overflow === 'force') {
          if (end === start) end++;
          break;
        }
        throw new RangeError('A grapheme exceeds the configured line width');
      }
      if (used + size > capacity) break;
      used += size;
      end++;
    }
    if (!explicitBreak && end < tokens.length) {
      // Prefer a legal kinsoku boundary and keep multi-digit numbers/markers like [50] intact.
      let candidate = end;
      while (candidate > start && (
        openingSet.has(tokens[candidate - 1])
        || closingSet.has(tokens[candidate])
        || (keepDigitsTogether && /^[0-9]$/.test(tokens[candidate - 1]) && /^[0-9]$/.test(tokens[candidate]))
      )) {
        candidate--;
      }
      if (candidate > start) end = candidate;
    }
    if (end === start) throw new RangeError('Unable to advance the reader line');
    result.push(tokens.slice(start, end).join(''));
    start = end;
  }
  return result;
}
