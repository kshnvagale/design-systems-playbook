import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { example } from './helpers.mjs';

// The SwiftLint rules are regexes, so their fixtures can be checked anywhere. verify-mac.sh
// runs SwiftLint itself on the same fixtures; this catches a broken pattern before a Mac does.
const ios = join(example, 'native', 'ios');
const rules = parse(readFileSync(join(ios, '.swiftlint.yml'), 'utf8')).custom_rules;
const hits = (line) => Object.entries(rules).filter(([, r]) => new RegExp(r.regex).test(line)).map(([id]) => id);

test('every SwiftLint rule fires on its fixture line', () => {
  const lines = readFileSync(join(ios, 'LintFixtures', 'Violations.swift'), 'utf8').split('\n');
  const expected = lines.map((l) => l.match(/\/\/ (ds_[a-z_]+)$/)?.[1]).filter(Boolean);
  assert.deepEqual(new Set(expected), new Set(Object.keys(rules)), 'each rule has a fixture line');
  for (const line of lines) {
    const want = line.match(/\/\/ (ds_[a-z_]+)$/)?.[1];
    if (want) assert.ok(hits(line.replace(/\/\/.*$/, '')).includes(want), `${want} should fire on: ${line.trim()}`);
  }
});

test('no SwiftLint rule fires on the clean fixture', () => {
  const lines = readFileSync(join(ios, 'LintFixtures', 'Clean.swift'), 'utf8').split('\n').filter((l) => !l.trim().startsWith('//'));
  for (const line of lines) assert.deepEqual(hits(line), [], line.trim());
});
