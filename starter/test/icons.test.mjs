import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { example, fixture } from './helpers.mjs';
import { build } from '../scripts/build-tokens.mjs';
import { generateSkill } from '../scripts/generate-skill.mjs';
import { parseIcon } from '../scripts/lib/icons.mjs';

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { /* optional */ }
const skip = !chromium && 'playwright not installed';
const svg = (body, attrs = 'viewBox="0 0 24 24"') => `<svg xmlns="http://www.w3.org/2000/svg" ${attrs}>${body}</svg>`;

test('a folder of SVGs becomes web, iOS and Android files, and an agent sees the names', () => {
  const out = build(example);
  assert.match(out['web/icons.ts'], /export type IconName = 'arrow-right' \| 'check';/);
  assert.match(out['ios/DSIcons.swift'], /static var dsIconArrowRight: Image \{ Image\("icon-arrow-right", bundle: \.module\) \}/);
  const set = JSON.parse(out['ios/Icons.xcassets/icon-arrow-right.imageset/Contents.json']);
  assert.equal(set.properties['template-rendering-intent'], 'template');
  assert.equal(set.images[0]['language-direction'], 'left-to-right');
  assert.match(out['android/DsIcons.kt'], /val Check: ImageVector by lazy/);
  assert.match(out['android/DsIcons.kt'], /icon\("arrow-right", 24f, 24f, mirror = true\)/);
  const skill = Object.entries(generateSkill(example)).find(([f]) => f.endsWith('/SKILL.md'))[1];
  assert.match(skill, /## Icons\n\n.*`arrow-right`, `check`\./);
});

test('with no icons the iOS catalog still exists, because Package.swift names it', () => {
  const out = build(fixture((d) => rmSync(join(d, 'icons'), { recursive: true })));
  assert.deepEqual(Object.keys(out).filter((f) => /icon/i.test(f)), ['ios/Icons.xcassets/Contents.json']);
});

test('what one platform cannot draw stops the build and names the file', () => {
  const fails = (body, text, attrs) => assert.throws(() => parseIcon(svg(body, attrs), 'x.svg'), (e) => e.message.startsWith('icons/x.svg: ') && e.message.includes(text), text);
  fails('<path d="M0 0h1" transform="scale(2)"/>', '"transform"');
  fails('<path d="M0 0h1" style="fill:red"/>', '"style"');
  fails('<path d="M0 0h1" fill-opacity=".5"/>', '"fill-opacity"');
  fails('<text>a</text>', '<text>');
  fails('<path d="M0 0h1" fill="red"/><path d="M0 0h1" fill="blue"/>', '2 colours');
  fails('<path d="M0 0h1"/>', 'viewBox', 'width="24" height="24"');
  fails('<path d="M0 0h24v24H0z" fill="none"/>', 'draws nothing');
  assert.throws(() => build(fixture((d) => writeFileSync(join(d, 'icons', 'Bad_Name.svg'), svg('<path d="M0 0h1"/>')))), /Bad_Name\.svg: name it/);
});

test('every shape turned into path data draws the same pixels', { skip }, async () => {
  const shapes = ['<rect x="3" y="4" width="17" height="15" rx="4"/>', '<rect x="3" y="4" width="9" height="15"/>', '<circle cx="12" cy="12" r="7.5"/>', '<ellipse cx="12" cy="12" rx="9" ry="5"/>', '<polygon points="12,3 21,20 3,20"/>', '<polyline points="4 4 20 8 6 20"/>', '<g fill="none" stroke="black" stroke-width="3" stroke-linecap="round"><line x1="4" y1="5" x2="19" y2="17"/></g>'];
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 240, height: 240 } });
    const shot = async (body) => {
      await page.setContent(`<body style="margin:0">${svg(body, 'viewBox="0 0 24 24" width="240" height="240"')}`);
      return (await page.screenshot()).toString('base64');
    };
    const blank = await shot('');
    for (const s of shapes) {
      const drawn = parseIcon(svg(s), 'x.svg').paths.map((p) => `<path d="${p.d}" fill="${p.fill ? 'black' : 'none'}" stroke="${p.stroke ? 'black' : 'none'}" stroke-width="${p.width}" stroke-linecap="${p.cap}"/>`).join('');
      const want = await shot(s);
      assert.notEqual(want, blank);
      const off = await page.evaluate(async ([a, b]) => {
        const read = async (x) => {
          const img = new Image();
          img.src = `data:image/png;base64,${x}`;
          await img.decode();
          const c = Object.assign(document.createElement('canvas'), { width: 240, height: 240 }).getContext('2d');
          c.drawImage(img, 0, 0);
          return c.getImageData(0, 0, 240, 240).data;
        };
        const [p, q] = [await read(a), await read(b)];
        return p.reduce((n, v, i) => n + (Math.abs(v - q[i]) > 64 ? 1 : 0), 0);
      }, [want, await shot(drawn)]);
      assert.ok(off < 40, `${s}: ${off} channel values differ`);
    }
  } finally {
    await browser.close();
  }
});
