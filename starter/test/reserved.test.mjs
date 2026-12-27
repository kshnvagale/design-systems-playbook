import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { example } from './helpers.mjs';
import { loadTokens } from '../scripts/lib/tokens.mjs';
import { swiftBindings, kotlinBindings } from '../scripts/lib/native-code.mjs';

// An option value or option name that is a keyword, or starts with a digit.
const spec = {
  component: 'tag',
  options: { variant: { values: ['default', 'return', 'in', 'extra-large'] }, as: { values: ['2xl', 'init'] }, in: { values: ['self', 'open'] } },
  states: [],
  bindings: [
    { part: 'root', property: 'background', token: 'color.background.accent' },
    { part: 'root', property: 'background', when: { variant: 'return' }, token: 'color.background.canvas' },
    { part: 'root', property: 'color', token: 'color.text.on-accent' },
    { part: 'root', property: 'color', when: { as: '2xl' }, token: 'color.text.default' },
    { part: 'root', property: 'border-color', token: 'color.text.on-accent' },
    { part: 'root', property: 'border-color', when: { in: 'self' }, token: 'color.text.default' },
  ],
};
const flat = loadTokens(example);

test('Swift: keywords are escaped and a leading digit gets an underscore, with the raw value kept', () => {
  const s = swiftBindings(spec, flat);
  for (const line of ['case `default`', 'case `return`', 'case `in`', 'case `init`', 'case `self`', 'case extraLarge', 'case _2xl = "2xl"', 'case open']) assert.ok(s.includes(`    ${line}\n`), `${line}\n${s}`);
  assert.match(s, /case \.return:/);
  assert.match(s, /case \.`self`:/);
  assert.match(s, /switch `as` \{/);
  assert.match(s, /\(variant: DSTagVariant, `as`: DSTagAs, `in`: DSTagIn\)/);
});

test('Swift: the generated file parses', { skip: spawnSync('swiftc', ['--version']).error && 'no Swift compiler here; the iOS job runs this on a Mac' }, () => {
  const file = join(mkdtempSync(join(tmpdir(), 'ds-swift-')), 'DSTagTokens.swift');
  writeFileSync(file, swiftBindings(spec, flat));
  const r = spawnSync('swiftc', ['-parse', file], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});

test('Kotlin: a leading digit gets an underscore and a keyword option name is escaped', () => {
  const s = kotlinBindings(spec, flat, 'com.brand.ds.tokens');
  assert.match(s, /enum class DsTagAs \{ _2xl, Init \}/);
  assert.match(s, /DsTagAs\._2xl ->/);
  assert.match(s, /when \(`as`\) \{/);
  assert.match(s, /`as`: DsTagAs, `in`: DsTagIn\)/);
});
