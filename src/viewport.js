import { DEFAULT_GEOMETRY, getHostViewport, layoutForViewport, resolveGeometry } from './layout.js';

export const DEFAULT_VIEWPORT_STORAGE_KEY = 'rokid-ink-pager.viewport';
export const HEADER_AND_PADDING = DEFAULT_GEOMETRY.reservedHeight;
export const LINE_HEIGHT = DEFAULT_GEOMETRY.lineHeight;
export const MIN_VIEWPORT_LINES = 3;
export const MIN_VIEWPORT_HEIGHT = HEADER_AND_PADDING + MIN_VIEWPORT_LINES * LINE_HEIGHT; // 148px
export const HEIGHT_STEP = LINE_HEIGHT; // 28px (1 reading line per step)
export const TOP_STEP = 20;

function _runtimeStore() {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; }
  catch { return null; }
}

function _resolveViewportOptions(options = {}) {
  const g = resolveGeometry(options.geometry || options);
  const minLines = Number.isSafeInteger(options.minLines) && options.minLines >= 1
    ? options.minLines
    : MIN_VIEWPORT_LINES;
  const minHeight = Number.isSafeInteger(options.minHeight) && options.minHeight >= 1
    ? options.minHeight
    : (g.reservedHeight + minLines * g.lineHeight);
  const maxHeight = Number.isSafeInteger(options.maxHeight) && options.maxHeight >= minHeight
    ? options.maxHeight
    : 4096;
  const fallbackHeight = Number.isFinite(options.fallbackHeight) && options.fallbackHeight > 0
    ? Math.floor(options.fallbackHeight)
    : g.fallbackHeight;
  return { geometry: g, minLines, minHeight, maxHeight, fallbackHeight };
}

/** Resolve safe effective viewport box { height, top, maxTop, minHeight, hostHeight }. */
export function resolveViewportBox(hostHeight, pref = { height: null, top: 0 }, options = {}) {
  const cfg = _resolveViewportOptions(options);
  const safeHost = Number.isFinite(hostHeight) && hostHeight > 0 ? Math.floor(hostHeight) : cfg.fallbackHeight;
  const minHeight = Math.min(safeHost, cfg.minHeight);
  const rawHeight = pref && pref.height !== null && pref.height !== undefined ? Math.floor(pref.height) : safeHost;
  const height = Math.max(minHeight, Math.min(safeHost, Number.isFinite(rawHeight) ? rawHeight : safeHost));
  const maxTop = Math.max(0, safeHost - height);
  const rawTop = pref && Number.isFinite(pref.top) ? Math.floor(pref.top) : 0;
  const top = Math.max(0, Math.min(maxTop, rawTop));
  return { height, top, maxTop, minHeight, hostHeight: safeHost };
}

/**
 * Persisted user viewport height and vertical offset settings.
 * Gracefully degrades to session memory if storage is unavailable or throws.
 */
export function createViewportSettings(options = {}) {
  const {
    storageKey = DEFAULT_VIEWPORT_STORAGE_KEY,
    preferenceStore,
  } = options;
  const cfg = _resolveViewportOptions(options);
  const key = typeof storageKey === 'string' && storageKey.length ? storageKey : DEFAULT_VIEWPORT_STORAGE_KEY;
  const validHeight = (value) => value === null
    || (Number.isSafeInteger(value) && value >= cfg.minHeight && value <= cfg.maxHeight);
  const validTop = (value) => Number.isSafeInteger(value) && value >= 0 && value <= cfg.maxHeight;

  let state = { height: null, top: 0 };
  let store = preferenceStore === undefined ? _runtimeStore() : preferenceStore;
  let persistence = 'session';
  try {
    if (!store || typeof store.getItem !== 'function' || typeof store.setItem !== 'function') store = null;
    if (store) {
      const raw = store.getItem(key);
      persistence = 'device';
      if (typeof raw === 'string' && raw.length > 0 && raw.length <= 256) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          && validHeight(parsed.height) && validTop(parsed.top)) {
          state = { height: parsed.height, top: parsed.height === null ? 0 : parsed.top };
        }
      }
    }
  } catch {
    store = null;
    persistence = 'session';
  }

  function persist() {
    if (!store) return;
    try { store.setItem(key, JSON.stringify(state)); }
    catch { store = null; persistence = 'session'; }
  }

  function save(next, hostHeight) {
    if (!next || typeof next !== 'object') return false;
    const box = resolveViewportBox(hostHeight, next, cfg);
    const storedHeight = box.height >= box.hostHeight ? null : box.height;
    const storedTop = storedHeight === null ? 0 : box.top;
    state = { height: storedHeight, top: storedTop };
    persist();
    return true;
  }

  function reset(hostHeight) {
    return save({ height: null, top: 0 }, hostHeight);
  }

  return {
    get() { return { ...state }; },
    persistence() { return persistence; },
    resolve(hostHeight) { return resolveViewportBox(hostHeight, state, cfg); },
    save,
    reset,
  };
}

