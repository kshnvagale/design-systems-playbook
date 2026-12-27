import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { starter } from './helpers.mjs';
import { parseProgress, checkGates, GATES } from '../scripts/check-progress.mjs';

const script = join(starter, 'scripts/check-progress.mjs');
const progress = (passed, core = 'none yet', groups = []) => `# X\n\n## Gates\n\n| Gate | Status | Approved | Preview |\n|---|---|---|---|\n${GATES.map((g) => (passed.includes(g) ? `| ${g} | passed | 2026-01-02 | https://example.com/p |` : `| ${g} | not started | | |`)).join('\n')}\n\nCore components: ${core}\n\n## Component groups\n\n| Group | Components | Status | Approved | Preview |\n|---|---|---|---|---|\n${groups.join('\n')}\n\n## Decisions\n`;
const group = (name, components, status = 'passed') => `| ${name} | ${components} | ${status} | ${status === 'passed' ? '2026-01-03 | https://example.com/p' : ' | '} |`;

function repo(files) {
  const d = mkdtempSync(join(tmpdir(), 'ds-progress-'));
  write(d, files);
  return d;
}
function write(d, files) {
  for (const [p, src] of Object.entries(files)) {
    mkdirSync(dirname(join(d, p)), { recursive: true });
    writeFileSync(join(d, p), src);
  }
}
const run = (d, ...args) => spawnSync('node', [script, d, ...args], { encoding: 'utf8' });
const git = (d, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: d, stdio: 'pipe' });

test('the shipped PROGRESS.md template parses and passes', () => {
  const p = parseProgress(readFileSync(join(starter, 'templates/PROGRESS.md'), 'utf8'));
  assert.deepEqual(Object.keys(p.gates), GATES);
  assert.deepEqual(checkGates(p), []);
});

test('G1 to G3: a missing row, an unknown status, a missing date or link, and a gate out of order fail', () => {
  const errs = (t) => checkGates(parseProgress(t)).join('\n');
  assert.match(errs(progress([]).replace(/\| Core .*\n/, '')), /G1 no "Core"/);
  assert.match(errs(progress([]).replace('| Core | not started', '| Core | nearly')), /G1 Core: unknown status/);
  assert.match(errs(progress(['Direction']).replace('2026-01-02', '')), /G2 Direction .* date/);
  assert.match(errs(progress(['Direction']).replace('https://example.com/p', '')), /G2 Direction .* preview link/);
  assert.match(errs(progress(['Direction', 'Core'])), /G3 Core is passed but Foundations is not/);
});

test('G4: web core components need Core, the rest need System and an approved group', () => {
  const three = ['Direction', 'Foundations', 'Core'];
  const files = { 'src/components/button/button.tsx': '', 'src/components/card/card.tsx': '' };
  const early = run(repo({ ...files, 'PROGRESS.md': progress(['Direction', 'Foundations'], 'button') }));
  assert.equal(early.status, 1);
  assert.match(early.stderr, /button needs the Core gate/);
  const core = run(repo({ ...files, 'PROGRESS.md': progress(three, 'button') }));
  assert.match(core.stderr, /card needs the System gate/);
  assert.doesNotMatch(core.stderr, /button needs/);
  const system = (...groups) => run(repo({ ...files, 'PROGRESS.md': progress([...three, 'System'], 'button', groups) }));
  assert.equal(system(group('First', '`card`, input')).status, 0);
  for (const r of [system(), system(group('First', 'input')), system(group('First', 'input'), group('Second', 'card', 'in review'))]) {
    assert.equal(r.status, 1);
    assert.match(r.stderr, /card is in no approved group/);
    assert.doesNotMatch(r.stderr, /button/);
  }
});

