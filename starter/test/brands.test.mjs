import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { writeFileSync, readFileSync, unlinkSync } from 'node:fs';
import { fixture, editJson, example } from './helpers.mjs';
import { checkBrands } from '../scripts/check-brands.mjs';
import { checkTokens } from '../scripts/check-tokens.mjs';
import { checkBindings } from '../scripts/check-bindings.mjs';
import { build } from '../scripts/build-tokens.mjs';
import { generate, generateBrand, validateParams } from '../scripts/generate-foundations.mjs';
import { loadTokens, readResolver, resolve, contrast } from '../scripts/lib/tokens.mjs';

const has = (errs, prefix) => errs.some((e) => e.startsWith(prefix));
const resolver = (d) => join(d, 'tokens', 'design-system.resolver.json');
const params = (d, b) => join(d, 'tokens', 'brands', `${b}.params.json`);
const regenerate = (d) => { for (const [f, c] of Object.entries(generate(d))) writeFileSync(join(d, 'tokens', 'brands', f), c); };

test('example passes the second-brand gate', () => {
  assert.deepEqual(checkBrands(example).errors, []);
});

test('resolver: version must be 2025.10', () => {
  const d = fixture((d) => editJson(resolver(d), (o) => { o.version = '2025-10-01'; }));
  assert.throws(() => readResolver(d), /version must be "2025.10"/);
});

test('resolver: a modifier default must be one of its contexts', () => {
  const d = fixture((d) => editJson(resolver(d), (o) => { o.modifiers.theme.default = 'dim'; }));
  assert.throws(() => readResolver(d), /default "dim"/);
});

test('resolver: later sources win, and the brand modifier makes primitives', () => {
  const light = loadTokens(example, { theme: 'light' });
  const dark = loadTokens(example, { theme: 'dark' });
  assert.notEqual(resolve(light, 'color.background.canvas'), resolve(dark, 'color.background.canvas'));
  assert.equal(light['color.brand.9'].tier, 'primitive');
  assert.equal(light['color.background.canvas'].tier, 'semantic');
});

test('SB1 fails when no brand is testOnly', () => {
  const d = fixture((d) => editJson(resolver(d), (o) => { delete o.modifiers.brand.$extensions['org.design-systems-playbook'].testOnly; }));
  assert.ok(has(checkBrands(d).errors, 'SB1'));
});

test('SB2 fails a hand edit to a generated brand file', () => {
  const d = fixture((d) => {
    const f = join(d, 'tokens', 'brands', 'default.json');
    writeFileSync(f, readFileSync(f, 'utf8').replace('#1f5fe0', '#1f5fe1'));
  });
  assert.ok(has(checkBrands(d).errors, 'SB2 tokens/brands/default.json is stale'));
});

test('SB2 fails a brand with no params', () => {
  const d = fixture((d) => unlinkSync(params(d, 'second')));
  assert.ok(has(checkBrands(d).errors, 'SB2 brand "second"'));
});

test('SB3 fails a bound property that ignores the brand', () => {
  const d = fixture((d) => {
    editJson(join(d, 'tokens', 'primitives.json'), (o) => { o.radius = { $type: 'dimension', 8: { $value: { value: 8, unit: 'px' } } }; });
    editJson(join(d, 'tokens', 'semantic.json'), (o) => { o.radius.control.$value = '{radius.8}'; });
    regenerate(d);
  });
  assert.ok(has(checkBrands(d).errors, 'SB3 button container.radius: radius.control'));
});

test('SB3 accepts a brand-fixed token only with a reason', () => {
  const d = fixture((d) => editJson(join(d, 'tokens', 'semantic.json'), (o) => { delete o.border.width.focus.$extensions['org.design-systems-playbook'].reason; }));
  assert.ok(has(checkBrands(d).errors, 'SB3 border.width.focus is marked brand-fixed without a reason'));
});

test('the test brand is gated in every theme but never built', () => {
  const files = Object.keys(build(example));
  assert.ok(files.includes('resolved/default-light.json') && files.includes('resolved/default-dark.json'));
  assert.ok(!files.some((f) => f.includes('second')));
  assert.ok(!build(example)['web/tokens.css'].includes('Serif'));
});

