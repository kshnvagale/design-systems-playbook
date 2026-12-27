#!/usr/bin/env node
// Accessibility layers 2 and 3 (accessibility.md), runnable: axe-core and the keyboard script.
//
//   node a11y/check-a11y.mjs <system-dir>
//
// For every specs/<id>.keyboard.json, open its page and, in every shipped theme, once every
// transition has finished (a colour read halfway through a fade is not the colour a user reads):
// X0  the page shows the real component. Once src/components/<id>/ exists, a page that does not
//     import it tests a copy, and passes whatever the component does
// X1  axe-core finds no WCAG 2.0, 2.1 or 2.2 A/AA violation (color-contrast, names, roles,
//     target-size and the rest of the tagged rules)
// X2  text axe could not judge, because a gradient or an image is behind it, passes 4.5:1 (3:1 for
//     large text) against the worst pixel actually drawn there
// K1  each step's key press leaves focus where the script says
// K2  Enter and Space activate the element the script names (a click event reaches it)
// K3  focus shows exactly one ring that is not there at rest: a 2px or wider outline or box-shadow
//     ring on the focused element, something inside it, or its ::before or ::after. A text input may
//     show it on the box drawn around it instead, where a changed border or shadow counts too. A
//     second ring on any of these or on a box around them fails: two rings read as two things in focus
// K4  overlays: "open" and "closed" check a <dialog> or [aria-modal] element's state; "trapped"
//     checks focus is inside it or has left the page for the browser's own UI, never on page
//     content behind it (the HTML spec lets a modal <dialog> pass focus to the browser chrome)
//
// A page is .html, or .tsx for a React component: default-export a component that renders every
// variant and state, with ids for the keyboard script. It is bundled with esbuild and gets the
// token, utility and binding stylesheets from build/web.
//
// design/preview.html, when it exists, gets X1 and X2 in every theme as well: it is what the
// person approves, so it has to be readable too.
//
// Automation is layer 2 and 3 of 4. It never replaces the screen reader passes that `stable`
// requires (accessibility.md, registry gate R4). Needs Playwright and axe-core.

