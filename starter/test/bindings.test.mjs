import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { fixture, editJson, example } from './helpers.mjs';
import { checkBindings } from '../scripts/check-bindings.mjs';

const btn = (d) => join(d, 'specs', 'button.bindings.json');
const has = (errs, prefix) => errs.some((e) => e.startsWith(prefix));

test('example bindings pass', () => {
  assert.deepEqual(checkBindings(example).errors, []);
});

test('B1 fails a primitive in token', () => {
  const d = fixture((d) => editJson(btn(d), (o) => { o.bindings[0].token = 'color.brand.9'; }));
  assert.ok(has(checkBindings(d).errors, 'B1'));
});

test('B1 fails a type mismatch', () => {
  const d = fixture((d) => editJson(btn(d), (o) => { o.bindings.find((b) => b.property === 'radius').token = 'color.border.default'; }));
  assert.ok(checkBindings(d).errors.some((e) => e.includes('property needs dimension')));
});

test('B2 fails a missing pressed binding', () => {
  const d = fixture((d) => editJson(btn(d), (o) => { o.bindings = o.bindings.filter((b) => b.state !== 'pressed'); }));
  assert.ok(has(checkBindings(d).errors, 'B2'));
});

test('B3 fails a label that loses contrast on the fill', () => {
  const d = fixture((d) => editJson(btn(d), (o) => {
    o.bindings.find((b) => b.part === 'label' && b.property === 'color' && !b.state).token = 'color.text.muted';
  }));
  assert.ok(has(checkBindings(d).errors, 'B3'));
});

test('B5 fails a container with no border-width binding', () => {
  const d = fixture((d) => editJson(btn(d), (o) => { o.bindings = o.bindings.filter((b) => !(b.part === 'container' && b.property === 'border-width')); }));
  assert.ok(checkBindings(d).errors.some((e) => e.startsWith('B5') && e.includes('border-width')));
});
