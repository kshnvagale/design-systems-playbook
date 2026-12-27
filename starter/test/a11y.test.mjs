import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { readFileSync, writeFileSync, mkdirSync, symlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fixture as copy, editJson, example, starter } from './helpers.mjs';
import { build } from '../scripts/build-tokens.mjs';

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { /* optional */ }
const skip = !chromium && 'playwright not installed';
const { checkA11y } = await import('../a11y/check-a11y.mjs');

// A .tsx page is bundled inside the system's folder, so it has to find react from there.
const fixture = (mutate) => copy((d) => {
  symlinkSync(join(starter, 'node_modules'), join(d, 'node_modules'));
  mutate?.(d);
});
const has = (errs, prefix) => errs.some((e) => e.startsWith(prefix));
const page = (d) => join(d, 'preview', 'button.tsx');
const editPage = (d, fn) => writeFileSync(page(d), fn(readFileSync(page(d), 'utf8')));
const rebuild = (d) => {
  for (const [f, c] of Object.entries(build(d))) {
    mkdirSync(dirname(join(d, 'build', f)), { recursive: true });
    writeFileSync(join(d, 'build', f), c);
  }
};

test('example components pass axe and their keyboard scripts in every theme', { skip }, async () => {
  const { errors, themes } = await checkA11y(example, { chromium });
  assert.deepEqual(errors, []);
  assert.deepEqual(themes, ['light', 'dark']);
});

test('example Dialog passes its modal keyboard script', { skip }, async () => {
  const { errors } = await checkA11y(example, { chromium });
  assert.ok(!errors.some((e) => e.includes(' dialog ')));
});

test('X1 fails a label that loses contrast, in the theme where it does', { skip }, async () => {
  const d = fixture((d) => {
    editJson(join(d, 'tokens', 'dark.json'), (o) => { o.color.text['on-accent'].$value = '{color.neutral-dark.6}'; });
    rebuild(d);
  });
  const { errors } = await checkA11y(d, { chromium });
  assert.ok(errors.some((e) => e.startsWith('X1 button [dark] color-contrast')));
  assert.ok(!errors.some((e) => e.startsWith('X1 button [light]')));
});

test('K1 and K2 fail a div posing as a button', { skip }, async () => {
  const d = fixture((d) => editPage(d, (s) => s.replace('<Button id="primary">Pay now</Button>', '<div id="primary" className="ds-button" data-variant="primary" data-size="md">Pay now</div>')));
  const { errors } = await checkA11y(d, { chromium });
  assert.ok(has(errors, 'K1 button [light] step 2'));
  assert.ok(has(errors, 'K2 button [light] step 3'));
});

test('K3 fails a focus ring that was removed', { skip }, async () => {
  const d = fixture((d) => editPage(d, (s) => s.replace('<Button id="before"', '<style>{`.ds-button.ds-button:focus-visible { outline: none; }`}</style>\n      <Button id="before"')));
  const { errors } = await checkA11y(d, { chromium });
  assert.ok(has(errors, 'K3 button [light] step 2'));
});

test('K3 accepts a text field ring drawn around its box, and not the box shadow it always has', { skip }, async () => {
  const field = (css) => fixture((d) => {
    writeFileSync(join(d, 'preview', 'dialog.html'), `<!doctype html><html lang="en"><title>Field</title><style>.box { display: inline-flex; box-shadow: 0 1px 2px #000; } input { border: 0; outline: 0; min-height: 24px; } ${css}</style><main><h1>Field</h1><label for="open">Amount</label> <span class="box"><input id="open"></span></main></html>`);
    writeFileSync(join(d, 'specs', 'dialog.keyboard.json'), JSON.stringify({ component: 'dialog', page: 'preview/dialog.html', steps: [{ press: 'Tab', expect: { focused: '#open', focusVisible: true } }] }));
  });
  const run = async (css) => (await checkA11y(field(css), { chromium })).errors.filter((e) => e.includes('dialog'));
  const [ringed, bare] = await Promise.all([run('.box:focus-within { outline: 2px solid #000; }'), run('')]);
  assert.deepEqual(ringed, []);
  assert.ok(has(bare, 'K3 dialog [light] step 1'));
});

// One focusable swatch in a box, with the ring drawn however `css` says.
const ringErrors = async (css, body = '<span class="box"><button id="open">Blue</button></span>', steps = [{ press: 'Tab', expect: { focused: '#open', focusVisible: true } }]) => {
  const d = fixture((d) => {
    writeFileSync(join(d, 'preview', 'dialog.html'), `<!doctype html><html lang="en"><title>Ring</title><style>.box { display: inline-flex; padding: 8px; } button, input { border: 0; outline: 0; min-height: 24px; color: #000; background: #fff; } ${css}</style><main><h1>Ring</h1>${body}</main></html>`);
    writeFileSync(join(d, 'specs', 'dialog.keyboard.json'), JSON.stringify({ component: 'dialog', page: 'preview/dialog.html', steps }));
  });
  return (await checkA11y(d, { chromium })).errors.filter((e) => e.startsWith('K3 dialog [light]'));
};

