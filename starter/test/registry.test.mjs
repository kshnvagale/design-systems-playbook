import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { fixture, editJson, example } from './helpers.mjs';
import { checkRegistry } from '../scripts/check-registry.mjs';

const reg = (d) => join(d, 'registry', 'registry.json');
const now = new Date('2026-12-21');

test('example registry passes', () => {
  assert.deepEqual(checkRegistry(example, now).errors, []);
});

test('R1 fails an unknown status', () => {
  const d = fixture((d) => editJson(reg(d), (o) => { o.components[0].status = 'ready'; }));
  assert.ok(checkRegistry(d, now).errors.some((e) => e.startsWith('R1')));
});

test('R3 fails when registry variants and bindings options disagree', () => {
  const d = fixture((d) => editJson(reg(d), (o) => { o.components[0].variants.variant.push('ghost'); }));
  assert.ok(checkRegistry(d, now).errors.some((e) => e.startsWith('R3')));
});

test('R4 fails a stable component with no screen reader pass', () => {
  const d = fixture((d) => editJson(reg(d), (o) => { o.components[0].a11y.tested = [o.components[0].a11y.tested[0]]; }));
  const errs = checkRegistry(d, now).errors;
  assert.ok(errs.some((e) => e.includes('desktop screen reader')));
  assert.ok(errs.some((e) => e.includes('mobile screen reader')));
});

test('R4 fails passes older than a year', () => {
  assert.ok(checkRegistry(example, new Date('2028-01-01')).errors.some((e) => e.startsWith('R4')));
});
