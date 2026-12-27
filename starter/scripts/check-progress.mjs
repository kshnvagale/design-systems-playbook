#!/usr/bin/env node
// The approval gates, checked in CI (references/preview.md, references/projects.md). Agent hooks
// can do this at edit time, but they do not run everywhere, so CI is where it has to hold.
//
//   node scripts/check-progress.mjs <dir> [--base <git-ref>] [--web <components-dir>] [--native <components-dir>]...
//
// G1  PROGRESS.md has a Gates table with every gate and a known status
// G2  a passed gate has an approval date and a preview link
// G3  gates pass in order: Direction, Foundations, Core, System, Templates
// G4  no component code before its gate: core components need Core on web and Foundations on
//     native (the first native batch is what the Core gate judges); every other one needs System,
//     and a passed group that lists it under "Component groups"
// G5  when the registry names a design tool (system.designTool), each ticked component under Build
//     says "design: yes" or "design: no" (handoff.md). "no" passes, because the design version is
//     made after the code merges, and is counted in the summary so it is not forgotten
// G6  a component group has a known status and lists its components; a passed one has an approval
//     date and a preview link, and the System gate has passed
//
// With --base, G4 reads the approvals from PROGRESS.md at that ref, so a pull request cannot
// approve a gate and use the approval in the same change. No PROGRESS.md there means nothing is
// approved. What this cannot know is who typed "passed": the person approves by merging that change.
//
// --web expects one folder per component, named by registry id (default src/components).
// --native expects files named after the component, such as DSButton.swift or DsButton.kt. Code that
// several components share goes in a folder called support, which is not read as a component.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, basename } from 'node:path';

export const GATES = ['Direction', 'Foundations', 'Core', 'System', 'Templates'];
const STATUSES = ['not started', 'in review', 'changes requested', 'passed', 'skipped'];

const sectionOf = (text, title) => text.split(/^## /m).slice(1).find((s) => s.split('\n')[0].trim() === title) ?? '';
const rows = (section) => section.split('\n').map((line) => line.split('|').slice(1, -1).map((c) => c.trim()));
const names = (list) => list.split(',').map((c) => c.replaceAll('`', '').trim()).filter(Boolean);

export function parseProgress(text) {
  const gates = {};
  for (const cells of rows(sectionOf(text, 'Gates'))) {
    if (cells.length < 4 || !GATES.includes(cells[0])) continue;
    gates[cells[0]] = { status: cells[1].toLowerCase(), approved: cells[2], preview: cells[3] };
  }
  const groups = rows(sectionOf(text, 'Component groups'))
    .filter((cells) => cells.length >= 5 && cells[0] !== 'Group' && !/^[-: ]*$/.test(cells[0]))
    .map(([name, components, status, approved, preview]) => ({ name, components: names(components), status: status.toLowerCase(), approved, preview }));
  const line = text.match(/^Core components:(.*)$/m)?.[1].trim() ?? '';
  const core = /^none/i.test(line) ? [] : names(line);
  return { gates, core, groups };
}

export function checkGates({ gates, groups }) {
  const errors = [];
  const evidence = (rule, name, e) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.approved)) errors.push(`${rule} ${name} is passed without an approval date (YYYY-MM-DD)`);
    if (!/https?:\/\/|\]\([^)]+\)/.test(e.preview)) errors.push(`${rule} ${name} is passed without a preview link`);
  };
  for (const g of GATES) {
    const e = gates[g];
    if (!e) {
      errors.push(`G1 no "${g}" row in the Gates table`);
      continue;
    }
    if (!STATUSES.includes(e.status)) errors.push(`G1 ${g}: unknown status "${e.status}"`);
    if (e.status === 'skipped' && g !== 'Templates') errors.push(`G1 ${g} cannot be skipped`);
    if (e.status !== 'passed') continue;
    evidence('G2', g, e);
    const open = GATES.slice(0, GATES.indexOf(g)).find((p) => gates[p]?.status !== 'passed');
    if (open) errors.push(`G3 ${g} is passed but ${open} is not`);
  }
  for (const e of groups) {
    if (!STATUSES.includes(e.status) || e.status === 'skipped') errors.push(`G6 ${e.name}: unknown status "${e.status}"`);
    if (!e.components.length) errors.push(`G6 ${e.name} lists no components`);
    if (e.status !== 'passed') continue;
    evidence('G6', e.name, e);
    if (gates.System?.status !== 'passed') errors.push(`G6 ${e.name} is passed but System is not`);
  }
  return errors;
}

