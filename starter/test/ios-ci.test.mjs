import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { parse } from 'yaml';
import { starter, fixture } from './helpers.mjs';

const temp = () => mkdtempSync(join(tmpdir(), 'ds-ios-'));
const put = (path, text) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};

// verify-mac.sh with stand-ins for the Mac tools. `body` is what xcodebuild does; calls are logged.
function verifyMac(body, env = {}) {
  const d = fixture();
  const bin = temp();
  const log = join(bin, 'log');
  const rules = 'for r in raw_color system_color raw_padding fixed_font raw_radius; do case "$*" in *Violations*) echo "x (ds_$r)";; esac; done';
  for (const [name, code] of Object.entries({ xcodebuild: `echo "$1 record=$TEST_RUNNER_SNAPSHOT_RECORD $*" >> ${log}\n${body}`, swiftlint: rules, xcrun: 'echo "    iPhone 16 (ABC) (Shutdown)"' })) {
    put(join(bin, name), `#!/usr/bin/env bash\n${code}\n`);
    chmodSync(join(bin, name), 0o755);
  }
  // The script looks for the tools in scripts/, or one level up inside the playbook.
  spawnSync('ln', ['-s', join(starter, 'scripts'), join(d, 'scripts')]);
  const r = spawnSync('bash', [join(d, 'native/verify-mac.sh'), 'ios'], { encoding: 'utf8', env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, ...env } });
  return { ...r, calls: existsSync(log) ? readFileSync(log, 'utf8') : '' };
}

test('verify-mac.sh: recording passes when the recorded references then match', () => {
  // As swift-snapshot-testing does: a test that records reports a failure, every time.
  const r = verifyMac('[ "$TEST_RUNNER_SNAPSHOT_RECORD" = 1 ] && exit 65; exit 0', { RECORD: '1' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /all rules fired/);
  assert.match(r.calls, /record=1[\s\S]*test-without-building record=0/);
});

test('verify-mac.sh: Swift that does not compile fails, recording or not', () => {
  const body = '[ "$1" = build-for-testing ] || [ "$1" = test ] && exit 65; exit 0';
  for (const RECORD of ['0', '1']) assert.notEqual(verifyMac(body, { RECORD }).status, 0);
});

test('verify-mac.sh: IOS_SIMULATOR pins the device', () => {
  assert.match(verifyMac('exit 0', { IOS_SIMULATOR: 'iPhone 17' }).calls, /name=iPhone 17/);
  assert.match(verifyMac('exit 0', { IOS_SIMULATOR: '' }).calls, /name=iPhone 16/);
});

test('verify-ios.yml: a Mac starts for an iOS file, not for a web file, and when it cannot tell', () => {
  const flow = parse(readFileSync(join(starter, 'templates/verify-ios.yml'), 'utf8'));
  assert.match(flow.jobs.ios['runs-on'], /^macos-/);
  assert.equal(flow.jobs.ios.needs, 'changes');
  const { run } = flow.jobs.changes.steps.find((s) => s.id === 'diff');
  const d = temp();
  const git = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...a], { cwd: d, encoding: 'utf8' }).stdout.trim();
  git('init', '-q');
  git('commit', '-q', '--allow-empty', '-m', 'base');
  const decide = (file, base = git('rev-parse', 'HEAD')) => {
    put(join(d, file), `${Math.random()}`);
    git('add', '-A');
    git('commit', '-q', '-m', file);
    const out = join(temp(), 'out');
    // GitHub runs a step with bash -e.
    const r = spawnSync('bash', ['-e', '-c', run], { cwd: d, encoding: 'utf8', env: { ...process.env, BASE: base, GITHUB_OUTPUT: out } });
    assert.equal(r.status, 0, r.stderr);
    return readFileSync(out, 'utf8').trim();
  };
  for (const f of ['src/components/button/button.tsx', 'build/web/tokens.css', 'native/android/build.gradle.kts', 'docs/build/ios/x.md']) assert.equal(decide(f), 'ios=false', f);
  for (const f of ['Package.swift', 'build/ios/DSTokens.swift', 'native/ios/Sources/A.swift', 'native/verify-mac.sh']) assert.equal(decide(f), 'ios=true', f);
  assert.equal(decide('src/a.ts', '0'.repeat(40)), 'ios=true');
  assert.equal(decide('src/a.ts', ''), 'ios=true');
});
