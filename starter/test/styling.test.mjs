import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fixture, editJson, example, starter } from './helpers.mjs';
import { build } from '../scripts/build-tokens.mjs';
import { checkBindings } from '../scripts/check-bindings.mjs';
import { checkTokens } from '../scripts/check-tokens.mjs';
import { bindingsCss } from '../scripts/lib/bindings-css.mjs';
import { cssRules } from '../scripts/lib/css.mjs';

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { /* optional */ }
const skip = !chromium && 'playwright not installed';

const EXT = 'org.design-systems-playbook';
const btn = (d) => join(d, 'specs', 'button.bindings.json');
const stop = (token, position) => ({ color: `{${token}}`, position });
// Give the example's gradient token stops. The button then draws it over its fill.
const withGradient = (stops, angle = 180, more = () => {}) => fixture((d) => {
  editJson(join(d, 'tokens', 'semantic.json'), (o) => {
    o.gradient.control.fill = { $value: stops, $description: 'A gradient for this test.', ...(angle === null ? {} : { $extensions: { [EXT]: { gradient: { angle } } } }) };
  });
  more(d);
});
const SAFE = [stop('color.background.accent', 0), stop('color.background.accent.hover', 1)];

test('a gradient reaches web, iOS and Android with its angle and themed stops', () => {
  const d = withGradient(SAFE, 135);
  assert.deepEqual(checkTokens(d).errors, []);
  const out = build(d);
  assert.match(out['web/tokens.css'], /--ds-gradient-control-fill: linear-gradient\(135deg, #[0-9a-f]{6} 0%, #[0-9a-f]{6} 100%\);/);
  assert.match(out['web/components/button.css'], /background-image: var\(--ds-gradient-control-fill\);/);
  assert.match(out['ios/DSTokens.swift'], /Gradient\.Stop\(color: \.dsGradientControlFillStop1, location: 0\),[\s\S]*\], angle: 135\)/);
  assert.equal(JSON.parse(out['ios/Colors.xcassets/gradient-control-fill-stop-1.colorset/Contents.json']).colors.length, 2);
  assert.match(out['android/DsTokens.kt'], /DsGradientStop\(1f, colors\.gradientControlFillStop2\),\n {4}\), 135f\)/);
});