/**
 * Headless two-step viewport editor state machine ('height' -> 'position').
 * ArrowUp/ArrowDown adjusts height or vertical offset; Enter advances/saves; Backspace goes back/cancels.
 */
export function createViewportEditor(options = {}) {
  const {
    settings = createViewportSettings(options),
    hostViewport,
    geometry = DEFAULT_GEOMETRY,
    minLines = MIN_VIEWPORT_LINES,
    heightStep,
    topStep = TOP_STEP,
    onChange = null,
    onDone = null,
  } = options;
  const g = resolveGeometry(geometry);
  const hStep = Number.isSafeInteger(heightStep) && heightStep >= 1 ? heightStep : g.lineHeight;
  const tStep = Number.isSafeInteger(topStep) && topStep >= 1 ? topStep : TOP_STEP;
  const boxOpts = { geometry: g, minLines };

  let host = hostViewport && Number.isFinite(hostViewport.width) && Number.isFinite(hostViewport.height)
    ? { width: Math.floor(hostViewport.width), height: Math.floor(hostViewport.height) }
    : getHostViewport(undefined, g);
  let mode = null; // null | 'height' | 'position'
  let saved = null;
  let draft = null;

  function buildSnapshot() {
    const active = mode !== null;
    const box = active
      ? resolveViewportBox(host.height, draft, boxOpts)
      : settings.resolve(host.height);
    const layout = layoutForViewport(host.width, box.height, g);
    const isHeight = mode === 'height';
    const title = !active ? '' : (isHeight ? '视窗高度' : '视窗位置');
    const sectionLabel = !active
      ? ''
      : isHeight
        ? `${box.height}px · ${layout.lines}行`
        : (box.maxTop > 0 ? `距顶 ${box.top}/${box.maxTop}px` : '已满屏');
    const guideLines = !active
      ? []
      : isHeight
        ? ['上/下滑：增减高度（每步1行）', '单击：下一步调位置', '双击：取消并恢复']
        : [box.maxTop > 0 ? '上/下滑：上下移动视窗' : '当前已满屏，无需移动位置', '单击：保存并生效', '双击：返回调高度'];
    return {
      active,
      mode,
      viewportEditing: active,
      viewportHeight: box.height,
      viewportTop: box.top,
      viewportMaxTop: box.maxTop,
      viewportMinHeight: box.minHeight,
      hostHeight: box.hostHeight,
      box,
      layout,
      title,
      sectionLabel,
      guideLines,
    };
  }

  function emit() {
    const snap = buildSnapshot();
    if (typeof onChange === 'function') onChange(snap);
    return snap;
  }

  function finish(commit) {
    if (!mode) return buildSnapshot();
    if (commit) {
      settings.save(draft, host.height);
    } else if (saved) {
      settings.save(saved, host.height);
    }
    mode = null;
    saved = null;
    draft = null;
    const snap = buildSnapshot();
    if (typeof onDone === 'function') onDone({ saved: Boolean(commit), ...snap });
    return snap;
  }

  return {
    settings,
    isActive() { return mode !== null; },
    getMode() { return mode; },
    getSnapshot: buildSnapshot,
    open(nextHost) {
      if (nextHost && Number.isFinite(nextHost.width) && Number.isFinite(nextHost.height)) {
        host = { width: Math.floor(nextHost.width), height: Math.floor(nextHost.height) };
      }
      saved = settings.get();
      const box = settings.resolve(host.height);
      draft = { height: box.height, top: box.top };
      mode = 'height';
      return emit();
    },
    setHostViewport(nextHost) {
      if (!nextHost || !Number.isFinite(nextHost.width) || !Number.isFinite(nextHost.height)) return buildSnapshot();
      host = { width: Math.floor(nextHost.width), height: Math.floor(nextHost.height) };
      if (mode) return emit();
      return buildSnapshot();
    },
    step(delta) {
      if (!mode || !Number.isFinite(delta) || delta === 0) return null;
      if (mode === 'height') {
        const change = delta < 0 ? hStep : -hStep;
        const box = resolveViewportBox(host.height, { height: draft.height + change, top: draft.top }, boxOpts);
        draft = { height: box.height, top: box.top };
      } else {
        const change = delta < 0 ? -tStep : tStep;
        const box = resolveViewportBox(host.height, { height: draft.height, top: draft.top + change }, boxOpts);
        draft = { height: box.height, top: box.top };
      }
      return emit();
    },
    confirm() {
      if (mode === 'height') {
        mode = 'position';
        return emit();
      }
      if (mode === 'position') return finish(true);
      return null;
    },
    back() {
      if (mode === 'position') {
        mode = 'height';
        return emit();
      }
      if (mode === 'height') return finish(false);
      return null;
    },
    cancel() {
      return finish(false);
    },
    handleKey(code) {
      if (!mode) return false;
      if (code === 'ArrowUp') { this.step(-1); return true; }
      if (code === 'ArrowDown') { this.step(1); return true; }
      if (code === 'Enter') { this.confirm(); return true; }
      if (code === 'Backspace') { this.back(); return true; }
      return false;
    },
  };
}
