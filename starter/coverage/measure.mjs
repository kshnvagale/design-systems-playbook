#!/usr/bin/env node
// Measure % Page Coverage for one or more URLs with Playwright.
//   node coverage/measure.mjs https://app.example.com/home http://localhost:3000/settings [--min 70]
// Exits 1 when any page is under --min, so it can gate new modules in CI (Blade: new modules > 70%).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const minIdx = args.indexOf('--min');
const min = minIdx >= 0 ? Number(args.splice(minIdx, 2)[1]) : null;
if (!args.length) {
  console.error('usage: measure.mjs <url> [url...] [--min <percent>]');
  process.exit(2);
}
let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  console.error('measure.mjs needs Playwright: npm i -D playwright');
  process.exit(2);
}
const source = readFileSync(join(here, 'page-coverage.js'), 'utf8').replace(/^export /m, '');
const browser = await chromium.launch();
let failed = false;
for (const url of args) {
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.addScriptTag({ content: source });
  const r = await page.evaluate(() => window.dsPageCoverage());
  const flag = min !== null && r.coverage < min ? '  BELOW MIN' : '';
  if (flag) failed = true;
  console.log(`${r.coverage}%  ${r.system}/${r.total} nodes  ${url}${flag}`);
  for (const [k, n] of r.topNonSystem.slice(0, 5)) console.log(`      ${n}x ${k}`);
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
