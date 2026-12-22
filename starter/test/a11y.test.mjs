import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fixture, editJson, example } from './helpers.mjs';
import { build } from '../scripts/build-tokens.mjs';

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { /* optional */ }
const skip = !chromium && 'playwright not installed';
const { checkA11y } = await import('../a11y/check-a11y.mjs');

const has = (errs, prefix) => errs.some((e) => e.startsWith(prefix));
const page = (d) => join(d, 'preview', 'button.html');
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
  const d = fixture((d) => editPage(d, (s) => s.replace(/<button id="primary"([^>]*)>Pay now<\/button>/, '<div id="primary"$1 onclick="">Pay now</div>')));
  const { errors } = await checkA11y(d, { chromium });
  assert.ok(has(errors, 'K1 button [light] step 2'));
  assert.ok(has(errors, 'K2 button [light] step 3'));
});

test('K3 fails a focus ring that was removed', { skip }, async () => {
  const d = fixture((d) => editPage(d, (s) => s.replace('</style>', '.ds-button:focus-visible { outline: none; }\n  </style>')));
  const { errors } = await checkA11y(d, { chromium });
  assert.ok(has(errors, 'K3 button [light] step 2'));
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
  assert.ok(css.includes(':where(.ds-dialog)::backdrop {\n  background-color: var(--ds-color-overlay-default);'));
  assert.ok(css.includes(':where(.ds-dialog) :where(.ds-dialog__title)'));
});

test('build emits binding CSS from the bindings file, tokens only', () => {
  const css = build(example)['web/components/button.css'];
  assert.ok(css.includes('background-color: var(--ds-color-background-accent);'));
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(css), 'no literal colours');
  assert.ok(css.lastIndexOf(':disabled') > css.lastIndexOf(':hover'), 'disabled comes after hover so it wins');
});