import { readdirSync, readFileSync, writeFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve as resolvePath, relative, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { readResolver } from '../scripts/lib/tokens.mjs';

const require = createRequire(import.meta.url);
export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

// Write a .tsx page as one HTML file in a temporary folder. Returns its path and the files it uses.
async function bundlePage(dir, pagePath, out) {
  const { build } = require('esbuild');
  const root = resolvePath(dir);
  const result = await build({
    stdin: {
      contents: `import { createElement } from 'react'; import { createRoot } from 'react-dom/client'; import { flushSync } from 'react-dom'; import Page from ${JSON.stringify(pagePath)}; flushSync(() => createRoot(document.getElementById('root')).render(createElement(Page)));`,
      resolveDir: root,
      loader: 'js',
    },
    bundle: true, jsx: 'automatic', format: 'iife', outdir: out, entryNames: 'page', metafile: true, logLevel: 'silent', absWorkingDir: root,
    define: { 'process.env.NODE_ENV': '"production"' },
    loader: { '.svg': 'dataurl', '.png': 'dataurl', '.woff2': 'dataurl' },
  });
  const web = join(root, 'build', 'web');
  const css = (d) => (existsSync(d) ? readdirSync(d).filter((f) => f.endsWith('.css')).sort().map((f) => pathToFileURL(join(d, f)).href) : []);
  const sheets = [...css(web), ...css(join(web, 'components')), ...(existsSync(join(out, 'page.css')) ? ['page.css'] : [])];
  writeFileSync(join(out, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Accessibility page</title>${sheets.map((h) => `<link rel="stylesheet" href="${h}">`).join('')}<style>body { background: var(--ds-color-background-canvas); color: var(--ds-color-text-default); }</style></head><body><div id="root"></div><script src="page.js"></script></body></html>`);
  return { path: join(out, 'index.html'), inputs: Object.keys(result.metafile.inputs) };
}

// Jump every running transition to its end. One that repeats forever has no end and stays as it is.
const settle = (page) => page.evaluate(() => {
  for (const a of document.getAnimations()) try { a.finish(); } catch { /* infinite */ }
});

async function openPage(browser, path, theme) {
  const page = await browser.newPage({ colorScheme: theme === 'dark' ? 'dark' : 'light' });
  await page.goto(pathToFileURL(path).href);
  if (theme) await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
  await settle(page);
  return page;
}

// X2: hide the text, photograph what is behind it, and take the worst contrast over its pixels.
async function measureBehind(page, selector) {
  const target = page.locator(selector).first();
  await target.scrollIntoViewIfNeeded();
  const info = await target.evaluate((el) => {
    const rects = [];
    for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) {
      const range = document.createRange();
      range.selectNodeContents(n);
      rects.push(...[...range.getClientRects()].filter((r) => r.width >= 1 && r.height >= 1).map((r) => ({ x: r.x, y: r.y, width: r.width, height: r.height })));
    }
    const cs = getComputedStyle(el);
    let opacity = 1;
    for (let e = el; e; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity);
    const size = parseFloat(cs.fontSize);
    return { rects, color: cs.color, opacity, large: size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700) };
  });
  const view = page.viewportSize();
  const rects = info.rects.filter((r) => r.x >= 0 && r.y >= 0 && r.x + r.width <= view.width && r.y + r.height <= view.height);
  if (!rects.length) return null;
  const hide = await page.addStyleTag({ content: '* { transition: none !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; caret-color: transparent !important; }' });
  const shots = [];
  for (const clip of rects) shots.push((await page.screenshot({ clip })).toString('base64'));
  await hide.evaluate((el) => el.remove());
  const ratio = await page.evaluate(async ({ shots, color, opacity }) => {
    const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    const alpha = (a / 255) * opacity;
    const lum = (rgb) => rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    let worst = Infinity;
    for (const shot of shots) {
      const img = new Image();
      img.src = `data:image/png;base64,${shot}`;
      await img.decode();
      const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }).getContext('2d');
      c.drawImage(img, 0, 0);
      const { data } = c.getImageData(0, 0, img.width, img.height);
      const seen = new Set();
      for (let i = 0; i < data.length; i += 4) {
        const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
        if (seen.has(key)) continue;
        seen.add(key);
        const back = [data[i], data[i + 1], data[i + 2]];
        const [hi, lo] = [lum(back), lum([r, g, b].map((v, j) => v * alpha + back[j] * (1 - alpha)))].sort((x, y) => y - x);
        worst = Math.min(worst, (hi + 0.05) / (lo + 0.05));
      }
    }
    return worst;
  }, { shots, color: info.color, opacity: info.opacity });
  return { ratio, min: info.large ? 3 : 4.5 };
}

// X1 and X2 on an open page.
async function axePage(page, axeSource, tag, errors) {
  await page.evaluate(axeSource);
  const result = await page.evaluate((tags) => window.axe.run(document, { runOnly: { type: 'tag', values: tags } }), AXE_TAGS);
  for (const v of result.violations) {
    for (const n of v.nodes) errors.push(`X1 ${tag} ${v.id}: ${n.target.join(' ')}: ${n.failureSummary.split('\n').slice(1).join(' ').trim() || v.help}`);
  }
  for (const n of result.incomplete.filter((v) => v.id === 'color-contrast').flatMap((v) => v.nodes)) {
    if (n.target.length !== 1 || typeof n.target[0] !== 'string') continue; // inside a frame or a shadow root
    const m = await measureBehind(page, n.target[0]);
    if (m && m.ratio < m.min) errors.push(`X2 ${tag} ${n.target[0]}: ${m.ratio.toFixed(2)}:1 against the worst pixel behind the text, needs ${m.min}:1`);
  }
}

export async function checkA11y(dir, { chromium } = {}) {
  chromium ??= require('playwright').chromium;
  const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
  const errors = [];
  const specsDir = join(dir, 'specs');
  const scripts = readdirSync(specsDir).filter((f) => f.endsWith('.keyboard.json'));
  const { modifiers } = readResolver(dir);
  const themes = modifiers.theme ? Object.keys(modifiers.theme.contexts).filter((c) => !modifiers.theme.testOnly.includes(c)) : [null];
  const browser = await chromium.launch();
  const temp = mkdtempSync(join(tmpdir(), 'ds-a11y-'));
  try {
    for (const file of scripts) {
      const script = JSON.parse(readFileSync(join(specsDir, file), 'utf8'));
      let pagePath = resolvePath(dir, script.page);
      if (!existsSync(pagePath)) {
        errors.push(`${file}: page ${script.page} does not exist`);
        continue;
      }
      let inputs = [];
      if (/\.[jt]sx$/.test(pagePath)) {
        try {
          ({ path: pagePath, inputs } = await bundlePage(dir, pagePath, mkdtempSync(join(temp, 'page-'))));
        } catch (err) {
          errors.push(`X0 ${script.component}: ${script.page} does not build: ${err.message}`);
          continue;
        }
      }
      const source = `src/components/${script.component}/`;
      const built = existsSync(join(dir, source)) && readdirSync(join(dir, source)).some((f) => /\.[jt]sx?$/.test(f));
      if (built && !inputs.some((f) => relative(resolvePath(dir), resolvePath(dir, f)).split(sep).join('/').startsWith(source))) {
        errors.push(`X0 ${script.component}: ${script.page} does not import ${source}, so it checks a copy; make the page a .tsx that renders the component`);
      }
      for (const theme of themes) {
        const tag = `${script.component}${theme ? ` [${theme}]` : ''}`;
        const page = await openPage(browser, pagePath, theme);
        await axePage(page, axeSource, tag, errors);
        await page.evaluate(() => {
          window.__activations = {};
          document.addEventListener('click', (e) => {
            const el = e.target.closest('[id]');
            if (el) window.__activations[el.id] = (window.__activations[el.id] ?? 0) + 1;
          }, true);
          document.activeElement?.blur();
        });
        await settle(page);
        await page.evaluate(() => {
          // The boxes around a text input: its ancestors, up to one that holds another input too.
          const TEXT = 'input, textarea, [contenteditable="true"]';
          window.__boxes = (el) => {
            const out = [];
            if (el?.matches(TEXT)) for (let b = el.parentElement; b && b !== document.body && b.querySelectorAll(TEXT).length === 1; b = b.parentElement) out.push(b);
            return out;
          };
          window.__look = (b) => {
            const { outlineStyle, outlineWidth, outlineColor, boxShadow, borderColor, borderWidth } = getComputedStyle(b);
            return [outlineStyle === 'none' ? 'none' : `${outlineStyle} ${outlineWidth} ${outlineColor}`, boxShadow, borderWidth, borderColor].join('|');
          };
          window.__rest = new Map([...document.querySelectorAll(TEXT)].flatMap(window.__boxes).map((b) => [b, window.__look(b)]));

          // Rings drawn on `b` and its pseudo-elements: { box, at, width, look }. The layers of one
          // box-shadow are one ring, since a gap colour inside the ring is a layer too.
          const clear = (color) => color === 'transparent' || /^rgba\(.*, 0\)$|\/ 0\)$/.test(color);
          const ringsOn = (b) => !b.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ? [] : ['', '::before', '::after'].flatMap((at) => {
            const cs = getComputedStyle(b, at || null);
            if (at && (cs.content === 'none' || cs.content === 'normal')) return [];
            const found = [];
            if (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 && !clear(cs.outlineColor)) found.push({ kind: 'outline', width: parseFloat(cs.outlineWidth), look: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}` });
            const layers = cs.boxShadow === 'none' ? [] : cs.boxShadow.split(/,(?![^(]*\))/).map((s) => s.trim());
            const spread = layers.flatMap((s) => {
              const [x, y, , size] = s.replace(/\w+\([^)]*\)/, '').match(/-?[\d.]+px/g).map(parseFloat);
              return x === 0 && y === 0 && size > 0 && !clear(s.match(/\w+\([^)]*\)/)[0]) ? [size] : [];
            });
            if (spread.length) found.push({ kind: 'box-shadow', width: Math.max(...spread), look: cs.boxShadow });
            return found.map((r) => ({ ...r, box: b, at }));
          });
          const same = (a, b) => a.box === b.box && a.at === b.at && a.kind === b.kind && a.look === b.look;
          const restRings = [...document.body.querySelectorAll('*')].flatMap(ringsOn);
          const around = (el) => {
            const out = [];
            for (let b = el.parentElement; b && b !== document.body; b = b.parentElement) out.push(b);
            return out;
          };
          const newRings = (el, rest) => [...around(el), el, ...el.querySelectorAll('*')].flatMap(ringsOn).filter((r) => !rest.some((q) => same(q, r)));
          // `own` is false for a ring on a box around something that is not a text input: it can be
          // one ring too many, but not the only one.
          window.__focusRings = async (el) => {
            if (!el || el === document.body) return [];
            let rings = newRings(el, restRings);
            if (rings.length > 1) {
              // A selected or open look can be a ring too, and is still there without focus.
              el.blur();
              for (const a of document.getAnimations()) try { a.finish(); } catch { /* infinite */ }
              const without = newRings(el, restRings);
              el.focus({ preventScroll: true, focusVisible: true });
              rings = rings.filter((r) => !without.some((q) => same(q, r)));
            }
            const boxes = window.__boxes(el);
            return rings.map((r) => ({ on: `${r.box.id ? `#${r.box.id}` : r.box.tagName.toLowerCase()}${r.at} ${r.kind}`, width: r.width, own: el.contains(r.box) || boxes.includes(r.box) }));
          };
        });
        for (const [i, step] of script.steps.entries()) {
          const before = await page.evaluate(() => ({ ...window.__activations }));
          await page.keyboard.press(step.press === ' ' ? 'Space' : step.press);
          await settle(page);
          const now = await page.evaluate(async (ex) => {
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
            return {
              id: el && el !== document.body ? `#${el.id}` : '(body)',
              boxChanged: window.__boxes(el).some((b) => window.__rest.get(b) !== window.__look(b)),
              rings: ex.focusVisible ? await window.__focusRings(el) : [],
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
            const seen = now.rings.map((r) => `${r.on} ${r.width}px`).join(', ');
            if (now.rings.length > 1) errors.push(`K3 ${where}: ${now.rings.length} focus rings on ${now.id}, expected one (${seen})`);
            else if (!now.rings.some((r) => r.own && r.width >= 2) && !now.boxChanged) errors.push(`K3 ${where}: no visible focus indicator on ${now.id} (${seen || 'no ring'})`);
          }
        }
        await page.close();
      }
    }
    const preview = join(dir, 'design', 'preview.html');
    if (existsSync(preview)) for (const theme of themes) {
      const page = await openPage(browser, resolvePath(preview), theme);
      await axePage(page, axeSource, `design/preview.html${theme ? ` [${theme}]` : ''}`, errors);
      await page.close();
    }
  } finally {
    await browser.close();
    rmSync(temp, { recursive: true, force: true });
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
