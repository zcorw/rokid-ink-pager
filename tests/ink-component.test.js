import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../components/ink-text-viewport/index.ink', import.meta.url), 'utf8');

function parseSetup(sfc) {
  const setup = sfc.match(/<script setup>\s*([\s\S]*?)<\/script>/)?.[1];
  assert(setup, 'SFC must have <script setup>');
  const script = setup.replace(/export default\s+/, 'globalThis.definition = ');
  const context = { String, Number, Boolean, Array, Object };
  vm.runInNewContext(script, context, { timeout: 1000 });
  return context.definition;
}

test('ink-text-viewport declares valid component metadata, 16 static slots and highlight triplets', () => {
  const def = JSON.parse(source.match(/<script def>\s*([\s\S]*?)<\/script>/)[1]);
  assert.equal(def.component, true);

  const comp = parseSetup(source);
  for (let i = 1; i <= 16; i++) {
    assert.equal(comp.properties[`line${i}`].type, String);
    assert.equal(comp.properties[`line${i}Pre`].type, String);
    assert.equal(comp.properties[`line${i}Hl`].type, String);
    assert.equal(comp.properties[`line${i}Post`].type, String);
  }
  assert.equal(comp.properties.rowCount.type, Number);
  assert.equal(comp.properties.viewportEditing.type, Boolean);

  const events = [];
  comp.methods.onViewportTap.call({ triggerEvent: (name) => events.push(name) });
  assert.deepEqual(events, ['viewporttap']);
});

test('ink-text-viewport template and CSS enforce rowCount gating and single-line anti-overflow rules', () => {
  const template = source.match(/<template>\s*([\s\S]*?)<\/template>/)[1];
  const style = source.match(/<style>\s*([\s\S]*?)<\/style>/)[1];

  for (let i = 0; i < 16; i++) {
    assert.match(template, new RegExp(`rowCount > ${i} && line${i + 1}Hl`));
    assert.match(template, new RegExp(`\\{\\{line${i + 1}\\}\\}`));
  }
  assert.match(style, /\.body-line\s*\{[^}]*height:\s*28px[^}]*line-height:\s*28px[^}]*white-space:\s*pre[^}]*overflow:\s*hidden/s);
  assert.match(style, /\.viewport-card\.viewport-editing\s*\{[^}]*border:\s*1px solid #40ff5e/s);
});
