import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createViewportEditor,
  createViewportSettings,
  DEFAULT_VIEWPORT_STORAGE_KEY,
  HEIGHT_STEP,
  MIN_VIEWPORT_HEIGHT,
  resolveViewportBox,
  TOP_STEP,
} from '../src/viewport.js';

function memoryStore(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, String(v)),
  };
}

test('resolveViewportBox clamps height and top safely for any host height', () => {
  assert.deepEqual(resolveViewportBox(640, { height: null, top: 0 }), {
    height: 640, top: 0, maxTop: 0, minHeight: MIN_VIEWPORT_HEIGHT, hostHeight: 640,
  });
  assert.deepEqual(resolveViewportBox(640, { height: 260, top: 120 }), {
    height: 260, top: 120, maxTop: 380, minHeight: MIN_VIEWPORT_HEIGHT, hostHeight: 640,
  });
  const clamped = resolveViewportBox(352, { height: 260, top: 500 });
  assert.equal(clamped.top, 92);
  assert.equal(clamped.maxTop, 92);
  assert.equal(resolveViewportBox(640, { height: 50, top: -10 }).height, MIN_VIEWPORT_HEIGHT);
  assert.equal(resolveViewportBox(640, { height: 50, top: -10 }).top, 0);
});

test('createViewportSettings supports custom storageKey, normalizes fullscreen, and degrades on errors', () => {
  const store = memoryStore();
  const key = 'my-agent.viewport';
  const vs = createViewportSettings({ storageKey: key, preferenceStore: store });
  assert.equal(vs.persistence(), 'device');
  assert.equal(vs.save({ height: 260, top: 140 }, 640), true);
  assert.equal(store.values.get(key), JSON.stringify({ height: 260, top: 140 }));

  const restored = createViewportSettings({ storageKey: key, preferenceStore: store });
  assert.deepEqual(restored.get(), { height: 260, top: 140 });

  restored.save({ height: 640, top: 40 }, 640);
  assert.deepEqual(restored.get(), { height: null, top: 0 });

  // Corrupted storage falls back cleanly
  const bad = createViewportSettings({
    preferenceStore: memoryStore({ [DEFAULT_VIEWPORT_STORAGE_KEY]: '{"height":-5,"top":"bad"}' }),
  });
  assert.deepEqual(bad.get(), { height: null, top: 0 });

  // Throwing store degrades cleanly to session memory
  const broken = createViewportSettings({
    preferenceStore: {
      getItem() { return null; },
      setItem() { throw new Error('quota exceeded'); },
    },
  });
  assert.equal(broken.persistence(), 'device');
  broken.save({ height: 260, top: 20 }, 640);
  assert.equal(broken.persistence(), 'session');
  assert.deepEqual(broken.get(), { height: 260, top: 20 });
});

test('createViewportEditor drives height -> position -> save and cancel/back restoration cleanly', () => {
  const store = memoryStore();
  const updates = [];
  const doneEvents = [];
  const settings = createViewportSettings({ storageKey: 'demo.viewport', preferenceStore: store });
  const editor = createViewportEditor({
    settings,
    hostViewport: { width: 480, height: 640 },
    onChange: (snap) => updates.push(snap),
    onDone: (ev) => doneEvents.push(ev),
  });

  editor.open();
  assert.equal(editor.isActive(), true);
  assert.equal(editor.getMode(), 'height');
  assert.equal(updates.at(-1).viewportHeight, 640);

  for (let i = 0; i < 10; i++) editor.handleKey('ArrowDown');
  assert.equal(updates.at(-1).viewportHeight, 640 - 10 * HEIGHT_STEP); // 360

  editor.handleKey('Enter');
  assert.equal(editor.getMode(), 'position');
  for (let i = 0; i < 5; i++) editor.handleKey('ArrowDown');
  assert.equal(updates.at(-1).viewportTop, 5 * TOP_STEP); // 100

  // Backspace returns from position -> height
  assert.equal(editor.handleKey('Backspace'), true);
  assert.equal(editor.getMode(), 'height');

  // Enter -> position -> Enter saves
  editor.handleKey('Enter');
  editor.handleKey('Enter');
  assert.equal(editor.isActive(), false);
  assert.equal(doneEvents.at(-1).saved, true);
  assert.equal(doneEvents.at(-1).viewportHeight, 360);
  assert.equal(doneEvents.at(-1).viewportTop, 100);
  assert.equal(doneEvents.at(-1).layout.lines, 10);
  assert.deepEqual(settings.get(), { height: 360, top: 100 });

  // Reopen, shrink, then cancel via Backspace -> restores 360 / 100
  editor.open();
  editor.handleKey('ArrowDown');
  assert.equal(updates.at(-1).viewportHeight, 360 - HEIGHT_STEP);
  editor.handleKey('Backspace');
  assert.equal(editor.isActive(), false);
  assert.equal(doneEvents.at(-1).saved, false);
  assert.equal(doneEvents.at(-1).viewportHeight, 360);
  assert.equal(doneEvents.at(-1).viewportTop, 100);
});
