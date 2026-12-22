import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { writeFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fixture, editJson, example, starter } from './helpers.mjs';
import { checkTokens } from '../scripts/check-tokens.mjs';
import { build } from '../scripts/build-tokens.mjs';
import { contrast } from '../scripts/lib/tokens.mjs';

const has = (errs, prefix) => errs.some((e) => e.startsWith(prefix));
const sem = (d) => join(d, 'tokens', 'semantic.json');

test('example system passes every token gate', () => {
  const { errors } = checkTokens(example);
  assert.deepEqual(errors, []);
});

test('WCAG contrast matches known values', () => {
  assert.equal(contrast('#000000', '#ffffff').toFixed(2), '21.00');
  assert.equal(contrast('#767676', '#ffffff').toFixed(2), '4.54');
});

test('N1 fails a camelCase segment', () => {
  const d = fixture((d) => editJson(sem(d), (o) => { o.color.text.onAccent = o.color.text['on-accent']; }));
  assert.ok(has(checkTokens(d).errors, 'N1 color.text.onAccent'));
});

test('N1 fails a role outside the vocabulary', () => {
  const d = fixture((d) => editJson(sem(d), (o) => { o.color.text.brandy = { $value: '{color.neutral.12}', $description: 'A made-up role for the test.' }; }));
  assert.ok(has(checkTokens(d).errors, 'N1 color.text.brandy'));
});

test('N2 fails a semantic token with no description', () => {
  const d = fixture((d) => editJson(sem(d), (o) => { delete o.color.text.muted.$description; }));
  assert.ok(has(checkTokens(d).errors, 'N2 color.text.muted'));
});

test('N3 fails a deprecation without a real replacement', () => {
  const d = fixture((d) => editJson(sem(d), (o) => { o.color.text.muted.$deprecated = 'Use {color.text.subtle}'; }));
  assert.ok(has(checkTokens(d).errors, 'N3 color.text.muted'));
});

test('A1 fails a semantic token holding a raw value, and an unresolved alias', () => {
  const d = fixture((d) => editJson(sem(d), (o) => {
    o.color.text.default.$value = { colorSpace: 'srgb', components: [0, 0, 0], hex: '#000000' };
  }));
  assert.ok(has(checkTokens(d).errors, 'A1 color.text.default'));
  const d2 = fixture((d) => editJson(sem(d), (o) => { o.color.text.danger.$value = '{color.red.99}'; }));
  assert.ok(checkTokens(d2).errors.some((e) => e.startsWith('A1') && e.includes('{color.red.99}')));
});

test('A2 fails a primitive no semantic token uses', () => {
  const d = fixture((d) => editJson(join(d, 'tokens', 'primitives.json'), (o) => {
    o.color.red['3'] = { $value: '#ffdcd8' };
    o.color.teal = { 3: { $value: '#ccf5ee' } };
    o.space['20'] = { $value: { value: 20, unit: 'px' } };
  }));
  const { errors } = checkTokens(d);
  assert.ok(has(errors, 'A2 color.teal.3') && has(errors, 'A2 space.20'));
  assert.ok(!has(errors, 'A2 color.red.3'), 'a ramp in use may keep its other steps');
});

test('C1 fails a text pair under 4.5:1, in dark only', () => {
  const d = fixture((d) => editJson(join(d, 'tokens', 'dark.json'), (o) => { o.color.text.muted.$value = '{color.neutral.11}'; }));
  const errs = checkTokens(d).errors.filter((e) => e.startsWith('C1'));
  assert.ok(errs.length > 0 && errs.every((e) => /-dark\]/.test(e)));
});

test('build is deterministic and --check catches a hand edit', () => {
  const d = fixture();
  execFileSync('node', [join(starter, 'scripts/build-tokens.mjs'), d]);
  execFileSync('node', [join(starter, 'scripts/build-tokens.mjs'), d, '--check']);
  assert.deepEqual(build(d), build(d));
  const css = join(d, 'build', 'web', 'tokens.css');
  writeFileSync(css, readFileSync(css, 'utf8').replace('#1f5fe0', '#ff0000'));
  assert.throws(() => execFileSync('node', [join(starter, 'scripts/build-tokens.mjs'), d, '--check'], { stdio: 'pipe' }));
});

test('primitives never reach the web output', () => {
  const css = build(example)['web/tokens.css'];
  assert.ok(!css.includes('--ds-color-brand-') && !css.includes('--ds-color-neutral-'));
  assert.ok(css.includes('--ds-space-inset-md: 0.75rem'), 'spacing compiles to rem');
  assert.ok(css.includes('--ds-radius-control: 8px'), 'radius stays px');
});

test('A1 checks the value a token has on one platform', () => {
  const at = (v) => checkTokens(fixture((d) => editJson(sem(d), (o) => { o.size.target.min.$extensions['org.design-systems-playbook'].platforms = v; }))).errors;
  assert.ok(at({ android: '{size.49}' }).some((e) => e.startsWith('A1 size.target.min') && e.includes('{size.49}')));
  assert.ok(at({ android: { value: 48, unit: 'px' } }).some((e) => e.includes('is raw')));
  assert.ok(at({ windows: '{size.48}' }).some((e) => e.includes('"windows"')));
});

test('C1 does not hold on-accent text against a pale accent fill', () => {
  const d = fixture((d) => {
    editJson(sem(d), (o) => { o.color.background.accent.subtle = { $value: '{color.neutral.3}', $description: 'Pale accent fill. Carries accent text.' }; });
  });
  assert.deepEqual(checkTokens(d).errors.filter((e) => e.startsWith('C1')), []);
});

test('the designer tool gets its token files, once one is chosen', () => {
  const at = (tool) => build(fixture((d) => editJson(join(d, 'registry', 'registry.json'), (o) => { if (tool) o.system.designTool = tool; })));
  assert.ok(!Object.keys(at()).some((f) => /^(figma|elyx)\//.test(f)));
  const figma = JSON.parse(at('figma')['figma/default-dark.json']);
  assert.equal(figma.color['background/canvas'].$value.hex, '#121212');
  assert.equal(figma.type['label/md/font-family'].$value, 'Inter');
  const elyx = at('elyx');
  assert.match(elyx['elyx/tokens/colors.elyx'], /import "\.\/colors\.dark\.elyx" as dark[\s\S]*@variants\(dark\.colors-dark\)\nexport colors = tokens \{/);
  assert.match(elyx['elyx/tokens/lengths.android.elyx'], /@context\(platform=android\)[\s\S]*target-min: 48px/);
  assert.throws(() => at('sketch'), /designTool/);
});
