export const DEFAULT_OPENING: Set<string>;
export const DEFAULT_CLOSING: Set<string>;
export const MAX_READER_LINES: 16;
export const DEFAULT_VIEWPORT_STORAGE_KEY: 'rokid-ink-pager.viewport';
export const HEADER_AND_PADDING: number;
export const LINE_HEIGHT: number;
export const MIN_VIEWPORT_LINES: number;
export const MIN_VIEWPORT_HEIGHT: number;
export const HEIGHT_STEP: number;
export const TOP_STEP: number;

export interface WrapOptions {
  locale?: string;
  tabWidth?: number;
  opening?: Iterable<string> | Set<string>;
  closing?: Iterable<string> | Set<string>;
  keepDigitsTogether?: boolean;
  overflow?: 'throw' | 'force';
}

export interface GridLayout {
  columns: number;
  lines: number;
}

export interface PaginateOptions extends WrapOptions {
  columns?: number;
  lines?: number;
}

export interface TextRange {
  start_utf16?: number;
  end_utf16?: number;
  start?: number;
  end?: number;
}

export interface TextSpan extends TextRange {
  id?: string | number;
  key?: string | number;
  text?: string;
  [extra: string]: unknown;
}

export interface MappedTextSpan<T extends TextSpan = TextSpan> extends Omit<T, 'start_utf16' | 'end_utf16'> {
  start_utf16: number;
  end_utf16: number;
  source_start_utf16: number;
  source_end_utf16: number;
}

export interface Page {
  index: number;
  text: string;
  lines: string[];
  start_utf16: number;
  end_utf16: number;
}

export interface SectionInput<TMeta = unknown> {
  key?: string | number;
  label?: string;
  paragraphIndex?: number;
  text: string;
  meta?: TMeta;
}

export interface SectionPage<TMeta = unknown> extends Page {
  sectionKey: string;
  sectionLabel: string;
  paragraphIndex: number;
  meta?: TMeta;
}

export interface AnnotatedPagesOptions<T extends TextSpan = TextSpan> extends PaginateOptions {
  formatPrefix?: ((span: T, index: number) => string | null | undefined) | null;
}

export interface AnnotatedPagesResult<T extends TextSpan = TextSpan> {
  text: string;
  spans: MappedTextSpan<T>[];
  pages: Page[];
}

export interface ReflowAnchor {
  sectionKey: string | null;
  paragraphIndex: number;
  offset_utf16: number;
}

export type PagerErrorCode =
  | 'INVALID_LAYOUT'
  | 'INVALID_DATA'
  | 'INVALID_TARGET'
  | 'INVALID_PAGE'
  | 'NO_SPAN';

export class PagerError extends Error {
  readonly code: PagerErrorCode;
  constructor(code: PagerErrorCode, message: string);
}

export interface ReaderGeometry {
  fallbackWidth: number;
  fallbackHeight: number;
  paddingX: number;
  paddingY: number;
  headerHeight: number;
  headerGap: number;
  reservedHeight: number;
  fontSize: number;
  lineHeight: number;
  safetyColumns: number;
  minColumns: number;
  maxColumns: number;
  maxLines: number;
  menuItemHeight: number;
  menuGap: number;
}

export const DEFAULT_GEOMETRY: Readonly<ReaderGeometry>;

export interface ViewportSize {
  width: number;
  height: number;
}

export interface WindowViewportLike {
  innerWidth?: number;
  innerHeight?: number;
}

export interface MenuWindowResult {
  menuStart: number;
  menuEnd: number;
  capacity: number;
}

export interface SlotOptions {
  maxLines?: number;
  stripNewline?: boolean;
  prefix?: string;
}

export interface HighlightSlotOptions {
  maxLines?: number;
  prefix?: string;
}

export interface ViewportPreference {
  height: number | null;
  top: number;
}

export interface ViewportBox {
  height: number;
  top: number;
  maxTop: number;
  minHeight: number;
  hostHeight: number;
}

