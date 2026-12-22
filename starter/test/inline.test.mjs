import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inlineHtml } from '../scripts/inline-html.mjs';

function page() {
  const d = mkdtempSync(join(tmpdir(), 'ds-inline-'));
  mkdirSync(join(d, 'css'));
  writeFileSync(join(d, 'css/base.css'), '@import "./more.css";\n@font-face { font-family: Brand; src: url("../brand.woff2"); }\nbody { background: url(../dot.png); }');
  writeFileSync(join(d, 'css/more.css'), 'p { color: red; }');
  writeFileSync(join(d, 'brand.woff2'), 'FONTBYTES');
  writeFileSync(join(d, 'dot.png'), 'PNGBYTES');
  writeFileSync(join(d, 'app.js'), 'document.title = "$& done</script>";');
  writeFileSync(join(d, 'index.html'), '<link rel="stylesheet" href="css/base.css"><img src="dot.png" alt=""><script src="https://cdn.example.com/x.js"></script><script src="app.js"></script>');
  return join(d, 'index.html');
}
const b64 = (s) => Buffer.from(s).toString('base64');

test('inline: styles, scripts and images move inside; fonts and remote files are reported', () => {
  const { html, fonts, outside } = inlineHtml(page());
  assert.ok(html.includes('p { color: red; }') && !html.includes('@import'));
  assert.equal(html.split(b64('PNGBYTES')).length, 3);
  assert.ok(html.includes('"$& done<\\/script>"'), 'code is copied as it is');
  assert.ok(!html.includes(b64('FONTBYTES')));
  assert.deepEqual(fonts, ['../brand.woff2']);
  assert.deepEqual(outside, ['https://cdn.example.com/x.js']);
});

test('inline: --fonts embeds them', () => {
  const { html, fonts } = inlineHtml(page(), { fonts: true });
  assert.ok(html.includes(b64('FONTBYTES')));
  assert.deepEqual(fonts, []);
});
