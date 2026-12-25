export {
  DEFAULT_OPENING,
  DEFAULT_CLOSING,
  stripLineEnding,
  segmentGraphemes,
  measureGraphemeWidth,
  measureTextWidth,
  wrapLines,
} from './text-wrap.js';

export {
  PagerError,
  isSafeUtf16Boundary,
  isValidUtf16Range,
  validateTextSpans,
  paginateText,
  paginateSections,
  buildAnnotatedPages,
  pageIndexForOffset,
  pageIndexForRange,
  pageIndexForSpan,
  spanForPage,
  createReflowAnchor,
  resolveReflowAnchor,
} from './pagination.js';

export {
  MAX_READER_LINES,
  DEFAULT_GEOMETRY,
  resolveGeometry,
  getHostViewport,
  layoutForViewport,
  getAgentLayout,
  menuWindow,
  lineFields,
  highlightLineFields,
} from './layout.js';

export {
  DEFAULT_VIEWPORT_STORAGE_KEY,
  HEADER_AND_PADDING,
  LINE_HEIGHT,
  MIN_VIEWPORT_LINES,
  MIN_VIEWPORT_HEIGHT,
  HEIGHT_STEP,
  TOP_STEP,
  resolveViewportBox,
  createViewportSettings,
  createViewportEditor,
} from './viewport.js';
