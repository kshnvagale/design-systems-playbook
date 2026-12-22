import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, symlinkSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { starter, editJson } from './helpers.mjs';

const init = (d, ...args) => spawnSync('node', [join(starter, 'scripts/init-system.mjs'), d, ...args], { encoding: 'utf8' });
const ACME = ['--name', 'Acme', '--package', '@acme/ui'];
const fresh = () => mkdtempSync(join(tmpdir(), 'ds-init-'));
const sh = (d, cmd) => spawnSync('sh', ['-c', cmd], { cwd: d, encoding: 'utf8' });

test('a new repo passes its own gates from the first run', () => {
  const d = fresh();
  assert.equal(init(d, ...ACME).status, 0);
  symlinkSync(join(starter, 'node_modules'), join(d, 'node_modules'));
  const { scripts } = JSON.parse(readFileSync(join(d, 'package.json'), 'utf8'));
  // lint needs typescript-eslint, which only the new repo installs; eslint.test.mjs covers the rules.
  for (const s of ['foundations:check', 'tokens:check', 'skill:check', 'gates', 'progress:check']) {
    const r = sh(d, scripts[s]);
    assert.equal(r.status, 0, `${s}: ${r.stderr}`);
    assert.ok(scripts.verify.includes(s), `${s} is not in verify`);
  }
  for (const f of ['AGENTS.md', '.agents/skills/acme-ui/SKILL.md', '.claude/skills/acme-ui/SKILL.md', '.github/workflows/verify.yml']) assert.ok(existsSync(join(d, f)), f);
  const registry = readFileSync(join(d, 'registry/registry.json'), 'utf8');
  assert.ok(!registry.includes('@brand/'));
  for (const c of JSON.parse(registry).components) {
    assert.equal(c.status, 'beta', `${c.id} starts with a status nobody approved`);
    assert.deepEqual(c.a11y.tested, [], `${c.id} starts with accessibility passes nobody ran`);
  }
});

test('--repo --check fails on a stale skill copy and on a CLAUDE.md that does not import AGENTS.md', () => {
  const d = fresh();
  init(d, ...ACME);
  const check = () => spawnSync('node', ['scripts/generate-skill.mjs', '.', '--repo', '--check'], { cwd: d, encoding: 'utf8' });
  assert.equal(check().status, 0);
  editJson(join(d, 'registry/registry.json'), (o) => { o.components[0].purpose = 'Changed.'; });
  assert.match(check().stderr, /stale \.claude\/skills\/acme-ui\/SKILL\.md/);
  spawnSync('node', ['scripts/generate-skill.mjs', '.', '--repo'], { cwd: d });
  writeFileSync(join(d, 'CLAUDE.md'), '# nothing\n');
  assert.match(check().stderr, /CLAUDE\.md does not import/);
});

test('init never overwrites, and writes nothing when it refuses', () => {
  const d = fresh();
  writeFileSync(join(d, 'package.json'), '{}');
  const r = init(d, ...ACME);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /package\.json/);
  assert.deepEqual(readdirSync(d), ['package.json']);
  rmSync(d, { recursive: true });
  assert.equal(init(fresh(), '--name', 'Acme').status, 2);
});

test('--platforms web writes no native token files, and a platform can be added later', () => {
  const d = fresh();
  assert.equal(init(d, ...ACME, '--platforms', 'web').status, 0);
  assert.deepEqual(readdirSync(join(d, 'build')).sort(), ['resolved', 'web']);
  const tokens = (...a) => spawnSync('node', ['scripts/build-tokens.mjs', '.', ...a], { cwd: d, encoding: 'utf8' });
  assert.equal(tokens('--check').status, 0);
  editJson(join(d, 'registry/registry.json'), (o) => { Object.assign(o.system, { platforms: ['web', 'android'], androidPackage: 'com.acme.ds.tokens' }); });
  assert.match(tokens('--check').stderr, /missing android\//);
  assert.equal(tokens().status, 0);
  assert.match(readFileSync(join(d, 'build/android/DsTokens.kt'), 'utf8'), /^package com\.acme\.ds\.tokens$/m);
  editJson(join(d, 'registry/registry.json'), (o) => { o.system.platforms = ['web']; });
  assert.match(tokens('--check').stderr, /orphan android\//);
  tokens();
  assert.ok(!existsSync(join(d, 'build/android')), 'a dropped platform is deleted');
  assert.equal(tokens('--check').status, 0);
});

test('init rejects an unknown platform and a bad Android package', () => {
  assert.equal(init(fresh(), ...ACME, '--platforms', 'web,windows').status, 2);
  assert.equal(init(fresh(), ...ACME, '--android-package', 'Acme').status, 2);
  assert.equal(init(fresh(), ...ACME, '--platforms', 'web', '--android-package', 'com.acme.ds').status, 2);
});