test('K3 wants exactly one ring: two fail', { skip }, async () => {
  const field = '<label for="open">Amount</label> <span class="box"><input id="open"></span>';
  const twice = await Promise.all([
    ringErrors('#open:focus-visible { outline: 2px solid #000; box-shadow: 0 0 0 4px #05f; }'),
    ringErrors('#open:focus-visible { outline: 2px solid #000; } .box:focus-within { box-shadow: 0 0 0 2px #05f; }'),
    ringErrors('#open:focus-visible { outline: auto; } .box:focus-within { outline: 2px solid #05f; }', field),
    ringErrors('#open { position: relative; } #open:focus-visible { outline: 2px solid #000; } #open:focus-visible::after { content: ""; position: absolute; inset: -6px; outline: 2px solid #05f; }'),
  ]);
  for (const [i, errors] of twice.entries()) {
    assert.equal(errors.length, 1, `case ${i}: ${errors}`);
    assert.match(errors[0], /2 focus rings/);
  }
});

test('K3 does not take a resting shadow for a ring', { skip }, async () => {
  const errors = await ringErrors('#open { box-shadow: 0 1px 2px #000; }');
  assert.match(errors.join(), /no visible focus indicator/);
});

test('K3 accepts one ring next to a gap, a resting shadow, a clear outline or a selected look', { skip }, async () => {
  const swatch = '<button id="open" aria-pressed="false" onclick="this.setAttribute(\'aria-pressed\', true)">Blue</button>';
  const once = await Promise.all([
    ringErrors('#open:focus-visible { box-shadow: 0 0 0 2px #fff, 0 0 0 4px #05f; outline: 2px solid transparent; }'),
    ringErrors('#open { box-shadow: 0 1px 2px #000; } #open:focus-visible { outline: 2px solid #05f; }'),
    ringErrors('#open { position: relative; } #open:focus-visible::after { content: ""; position: absolute; inset: -4px; outline: 2px solid #05f; }'),
    ringErrors('#open[aria-pressed="true"] { box-shadow: inset 0 0 0 2px #000; } #open:focus-visible { outline: 2px solid #05f; }', swatch, [{ press: 'Tab' }, { press: 'Enter', expect: { focused: '#open', activated: '#open', focusVisible: true } }]),
  ]);
  assert.deepEqual(once, [[], [], [], []]);
});

test('K4 fails a dialog that is not modal: focus escapes behind it and Escape does nothing', { skip }, async () => {
  const d = fixture((d) => {
    const p = join(d, 'preview', 'dialog.html');
    writeFileSync(p, readFileSync(p, 'utf8').replace('dialog.showModal()', 'dialog.show()'));
  });
  const { errors } = await checkA11y(d, { chromium });
  assert.ok(errors.some((e) => e.startsWith('K4 dialog [light]') && e.includes('escaped')));
  assert.ok(errors.some((e) => e.startsWith('K4 dialog [light]') && e.includes('still open')));
});

test('B5 lets a scrim bind background only, and child parts get their own selectors', () => {
  const css = build(example)['web/components/dialog.css'];
  assert.ok(css.includes('.ds-dialog.ds-dialog::backdrop {\n  background-color: var(--ds-color-overlay-default);'));
  assert.ok(css.includes('.ds-dialog.ds-dialog .ds-dialog__title {'));
});

test('build emits binding CSS from the bindings file, tokens only', () => {
  const css = build(example)['web/components/button.css'];
  assert.ok(css.includes('background-color: var(--ds-color-background-accent);'));
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(css), 'no literal colours');
  assert.ok(css.lastIndexOf(':disabled') > css.lastIndexOf(':hover'), 'disabled comes after hover so it wins');
});

test('X0 fails a page that does not render the built component, and one that does not build', { skip }, async () => {
  const d = fixture((d) => editJson(join(d, 'specs', 'button.keyboard.json'), (o) => { o.page = 'preview/button.html'; }));
  assert.ok(has((await checkA11y(d, { chromium })).errors, 'X0 button: preview/button.html does not import src/components/button/'));
  const d2 = fixture((d) => editPage(d, () => 'export default ('));
  assert.ok((await checkA11y(d2, { chromium })).errors.some((e) => e.startsWith('X0 button') && e.includes('does not build')));
});

test('X2 measures text on a gradient, which axe leaves undecided', { skip }, async () => {
  const on = (stops) => fixture((d) => editPage(d, (s) => s.replace('<main style={{', `<main style={{ backgroundImage: 'linear-gradient(${stops})', color: '#ffffff',`).replace('<Button id="before"', '<p>Total</p>\n      <Button id="before"')));
  const pale = (await checkA11y(on('#1f5fe0, #ffffff'), { chromium })).errors;
  assert.ok(pale.some((e) => e.startsWith('X2 button [light] p:')), pale.join('\n'));
  assert.ok(!has((await checkA11y(on('#003a8c, #002a66'), { chromium })).errors, 'X2'));
});

test('colours are read after a theme fade has finished', { skip }, async () => {
  const d = fixture((d) => editPage(d, (s) => s.replace('<Button id="before"', '<style>{`:root, p { background: var(--ds-color-background-canvas); color: var(--ds-color-text-default); transition: background-color 2s linear, color 2s linear; }`}</style>\n      <p>Total</p>\n      <Button id="before"')));
  assert.deepEqual((await checkA11y(d, { chromium })).errors, []);
});

test('design/preview.html is checked too', { skip }, async () => {
  const d = fixture((d) => {
    mkdirSync(join(d, 'design'));
    writeFileSync(join(d, 'design', 'preview.html'), '<!doctype html><html lang="en"><title>Preview</title><body style="background:#fff"><p style="color:#bbb">Faint</p></body></html>');
  });
  assert.ok(has((await checkA11y(d, { chromium })).errors, 'X1 design/preview.html [light] color-contrast'));
});
