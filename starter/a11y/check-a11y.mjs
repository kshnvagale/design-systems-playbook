#!/usr/bin/env node
// Accessibility layers 2 and 3 (accessibility.md), runnable: axe-core and the keyboard script.
//
//   node a11y/check-a11y.mjs <system-dir>
//
// For every specs/<id>.keyboard.json, open its page and, in every shipped theme:
// X1  axe-core finds no WCAG 2.0, 2.1 or 2.2 A/AA violation (color-contrast, names, roles,
//     target-size and the rest of the tagged rules)
// K1  each step's key press leaves focus where the script says
// K2  Enter and Space activate the element the script names (a click event reaches it)
// K3  focus is visible: a 2px or wider outline, or a box-shadow ring, on the focused element
// K4  overlays: "open" and "closed" check a <dialog> or [aria-modal] element's state; "trapped"
//     checks focus is inside it or has left the page for the browser's own UI, never on page
//     content behind it (the HTML spec lets a modal <dialog> pass focus to the browser chrome)
//
// Automation is layer 2 and 3 of 4. It never replaces the screen reader passes that `stable`
// requires (accessibility.md, registry gate R4). Needs Playwright and axe-core.

import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve as resolvePath } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { readResolver } from '../scripts/lib/tokens.mjs';

const require = createRequire(import.meta.url);
export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

export async function checkA11y(dir, { chromium } = {}) {
  chromium ??= require('playwright').chromium;
  const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
  const errors = [];
  const specsDir = join(dir, 'specs');
  const scripts = readdirSync(specsDir).filter((f) => f.endsWith('.keyboard.json'));
  const { modifiers } = readResolver(dir);
  const themes = modifiers.theme ? Object.keys(modifiers.theme.contexts).filter((c) => !modifiers.theme.testOnly.includes(c)) : [null];
  const browser = await chromium.launch();
  try {
    for (const file of scripts) {
      const script = JSON.parse(readFileSync(join(specsDir, file), 'utf8'));
      const pagePath = resolvePath(dir, script.page);
      if (!existsSync(pagePath)) {
        errors.push(`${file}: page ${script.page} does not exist`);
        continue;
      }
      for (const theme of themes) {
        const tag = `${script.component}${theme ? ` [${theme}]` : ''}`;
        const page = await browser.newPage();
        await page.goto(pathToFileURL(pagePath).href);
        if (theme) await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
        await page.addScriptTag({ content: axeSource });
        const result = await page.evaluate((tags) => window.axe.run(document, { runOnly: { type: 'tag', values: tags } }), AXE_TAGS);
        for (const v of result.violations) {
          for (const n of v.nodes) errors.push(`X1 ${tag} ${v.id}: ${n.target.join(' ')}: ${n.failureSummary.split('\n').slice(1).join(' ').trim() || v.help}`);
        }
        await page.evaluate(() => {
          window.__activations = {};
          document.addEventListener('click', (e) => {
            const el = e.target.closest('[id]');
            if (el) window.__activations[el.id] = (window.__activations[el.id] ?? 0) + 1;
          }, true);
          document.activeElement?.blur();
        });
        for (const [i, step] of script.steps.entries()) {
          const before = await page.evaluate(() => ({ ...window.__activations }));
          await page.keyboard.press(step.press === ' ' ? 'Space' : step.press);
          const now = await page.evaluate((ex) => {
            const el = document.activeElement;
            const isOpen = (sel) => {
              const d = document.querySelector(sel);
              return !!d && (d.open === true || (d.getAttribute('aria-modal') === 'true' && d.offsetParent !== null));
            };
            const overlay = {};
            for (const k of ['open', 'closed']) if (ex[k]) overlay[k] = isOpen(ex[k]);
            if (ex.trapped) {
              const d = document.querySelector(ex.trapped);
              overlay.trapped = !el || el === document.body || el === document.documentElement || (d && d.contains(el));
            }
            const cs = el ? getComputedStyle(el) : null;
            return {
              id: el && el !== document.body ? `#${el.id}` : '(body)',
              outline: cs ? { style: cs.outlineStyle, width: parseFloat(cs.outlineWidth), shadow: cs.boxShadow } : null,
              activations: { ...window.__activations },
              overlay,
            };
          }, step.expect ?? {});
          const where = `${tag} step ${i + 1} (${step.press === ' ' ? 'Space' : step.press})`;
          const ex = step.expect ?? {};
          if (ex.focused && now.id !== ex.focused) errors.push(`K1 ${where}: focus is on ${now.id}, expected ${ex.focused}`);
          if (ex.activated) {
            const id = ex.activated.slice(1);
            if ((now.activations[id] ?? 0) <= (before[id] ?? 0)) errors.push(`K2 ${where}: ${ex.activated} was not activated`);
          }
          if (ex.open && !now.overlay.open) errors.push(`K4 ${where}: ${ex.open} is not open`);
          if (ex.closed && now.overlay.closed) errors.push(`K4 ${where}: ${ex.closed} is still open`);
          if (ex.trapped && !now.overlay.trapped) errors.push(`K4 ${where}: focus escaped ${ex.trapped} to ${now.id} behind it`);
          if (ex.focusVisible) {
            const o = now.outline;
            const ring = o && ((o.style !== 'none' && o.width >= 2) || (o.shadow && o.shadow !== 'none'));
            if (!ring) errors.push(`K3 ${where}: no visible focus indicator on ${now.id} (outline ${o?.style} ${o?.width}px)`);
          }
        }
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  return { errors, checked: scripts.length, themes };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2];
  if (!dir) {
    console.error('usage: check-a11y.mjs <system-dir>');
    process.exit(2);
  }
  let chromium;
  try {
    ({ chromium } = require('playwright'));
  } catch {
    console.error('check-a11y.mjs needs Playwright: npm i -D playwright');
    process.exit(2);
  }
  const { errors, checked, themes } = await checkA11y(dir, { chromium });
  for (const e of errors) console.error('error ' + e);
  if (errors.length) process.exit(1);
  console.log(`a11y ok (${checked} components, themes: ${themes.join(', ')}; axe ${AXE_TAGS.join(', ')} plus keyboard scripts)`);
}
