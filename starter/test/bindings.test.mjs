import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { fixture, editJson, example } from './helpers.mjs';
import { checkBindings, PROPERTY_TYPES } from '../scripts/check-bindings.mjs';
import { lookup, stateSets } from '../scripts/lib/bindings.mjs';
import { bindingsCss } from '../scripts/lib/bindings-css.mjs';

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

const edit = (fn) => checkBindings(fixture((d) => editJson(btn(d), fn))).errors;
const bg = (o, state) => o.bindings.find((b) => b.part === 'container' && b.property === 'background' && b.state === state);

test('B1 fails an unknown platform, an unknown state in a list, and a cell bound twice', () => {
  assert.ok(edit((o) => { bg(o, 'hover').platforms = ['windows']; }).some((e) => e.startsWith('B1') && e.includes('"windows"')));
  assert.ok(edit((o) => { bg(o, 'hover').state = ['hover', 'busy']; }).some((e) => e.startsWith('B1') && e.includes('"busy"')));
  assert.ok(edit((o) => { o.bindings.push({ ...bg(o, 'pressed'), token: 'color.background.accent' }); }).some((e) => e.includes('bound twice')));
  assert.deepEqual(edit((o) => {
    o.bindings.push({ ...bg(o, 'pressed'), platforms: ['ios'], token: 'color.background.accent' });
    bg(o, 'pressed').platforms = ['web', 'android'];
  }), []);
});

test('B2 lets a text field skip pressed, and nothing else', () => {
  const field = (drop) => edit((o) => {
    o.interaction = 'text-entry';
    o.states = o.states.filter((s) => s.name !== drop);
    o.bindings = o.bindings.filter((b) => b.state !== drop);
  });
  assert.deepEqual(field('pressed'), []);
  assert.ok(has(field('disabled'), 'B2'));
});

test('B3 measures a see-through fill on the page behind it', () => {
  const errors = checkBindings(fixture((d) => {
    editJson(join(d, 'tokens', 'primitives.json'), (o) => { o.color.black.clear = { $value: { colorSpace: 'srgb', components: [0, 0, 0], alpha: 0, hex: '#00000000' } }; });
    editJson(join(d, 'tokens', 'semantic.json'), (o) => { o.color.background.neutral = { $value: '{color.black.clear}', $description: 'No fill: the page shows through.' }; });
    editJson(btn(d), (o) => { bg(o, 'default').token = 'color.background.neutral'; });
  })).errors;
  assert.ok(errors.some((e) => e.startsWith('B3 [default-light]') && e.includes('over color.background.canvas')));
});

test('B3 looks at a press on every prop state, even one the spec never pairs', () => {
  const errors = edit((o) => {
    o.states.push({ name: 'selected', trigger: 'prop' });
    o.bindings.push({ part: 'label', property: 'color', state: 'selected', token: 'color.text.default' });
    o.bindings.push({ part: 'container', property: 'background', state: 'selected', token: 'color.background.surface' });
  });
  assert.ok(errors.some((e) => e.startsWith('B3') && e.includes('selected-pressed')), errors.join('\n'));
});

test('B5 wants padding on both axes', () => {
  assert.ok(edit((o) => { o.bindings = o.bindings.filter((b) => b.property !== 'padding-block'); }).some((e) => e.startsWith('B5') && e.includes('padding-block')));
});

test('states: disabled wins and drops the press, focus beats a prop state, a pair beats both', () => {
  const states = [{ name: 'invalid', trigger: 'prop' }, { name: 'focus', precedence: 60 }, { name: 'pressed', precedence: 70 }, { name: 'disabled', trigger: 'prop' }];
  const b = (state, token) => ({ part: 'p', property: 'color', ...(state && { state }), token });
  const list = [b(['invalid', 'focus'], 'pair'), b('disabled', 'off'), b('pressed', 'press'), b('focus', 'ring'), b('invalid', 'bad'), b(null, 'rest')];
  const at = (bs, ...on) => lookup(bs, 'p', 'color', {}, on, { states }).token;
  assert.equal(at(list), 'rest');
  assert.equal(at(list, 'invalid', 'focus'), 'pair');
  assert.equal(at(list.slice(1), 'invalid', 'focus'), 'ring');
  assert.equal(at(list, 'disabled', 'pressed'), 'off');
  assert.equal(at(list.filter((x) => x.state !== 'disabled'), 'disabled', 'pressed'), 'rest');
  assert.deepEqual(stateSets({ states, bindings: list }), [[], ['invalid'], ['focus'], ['pressed'], ['disabled'], ['invalid', 'focus']]);
});

test('every property in the vocabulary has a web form', () => {
  const spec = (property) => ({
    component: 'x', states: [{ name: 'default' }, { name: 'hover' }],
    bindings: [{ part: 'c', property: 'background', state: 'hover', token: 'color.x' }, { part: 'c', property, token: 'a.b' }],
  });
  for (const property of Object.keys(PROPERTY_TYPES)) assert.doesNotThrow(() => bindingsCss(spec(property)), property);
});

test('web: an app reset does not beat a component, and hover needs a pointer that hovers', () => {
  const css = bindingsCss(JSON.parse(readFileSync(btn(example), 'utf8')));
  for (const line of css.split('\n').filter((l) => /^\s*\S.*(\{|,)$/.test(l) && !l.includes('@media'))) assert.match(line, /^\s*\.ds-button\.ds-button/);
  assert.match(css, /@media \(hover: hover\) \{\n {2}\.ds-button\.ds-button:where\(.*:hover:not\(:disabled, \[aria-disabled="true"\]\)\)/);
  assert.equal(css.match(/:hover:not/g).length, 1);
});

test('a motion binding with nothing to fade hands its timing to the component: a spinner', () => {
  const css = bindingsCss({ component: 'spinner', bindings: [{ part: 'container', property: 'motion', token: 'motion.loader.spin' }] });
  assert.match(css, /--_motion: var\(--ds-motion-loader-spin\);/);
  assert.doesNotMatch(css, /transition/);
});

test('web: a child part with a size or padding counts its own padding and border in it', () => {
  const css = bindingsCss({
    component: 'field',
    web: { parts: { box: '.ds-field__box', label: '.ds-field__label', line: '::after' } },
    bindings: [
      { part: 'box', property: 'min-height', token: 'size.control.md' },
      { part: 'box', property: 'padding-block', token: 'space.inset.sm' },
      { part: 'line', property: 'min-width', token: 'size.control.md' },
      { part: 'label', property: 'color', token: 'color.text.default' },
    ],
  });
  for (const target of ['', ' .ds-field__box', '::after']) assert.ok(css.includes(`.ds-field.ds-field${target} {\n  box-sizing: border-box;\n}`), `${target || 'root'}\n${css}`);
  assert.equal(css.match(/box-sizing/g).length, 3);
});