test('G6: a passed group needs a date, a preview link and the System gate; a status must be known', () => {
  const errs = (passed, row) => checkGates(parseProgress(progress(passed, 'button', [row]))).join('\n');
  const four = ['Direction', 'Foundations', 'Core', 'System'];
  assert.equal(errs(four, group('First', 'card')), '');
  assert.match(errs(four, group('First', 'card').replace('2026-01-03', '')), /G6 First .* date/);
  assert.match(errs(four, group('First', 'card').replace('https://example.com/p', '')), /G6 First .* preview link/);
  assert.match(errs(four, group('First', 'card', 'nearly')), /G6 First: unknown status/);
  assert.match(errs(four, group('First', '')), /G6 First lists no components/);
  assert.match(errs(four.slice(0, 3), group('First', 'card')), /G6 First is passed but System is not/);
});

test('--base: a branch cannot approve a group and build it in the same change', () => {
  const four = ['Direction', 'Foundations', 'Core', 'System'];
  const d = repo({ 'PROGRESS.md': progress(four, 'button') });
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'add', '-A');
  git(d, 'commit', '-qm', 'base');
  write(d, { 'PROGRESS.md': progress(four, 'button', [group('Second', 'card')]), 'src/components/card/card.tsx': '' });
  assert.equal(run(d).status, 0);
  assert.match(run(d, '--base', 'main').stderr, /card is in no approved group .*on main/);
});

test('the CI check reads approvals from the default branch, also for a pull request based on another branch', () => {
  const yml = readFileSync(join(starter, 'templates/verify.yml'), 'utf8');
  assert.match(yml, /BASE: origin\/\$\{\{ github\.event\.repository\.default_branch \}\}/);
  assert.doesNotMatch(yml, /github\.base_ref/);
});

test('G4: the native core batch needs Foundations only; generated tokens and tests are ignored', () => {
  const files = {
    'registry/registry.json': JSON.stringify({ components: [{ id: 'button' }, { id: 'button-group' }] }),
    'ios/DSButton.swift': '', 'ios/DSButtonTokens.swift': '', 'ios/DSButtonTests.swift': '',
  };
  const passed = progress(['Direction', 'Foundations'], 'button');
  assert.equal(run(repo({ ...files, 'PROGRESS.md': passed }), '--native', 'ios').status, 0);
  const r = run(repo({ ...files, 'ios/DSButtonGroup.swift': '', 'PROGRESS.md': passed }), '--native', 'ios');
  assert.match(r.stderr, /button-group needs the System gate/);
});

test('--base: a branch cannot approve a gate and use it in the same change', () => {
  const d = repo({ 'PROGRESS.md': progress(['Direction', 'Foundations']) });
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'add', '-A');
  git(d, 'commit', '-qm', 'base');
  write(d, { 'PROGRESS.md': progress(['Direction', 'Foundations', 'Core'], 'button'), 'src/components/button/button.tsx': '' });
  assert.equal(run(d).status, 0);
  const r = run(d, '--base', 'main');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /button needs the System gate, which is not passed on main/);
  git(d, 'rm', '-q', '--cached', 'PROGRESS.md');
  git(d, 'commit', '-qm', 'no progress file');
  assert.equal(run(d, '--base', 'main').status, 1);
  assert.equal(run(d, '--base', 'nowhere').status, 2);
});

test('G5: with a design tool chosen, a ticked component says whether its design version exists', () => {
  const registry = (designTool) => JSON.stringify({ system: { designTool }, components: [{ id: 'icon-button' }] });
  const build = (line) => `${progress([])}\n## Build\n\n${line}\n- [x] Token build\n`;
  const with_ = (tool, line) => run(repo({ 'registry/registry.json': registry(tool), 'PROGRESS.md': build(line) }));
  const missing = with_('figma', '- [x] Icon Button  a11y: pass');
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /G5 icon-button: ticked without "design: yes"/);
  assert.equal(with_('figma', '- [x] `icon-button` a11y: pass  design: yes').status, 0);
  assert.match(with_('elyx', '- [x] Icon Button  design: no').stdout, /not in the design library yet: icon-button/);
  assert.equal(with_('elyx', '- [ ] Icon Button').status, 0);
  assert.equal(with_(undefined, '- [x] Icon Button  a11y: pass').status, 0);
  assert.match(with_(undefined, '- [x] Icon Button  design: yes').stderr, /names no tool/);
});
