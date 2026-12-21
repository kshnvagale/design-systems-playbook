import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { starter } from './helpers.mjs';

import { createRequire } from 'node:module';

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { /* optional */ }

test('page coverage counts system nodes and skips hidden and media nodes', { skip: !chromium && 'playwright not installed' }, async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(`<body>
    <div data-ds-component="card"><p>One</p><p>Two</p></div>
    <div class="legacy"><span>Three</span></div>
    <p style="display:none">hidden</p>
    <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="10" height="10">
  </body>`);
  await page.addScriptTag({ content: readFileSync(join(starter, 'coverage/page-coverage.js'), 'utf8').replace(/^export /m, '') });
  const r = await page.evaluate(() => window.dsPageCoverage());
  await browser.close();
  assert.equal(r.total, 5);
  assert.equal(r.system, 3);
  assert.equal(r.coverage, 60);
});