test('a second brand that breaks contrast fails the existing gates', () => {
  const d = fixture((d) => {
    editJson(join(d, 'tokens', 'dark.json'), (o) => { o.color.text['on-accent'].$value = '{color.neutral-dark.6}'; });
    regenerate(d);
  });
  assert.ok(checkTokens(d).errors.some((e) => e.startsWith('C1 [second-dark]')));
  assert.ok(checkBindings(d).errors.some((e) => e.startsWith('B3 [second-dark]')));
});

test('generator: text on a solid fill passes 4.5:1 for any seed', () => {
  const base = JSON.parse(readFileSync(params(example, 'default'), 'utf8'));
  for (const seed of ['#ffe600', '#00c2a8', '#7a00ff', '#ff5a1f', '#9e9e9e', '#0b1f4d', '#f4c2d7']) {
    const doc = generateBrand({ ...base, brand: { seed } }, ['color.brand.9', 'color.brand.10', 'color.brand.on-9', 'color.brand-dark.9', 'color.brand-dark.10', 'color.brand-dark.on-9']);
    for (const r of ['brand', 'brand-dark']) {
      const on = doc.color[r]['on-9'].$value.hex;
      for (const step of ['9', '10']) {
        const ratio = contrast(on, doc.color[r][step].$value.hex);
        assert.ok(ratio >= 4.5, `${seed} ${r}.${step}: ${ratio.toFixed(2)}:1`);
      }
    }
  }
});

test('generator: step 9 is the seed in light, and params are range-checked', () => {
  const p = JSON.parse(readFileSync(params(example, 'default'), 'utf8'));
  assert.equal(generateBrand(p, ['color.brand.9']).color.brand['9'].$value.hex, p.brand.seed);
  assert.ok(validateParams({ ...p, radius: 400 }).some((e) => e.includes('radius')));
  assert.ok(validateParams({ ...p, type: { ...p.type, ratio: 2 } }).some((e) => e.includes('type.ratio')));
});

test('generator: emits only the primitives the semantic layer points at', () => {
  const doc = JSON.parse(generate(example)['default.json']);
  assert.ok(doc.color.brand['9'] && !doc.color.brand['3']);
});

test('generator: the optional controls', () => {
  const p = JSON.parse(readFileSync(params(example, 'default'), 'utf8'));
  const gen = (extra, ...names) => generateBrand({ ...p, ...extra }, names);
  assert.equal(gen({}, 'motion.duration.4').motion.duration['4'].$value.value, 200);
  assert.equal(gen({ motion: { speed: 2 } }, 'motion.duration.12').motion.duration['12'].$value.value, 600);
  assert.equal(gen({ motion: { speed: 0.5 } }, 'motion.duration.1').motion.duration['1'].$value.value, 50);
  const r = gen({ radius: { control: 9999, container: 16 } }, 'radius.1', 'radius.2', 'radius.3').radius;
  assert.deepEqual(['1', '2', '3'].map((k) => r[k].$value.value), [9999, 9999, 16]);
  assert.equal(gen({ hues: { red: '#c62828' } }, 'color.red.9').color.red['9'].$value.hex, '#c62828');
  assert.throws(() => gen({}, 'color.red.9'), /hues has no "red" seed/);
  assert.throws(() => gen({}, 'density.control-height'), /density\.controlHeight/);
  const alpha = (extra) => gen({ depth: { border: 0, shadow: 'soft', ...extra } }, 'shadow-dark.1')['shadow-dark']['1'].$value[0].color.alpha;
  assert.deepEqual([alpha({}), alpha({ darkShadow: 3 })], [0.08, 0.24]);
  assert.ok(validateParams({ ...p, motion: { speed: 9 } }).some((e) => e.includes('motion.speed')));
});

test('generator: a value the system wrote itself is never replaced by an optional one', () => {
  const d = fixture((d) => {
    editJson(join(d, 'tokens', 'primitives.json'), (o) => { o.motion = { duration: { $type: 'duration', 2: { $value: { value: 90, unit: 'ms' } } } }; });
    regenerate(d);
  });
  assert.equal(resolve(loadTokens(d), 'motion.control.fade').duration.value, 90);
});

test('generator: runs in a browser, so the playground and the build share it', () => {
  for (const f of ['foundations.mjs', 'color.mjs', 'oklch.mjs']) assert.ok(!/from 'node:/.test(readFileSync(new URL(`../scripts/lib/${f}`, import.meta.url), 'utf8')), f);
});
