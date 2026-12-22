import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { starter } from './helpers.mjs';
import { parseProgress, checkGates, GATES } from '../scripts/check-progress.mjs';

const script = join(starter, 'scripts/check-progress.mjs');
const progress = (passed, core = 'none yet') => `# X\n\n## Gates\n\n| Gate | Status | Approved | Preview |\n|---|---|---|---|\n${GATES.map((g) => (passed.includes(g) ? `| ${g} | passed | 2026-01-02 | https://example.com/p |` : `| ${g} | not started | | |`)).join('\n')}\n\nCore components: ${core}\n\n## Decisions\n`;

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

test('G4: web core components need Core, the rest need System', () => {
  const three = ['Direction', 'Foundations', 'Core'];
  const files = { 'src/components/button/button.tsx': '', 'src/components/card/card.tsx': '' };
  const early = run(repo({ ...files, 'PROGRESS.md': progress(['Direction', 'Foundations'], 'button') }));
  assert.equal(early.status, 1);
  assert.match(early.stderr, /button needs the Core gate/);
  const core = run(repo({ ...files, 'PROGRESS.md': progress(three, 'button') }));
  assert.match(core.stderr, /card needs the System gate/);
  assert.doesNotMatch(core.stderr, /button needs/);
  assert.equal(run(repo({ ...files, 'PROGRESS.md': progress([...three, 'System'], 'button') })).status, 0);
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