export interface ViewportBoxOptions {
  geometry?: Partial<ReaderGeometry>;
  minLines?: number;
  minHeight?: number;
  maxHeight?: number;
  fallbackHeight?: number;
  reservedHeight?: number;
  lineHeight?: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface ViewportSettingsOptions extends ViewportBoxOptions {
  storageKey?: string;
  preferenceStore?: StorageLike | null;
}

export interface ViewportSettings {
  get(): ViewportPreference;
  persistence(): 'device' | 'session';
  resolve(hostHeight: number): ViewportBox;
  save(next: ViewportPreference, hostHeight: number): boolean;
  reset(hostHeight: number): boolean;
}

export type ViewportEditorMode = 'height' | 'position' | null;

export interface ViewportEditorSnapshot {
  active: boolean;
  mode: ViewportEditorMode;
  viewportEditing: boolean;
  viewportHeight: number;
  viewportTop: number;
  viewportMaxTop: number;
  viewportMinHeight: number;
  hostHeight: number;
  box: ViewportBox;
  layout: GridLayout;
  title: string;
  sectionLabel: string;
  guideLines: string[];
}

export interface ViewportEditorDoneEvent extends ViewportEditorSnapshot {
  saved: boolean;
}

export interface ViewportEditorOptions extends ViewportSettingsOptions {
  settings?: ViewportSettings;
  hostViewport?: ViewportSize;
  heightStep?: number;
  topStep?: number;
  onChange?: ((snapshot: ViewportEditorSnapshot) => void) | null;
  onDone?: ((event: ViewportEditorDoneEvent) => void) | null;
}

export interface ViewportEditor {
  readonly settings: ViewportSettings;
  isActive(): boolean;
  getMode(): ViewportEditorMode;
  getSnapshot(): ViewportEditorSnapshot;
  open(nextHost?: ViewportSize): ViewportEditorSnapshot;
  setHostViewport(nextHost: ViewportSize): ViewportEditorSnapshot;
  step(delta: number): ViewportEditorSnapshot | null;
  confirm(): ViewportEditorSnapshot | null;
  back(): ViewportEditorSnapshot | null;
  cancel(): ViewportEditorSnapshot;
  handleKey(code: string): boolean;
}

export function stripLineEnding(line: string): string;
export function segmentGraphemes(text: string, options?: { locale?: string }): string[];
export function measureGraphemeWidth(cluster: string, options?: { tabWidth?: number }): number;
export function measureTextWidth(text: string, options?: { locale?: string; tabWidth?: number }): number;
export function wrapLines(text: string, capacity: number, options?: WrapOptions): string[];

export function isSafeUtf16Boundary(text: string, offset: number): boolean;
export function isValidUtf16Range(text: string, range: TextRange): boolean;
export function validateTextSpans<T extends TextSpan>(
  text: string,
  spans: T[],
  options?: { allowOverlap?: boolean; requireMatch?: boolean }
): T[];
export function paginateText(text: string, options?: PaginateOptions): Page[];
export function paginateSections<TMeta = unknown>(
  sections: SectionInput<TMeta>[],
  options?: PaginateOptions
): SectionPage<TMeta>[];
export function buildAnnotatedPages<T extends TextSpan>(
  text: string,
  spans?: T[],
  options?: AnnotatedPagesOptions<T>
): AnnotatedPagesResult<T>;
export function pageIndexForOffset(pages: Page[], offset: number): number;
export function pageIndexForRange(pages: Page[], range: TextRange): number;
export function pageIndexForSpan<T extends TextSpan>(
  pages: Page[],
  spans: T[],
  idOrPredicate: string | number | ((span: T) => boolean)
): number;
export function spanForPage<T extends TextSpan>(pages: Page[], spans: T[], pageIndex: number): T | null;
export function createReflowAnchor(pages: Array<Page & Partial<SectionPage>>, pageIndex: number): ReflowAnchor | null;
export function resolveReflowAnchor(pages: Array<Page & Partial<SectionPage>>, anchor: ReflowAnchor | null): number;

export function resolveGeometry(overrides?: Partial<ReaderGeometry>): ReaderGeometry;
export function getHostViewport(viewport?: WindowViewportLike, geometry?: Partial<ReaderGeometry>): ViewportSize;
export function layoutForViewport(width: number, height: number, geometry?: Partial<ReaderGeometry>): GridLayout;
export function getAgentLayout(viewport?: WindowViewportLike, geometry?: Partial<ReaderGeometry>): GridLayout;
export function menuWindow(
  total: number,
  choiceIndex: number,
  effectiveHeight?: number,
  geometry?: Partial<ReaderGeometry>
): MenuWindowResult;
export function lineFields(lines?: string[], options?: SlotOptions): Record<string, string>;
export function highlightLineFields(
  rawLines?: string[],
  baseOffset?: number,
  ranges?: TextRange[],
  options?: HighlightSlotOptions
): Record<string, string>;

export function resolveViewportBox(
  hostHeight: number,
  pref?: Partial<ViewportPreference>,
  options?: ViewportBoxOptions
): ViewportBox;
export function createViewportSettings(options?: ViewportSettingsOptions): ViewportSettings;
export function createViewportEditor(options?: ViewportEditorOptions): ViewportEditor;
