#!/usr/bin/env node
// The playbook's own gate. It tells every design system to enforce its rules in CI, so it
// enforces its own:
//
// P1  every file a doc names in backticks (`references/x.md`, `x.md`, `starter/...`) exists
// P2  every relative markdown link resolves
// P3  every reference file is routed from SKILL.md and listed in the README map
// P4  the token sizes README states are within 15% of the files' real size (chars / 4)
// P5  SKILL.md routing and README map name no file that does not exist (covered by P1)
//
//   node tools/check-playbook.mjs

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const rel = (p) => relative(root, p);

const docs = ['README.md', 'SKILL.md', ...readdirSync(join(root, 'references')).filter((f) => f.endsWith('.md')).map((f) => `references/${f}`), 'starter/README.md'];
const refs = readdirSync(join(root, 'references')).filter((f) => f.endsWith('.md'));

// Names that appear in backticks as examples of files a built system has, not playbook files.
const EXAMPLE_FILES = new Set(['SKILL.md', 'AGENTS.md', 'PROGRESS.md', 'README.md', 'CLAUDE.md', 'llms.txt', 'tokens.json', 'registry.json', 'direction.md', 'foundations.params.json', 'package-lock.json']);

for (const doc of docs) {
  const path = join(root, doc);
  const text = readFileSync(path, 'utf8').replace(/```[\s\S]*?```/g, '');
  // P1
  for (const m of text.matchAll(/`((?:references\/|starter\/)?[\w./-]+\.(?:md|mjs|cjs|js|json))`/g)) {
    const name = m[1];
    if (EXAMPLE_FILES.has(name) || /^design\//.test(name) || /\{/.test(name)) continue;
    const candidates = name.startsWith('references/') || name.startsWith('starter/')
      ? [join(root, name)]
      : [join(dirname(path), name), join(root, 'references', name), join(root, name), join(root, 'starter', name)];
    const isPlaybookName = name.startsWith('references/') || name.startsWith('starter/') || refs.includes(name);
    if (isPlaybookName && !candidates.some(existsSync)) errors.push(`P1 ${doc}: names \`${name}\`, which does not exist`);
  }
  // P2
  for (const m of text.matchAll(/\]\((?!https?:|mailto:|#)([^)\s]+)\)/g)) {
    const target = m[1].split('#')[0];
    if (!target) continue;
    if (!existsSync(join(dirname(path), target))) errors.push(`P2 ${doc}: link to ${target} does not resolve`);
  }
}

// P3
const skill = readFileSync(join(root, 'SKILL.md'), 'utf8');
const readme = readFileSync(join(root, 'README.md'), 'utf8');
for (const f of refs) {
  if (!skill.includes(`references/${f}`)) errors.push(`P3 references/${f} is not routed from SKILL.md`);
  if (!new RegExp(`\\b${f.replace('.', '\\.')}\\b`).test(readme)) errors.push(`P3 references/${f} is missing from the README map`);
}

// P4
const tokens = (files) => Math.round(files.reduce((n, f) => n + statSync(join(root, f)).size, 0) / 4);
const skillTokens = tokens(['SKILL.md']);
const allTokens = tokens(['SKILL.md', ...refs.map((f) => `references/${f}`)]);
const statedSkill = readme.match(/\| `SKILL\.md` \| [^|]+\| ~([\d,]+) tokens \|/);
const statedAll = readme.match(/All the files at once is ~(\d+)k/);
const within = (stated, real) => Math.abs(stated - real) / real <= 0.15;
if (!statedSkill) errors.push('P4 README no longer states the SKILL.md size in the "How it loads" table');
else if (!within(Number(statedSkill[1].replace(',', '')), skillTokens)) errors.push(`P4 README says SKILL.md is ~${statedSkill[1]} tokens; it is about ${skillTokens.toLocaleString('en-US')}`);
if (!statedAll) errors.push('P4 README no longer states the size of all files');
else if (!within(Number(statedAll[1]) * 1000, allTokens)) errors.push(`P4 README says all files are ~${statedAll[1]}k tokens; they are about ${Math.round(allTokens / 1000)}k`);

for (const e of errors) console.error('error ' + e);
if (errors.length) process.exit(1);
console.log(`playbook check ok (${docs.length} docs, ${refs.length} references; SKILL.md ~${skillTokens} tokens, all ~${Math.round(allTokens / 1000)}k)`);