// Component lines are the checkboxes whose first words are a registry id: "- [x] Icon Button  design: yes".
export function checkDesign(text, ids, designTool) {
  const errors = [];
  const waiting = [];
  const section = sectionOf(text, 'Build');
  for (const [, tick, rest] of section.matchAll(/^\s*- \[([ xX])\] (.+)$/gm)) {
    const id = rest.split(/\s{2,}|\s+\w+:/)[0].replaceAll('`', '').trim().toLowerCase().replaceAll(' ', '-');
    if (!ids.includes(id) || tick === ' ') continue;
    const value = rest.match(/\bdesign:\s*(\S+)/)?.[1];
    if (value && !designTool) errors.push(`G5 ${id}: has a design entry, but system.designTool in the registry names no tool`);
    else if (designTool && !['yes', 'no'].includes(value)) errors.push(`G5 ${id}: ticked without "design: yes" or "design: no"; the library is in ${designTool}`);
    else if (value === 'no') waiting.push(id);
  }
  return { errors, waiting };
}

const visible = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => !f.startsWith('.')) : []);

function nativeFiles(dir, acc = []) {
  for (const f of visible(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) f.toLowerCase() !== 'support' && nativeFiles(p, acc);
    else if (/\.(swift|kt)$/.test(f) && !/(Tokens|Tests?)\.(swift|kt)$/.test(f)) acc.push(p);
  }
  return acc;
}

const pascal = (id) => id.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');

// Code that exists, as { id, platform, path }. A native file belongs to the longest id its name starts with.
export function componentsIn({ web = [], native = [], ids = [] }) {
  const found = [];
  for (const dir of web) {
    for (const f of visible(dir)) {
      if (statSync(join(dir, f)).isDirectory()) found.push({ id: f, platform: 'web', path: join(dir, f) });
    }
  }
  const byLength = [...ids].sort((a, b) => b.length - a.length);
  for (const dir of native) {
    for (const p of nativeFiles(dir)) {
      const stem = basename(p).replace(/\.\w+$/, '').replace(/^(DS|Ds)(?=[A-Z])/, '');
      found.push({ id: byLength.find((id) => stem.startsWith(pascal(id))) ?? stem, platform: 'native', path: p });
    }
  }
  return found;
}

export function checkCode({ gates, core, groups }, components) {
  const passed = (g) => gates[g]?.status === 'passed';
  const approved = new Set(groups.filter((g) => g.status === 'passed').flatMap((g) => g.components));
  const errors = [];
  for (const c of components) {
    const need = !core.includes(c.id) ? 'System' : c.platform === 'native' ? 'Foundations' : 'Core';
    if (!passed(need)) errors.push(`G4 ${c.path}: ${c.id} needs the ${need} gate, which is not passed`);
    else if (need === 'System' && !approved.has(c.id)) errors.push(`G4 ${c.path}: ${c.id} is in no approved group under "Component groups" in PROGRESS.md`);
  }
  return errors;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [dir, ...rest] = process.argv.slice(2);
  const opts = { base: [], web: [], native: [] };
  let bad = !dir || dir.startsWith('--');
  for (let i = 0; i < rest.length; i += 2) {
    const key = rest[i].replace(/^--/, '');
    if (!opts[key] || !rest[i + 1]) bad = true;
    else opts[key].push(rest[i + 1]);
  }
  if (bad) {
    console.error('usage: check-progress.mjs <dir> [--base <git-ref>] [--web <dir>] [--native <dir>]...');
    process.exit(2);
  }
  const file = join(dir, 'PROGRESS.md');
  if (!existsSync(file)) {
    console.error('error G1 PROGRESS.md does not exist');
    process.exit(1);
  }
  const progress = parseProgress(readFileSync(file, 'utf8'));
  const errors = checkGates(progress);

  let approvals = progress;
  const base = opts.base.at(-1);
  if (base) {
    const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    try {
      git('rev-parse', '--verify', `${base}^{commit}`);
    } catch {
      console.error(`error cannot read ${base}. Fetch it first (in GitHub Actions, checkout with fetch-depth: 0)`);
      process.exit(2);
    }
    // ls-tree tells "not there" (nothing approved) apart from a failed read, which must not pass as either.
    approvals = git('ls-tree', '--name-only', base, './PROGRESS.md').trim()
      ? parseProgress(git('show', `${base}:./PROGRESS.md`))
      : { gates: {}, core: [], groups: [] };
  }
  const registry = join(dir, 'registry', 'registry.json');
  const { components: entries = [], system } = existsSync(registry) ? JSON.parse(readFileSync(registry, 'utf8')) : {};
  const ids = entries.map((c) => c.id);
  const web = (opts.web.length ? opts.web : ['src/components']).map((d) => join(dir, d));
  const components = componentsIn({ web, native: opts.native.map((d) => join(dir, d)), ids });
  errors.push(...checkCode(approvals, components).map((e) => (base ? `${e} on ${base}` : e)));

  const design = checkDesign(readFileSync(file, 'utf8'), ids, system?.designTool);
  errors.push(...design.errors);

  for (const e of errors) console.error('error ' + e);
  if (errors.length) process.exit(1);
  const done = GATES.filter((g) => progress.gates[g].status === 'passed');
  console.log(`progress check ok (passed: ${done.join(', ') || 'none'}; ${components.length} component paths${design.waiting.length ? `; not in the design library yet: ${design.waiting.join(', ')}` : ''})`);
}
