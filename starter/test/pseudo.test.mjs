import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enXA, arXB, expansionFactor } from '../scripts/pseudo-locale.mjs';

test('en-XA accents, brackets and expands short strings most', () => {
  const out = enXA('Pay now');
  assert.match(out, /^\[Þáý ñóŵ/);
  assert.ok(out.length - 2 >= 'Pay now'.length * 2);
  assert.ok(expansionFactor(5) > expansionFactor(80));
});

test('placeholders and tags survive', () => {
  const out = enXA('Hi {name}, you have {count, plural, one {# item} other {# items}} <b>today</b>');
  assert.ok(out.includes('{name}'));
  assert.ok(out.includes('{count, plural, one {# item} other {# items}}'));
  assert.ok(out.includes('<b>') && out.includes('</b>'));
});

test('ar-XB reverses text and keeps placeholders whole', () => {
  assert.equal(arXB('abc {name}'), '{name} cba');
});