test('a gradient in one theme only is clear in the other, and stops that do not line up are refused', () => {
  const dark = (value) => (d) => editJson(join(d, 'tokens', 'dark.json'), (o) => { o.gradient = { $type: 'gradient', control: { fill: { $value: value } } }; });
  const out = build(withGradient(SAFE, 180, dark([])));
  const { colors } = JSON.parse(out['ios/Colors.xcassets/gradient-control-fill-stop-1.colorset/Contents.json']);
  assert.deepEqual(colors.map((c) => c.color.components.alpha), ['1.000', '0.000']);
  assert.match(out['web/tokens.css'], /\[data-theme="dark"\] \{[\s\S]*--ds-gradient-control-fill: none;/);
  assert.throws(() => build(withGradient(SAFE, 180, dark([SAFE[0], stop('color.background.accent', 0.5)]))), /same in every theme/);
});

test('A1 fails a gradient with no angle, one stop, stops out of order or a raw colour', () => {
  const fails = (stops, angle, text) => assert.ok(checkTokens(withGradient(stops, angle)).errors.some((e) => e.startsWith('A1 gradient.control.fill') && e.includes(text)), text);
  fails(SAFE, null, 'no direction');
  fails(SAFE.slice(1), 180, 'two stops');
  fails([SAFE[1], SAFE[0]], 180, 'order');
  fails([SAFE[0], { color: { colorSpace: 'srgb', components: [1, 0, 0], hex: '#ff0000' }, position: 1 }], 180, 'raw');
});

test('B3 measures text at every stop of a gradient, and between them', () => {
  const at = (stops, more) => checkBindings(withGradient(stops, 180, more)).errors.filter((e) => e.startsWith('B3'));
  assert.deepEqual(at(SAFE), []);
  assert.ok(at([SAFE[0], stop('color.background.canvas', 1)]).some((e) => e.includes('worst point of gradient.control.fill')), 'a stop in the last place');
  assert.ok(at([SAFE[0], stop('color.background.canvas', 0.5), stop('color.background.accent', 1)]).length, 'a stop in the middle');
  // Grey passes on white and on black, and vanishes on the grey halfway.
  const middle = at([stop('color.test.white', 0), stop('color.test.black', 1)], (d) => {
    editJson(join(d, 'tokens', 'primitives.json'), (o) => {
      const c = (v, hex) => ({ $value: { colorSpace: 'srgb', components: [v, v, v], hex } });
      o.color.test = { white: c(1, '#ffffff'), black: c(0, '#000000'), grey: c(0.4627, '#767676') };
    });
    editJson(join(d, 'tokens', 'semantic.json'), (o) => { o.color.text['on-accent'].$value = '{color.test.grey}'; });
    editJson(join(d, 'tokens', 'dark.json'), (o) => { delete o.color.text?.['on-accent']; });
    editJson(btn(d), (o) => { o.contrast[0].min = 4.5; });
  });
  assert.ok(middle.some((e) => / 1\.\d\d:1/.test(e)), middle.join('\n'));
});

test('B3 wants a contrast rule when text can sit on a gradient', () => {
  const d = withGradient(SAFE, 180, (d) => editJson(btn(d), (o) => { o.contrast = o.contrast.slice(1); }));
  assert.ok(checkBindings(d).errors.some((e) => e.startsWith('B3 button container.gradient')));
});

// ---- "none"

const none = (property, extra = {}) => (o) => {
  o.bindings = o.bindings.filter((b) => !(b.part === 'container' && b.property === property));
  o.bindings.push({ part: 'container', property, token: 'none', ...extra });
};
const spec = (...edits) => {
  const o = JSON.parse(readFileSync(btn(example), 'utf8'));
  for (const e of edits) e(o);
  return o;
};

test('"none" is a value on every platform, and only where nothing is a look', () => {
  const d = fixture((d) => editJson(btn(d), (o) => { for (const p of ['background', 'border-color', 'border-width', 'elevation', 'gradient', 'motion']) none(p)(o); }));
  assert.ok(!checkBindings(d).errors.some((e) => e.startsWith('B1') || e.startsWith('B5')));
  const out = build(d);
  const css = out['web/components/button.css'];
  for (const line of ['background-color: transparent', 'border-width: 0', 'box-shadow: none', 'background-image: none', 'transition: none']) assert.ok(css.includes(`${line};`), line);
  assert.match(out['ios/DSButtonTokens.swift'], /containerBackground\(.*\) -> Color \{ Color\.clear \}/);
  assert.match(out['ios/DSButtonTokens.swift'], /containerMotion\(.*\) -> Animation\? \{ nil \}/);
  assert.match(out['android/DsButtonTokens.kt'], /containerElevation\(.*\): List<DsShadow> = emptyList\(\)/);
  assert.match(out['android/DsButtonTokens.kt'], /containerMotion\(.*\): DsTransition\? = null/);
  const bad = fixture((d) => editJson(btn(d), (o) => { o.bindings.find((b) => b.property === 'typography').token = 'none'; }));
  assert.ok(checkBindings(bad).errors.some((e) => e.startsWith('B1') && e.includes('"none" is not a value for typography')));
});

test('B3 measures text on a background of none against the page', () => {
  const d = fixture((d) => editJson(btn(d), none('background')));
  assert.ok(checkBindings(d).errors.some((e) => e.startsWith('B3') && e.includes('over color.background.canvas')));
});

test('B6 fails a bound nothing that hides a hand-written style', () => {
  const check = (css, edit = () => {}) => checkBindings(fixture((d) => {
    mkdirSync(join(d, 'src/components/button'), { recursive: true });
    writeFileSync(join(d, 'src/components/button/button.css'), css);
    editJson(btn(d), edit);
  })).errors.filter((e) => e.startsWith('B6'));
  assert.equal(check('.ds-button { box-shadow: 0 1px 2px #0003; }').length, 1, 'an empty shadow token');
  assert.match(check('@media (hover: hover) { .ds-button { &:hover { background: linear-gradient(red, blue); } } }')[0], /container\.gradient: gradient\.control\.fill draws nothing/);
  assert.equal(check('.ds-button { background-color: red; }', none('background')).length, 1);
  assert.equal(check('.ds-button { background-color: red; }', none('background', { when: { variant: 'primary' } })).length, 1);
  assert.deepEqual(check('.ds-button { background-color: red; }'), [], 'bound to a colour, so not hidden by nothing');
  assert.deepEqual(check('.ds-button { box-shadow: none; } .ds-button__badge { box-shadow: 0 1px 2px red; } .ds-button-group { box-shadow: 0 1px red; }'), []);
  assert.deepEqual(check('.ds-button { box-shadow: 0 1px 2px red; }', (o) => { o.bindings = o.bindings.filter((b) => b.property !== 'elevation'); }), [], 'not bound at all');
  assert.equal(check('', (o) => { o.web.base['box-shadow'] = '0 1px red'; }).length, 1, 'web.base');
});

test('the stylesheet reader follows nesting and skips keyframes and strings', () => {
  const rules = cssRules('/* .x{} */ @keyframes a { to { opacity: 1 } } .a { color: red; content: "}"; .b & { top: 0 } @media print { left: 0 } }');
  assert.deepEqual(rules.map((r) => [r.selector, r.decls.map((x) => x[0]).join()]), [['.b .a', 'top'], ['.a', 'left'], ['.a', 'color,content']]);
});

// ---- motion that plays once

const once = (o) => o.bindings.push({ part: 'container', property: 'motion-once', state: 'pressed', token: 'motion.control.fade' });

test('motion-once plays one time, rests, and starts at rest under reduced motion', () => {
  const css = bindingsCss(spec(once));
  assert.match(css, /--_motion-once: var\(--ds-motion-control-fade\) 1 both;/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\n[\s\S]*?--_motion-once: 0s 1 both;/);
  const out = build(fixture((d) => editJson(btn(d), once)));
  assert.match(out['ios/DSButtonTokens.swift'], /func containerMotionOnce\(.*\) -> Animation\?/);
  assert.match(out['android/DsButtonTokens.kt'], /fun containerMotionOnce\(.*\): DsTransition\?/);
});

test('private properties are registered without inheritance', () => {
  assert.match(bindingsCss(spec(once)), /@property --_motion-once \{\n {2}syntax: "\*";\n {2}inherits: false;\n\}/);
  assert.match(bindingsCss({ component: 'spinner', bindings: [{ part: 'container', property: 'motion', token: 'motion.x' }] }), /@property --_motion \{/);
});

test('in a browser: it ends on the last frame, and a nested component does not play its parent\'s motion', { skip }, async () => {
  const card = { component: 'card', bindings: [{ part: 'container', property: 'motion-once', token: 'motion.control.fade' }] };
  const browser = await chromium.launch();
  try {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ reducedMotion });
      await page.setContent(`<style>:root { --ds-motion-control-fade: 40ms linear 0ms; } @keyframes slide { from { left: 0 } to { left: 100px } }
        ${bindingsCss(card)} .ds-card, .ds-chip { position: relative; animation: slide var(--_motion-once); }</style><div class="ds-card" id="a"><div class="ds-chip" id="b"></div></div>`);
      await page.waitForTimeout(150);
      const [a, b] = await page.evaluate(() => ['a', 'b'].map((id) => getComputedStyle(document.getElementById(id))).map((s) => [s.left, s.animationIterationCount]));
      assert.deepEqual(a, ['100px', '1'], reducedMotion);
      assert.notEqual(b[0], '100px', 'the child took its parent\'s motion');
      await page.close();
    }
  } finally {
    await browser.close();
  }
});
