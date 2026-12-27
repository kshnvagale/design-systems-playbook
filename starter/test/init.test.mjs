import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, symlinkSync, cpSync, readdirSync, rmSync } from 'node:fs';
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

test('a new repo runs component tests in verify: none yet passes, a broken component fails', () => {
  const d = fresh();
  init(d, ...ACME, '--platforms', 'web');
  symlinkSync(join(starter, 'node_modules'), join(d, 'node_modules'));
  const { scripts } = JSON.parse(readFileSync(join(d, 'package.json'), 'utf8'));
  assert.ok(scripts.test && scripts.verify.includes('npm test'));
  const none = sh(d, 'npm test');
  assert.equal(none.status, 0, none.stderr);
  cpSync(join(starter, 'example/src/components/button'), join(d, 'src/components/button'), { recursive: true });
  const good = sh(d, 'npm test');
  assert.equal(good.status, 0, good.stdout + good.stderr);
  assert.match(good.stdout, /Tests +4 passed/);
  const file = join(d, 'src/components/button/button.tsx');
  writeFileSync(file, readFileSync(file, 'utf8').replace('<button {...rest}', '<button').replace('type={type}', 'type="submit"'));
  assert.notEqual(sh(d, 'npm test').status, 0);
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

test('the iOS workflow is installed with iOS, and only then', () => {
  for (const [platforms, installed] of [['web,ios', true], ['web,android', false]]) {
    const d = fresh();
    init(d, ...ACME, '--platforms', platforms, ...(installed ? [] : ['--android-package', 'com.acme.ds.tokens']));
    const progress = join(d, 'PROGRESS.md');
    writeFileSync(progress, readFileSync(progress, 'utf8').replace('| Foundations | not started | | |', '| Foundations | passed | 2026-12-02 | https://example.com/2 |'));
    const r = spawnSync('node', [join(starter, 'scripts/add-native.mjs'), d], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(existsSync(join(d, '.github/workflows/verify-ios.yml')), installed, platforms);
    if (installed) assert.match(r.stdout, /macOS minutes/);
  }
});

test('add-native waits for Foundations, then adds a native starter under the project\'s own names', () => {
  const d = fresh();
  init(d, ...ACME, '--platforms', 'web,ios,android', '--android-package', 'com.acme.ds.tokens');
  const add = (...a) => spawnSync('node', [join(starter, 'scripts/add-native.mjs'), d, ...a], { encoding: 'utf8' });
  assert.match(add().stderr, /Foundations gate is not passed/);
  assert.ok(!existsSync(join(d, 'native')));
  const progress = join(d, 'PROGRESS.md');
  writeFileSync(progress, readFileSync(progress, 'utf8')
    .replace('| Direction | not started | | |', '| Direction | passed | 2026-12-01 | https://example.com/1 |')
    .replace('| Foundations | not started | | |', '| Foundations | passed | 2026-12-02 | https://example.com/2 |')
    .replace('Core components: none yet', 'Core components: button'));
  const r = add();
  assert.equal(r.status, 0, r.stderr);
  const kt = readFileSync(join(d, 'native/android/ds-components/src/main/kotlin/com/acme/ds/components/DsButton.kt'), 'utf8');
  assert.match(kt, /^package com\.acme\.ds\.components$/m);
  assert.match(kt, /^import com\.acme\.ds\.tokens\.DsTheme$/m);
  assert.match(readFileSync(join(d, 'Package.swift'), 'utf8'), /name: "AcmeDesignSystem"/);
  assert.equal(sh(d, 'grep -rlE "com.brand|com/brand|ExampleDesign" native Package.swift').stdout, '');
  assert.equal(sh(d, 'node scripts/check-progress.mjs . --native native/ios/Sources/DSComponents --native native/android/ds-components/src/main').status, 0);
  assert.match(JSON.parse(readFileSync(join(d, 'package.json'), 'utf8')).scripts['progress:check'], /--native native\/ios.* --native native\/android/);
  assert.match(add().stderr, /nothing written/);
});
