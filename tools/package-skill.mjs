#!/usr/bin/env node
// Packages the playbook as an installable skill: dist/<name>.skill, a zip with the skill
// folder at its root. Upload it at claude.ai (Customize > Skills), or unzip it into
// ~/.claude/skills/ for Claude Code.
//
//   node tools/package-skill.mjs [out-dir]     default out-dir: dist/
//
// Ships SKILL.md, references/ and starter/, tracked files only. Leaves out
// starter/example/agents/: it holds a generated SKILL.md, and an upload may contain only one.
// `npm run skill:build` in starter/ recreates it.
//
// Needs git and the `zip` command.

import { readFileSync, mkdirSync, mkdtempSync, copyFileSync, rmSync, existsSync } from 'node:fs';
import { join, dirname, resolve, basename } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(process.argv[2] ?? join(root, 'dist'));
const SHIP = ['SKILL.md', 'references', 'starter'];
const LEAVE_OUT = ['starter/example/agents/'];

const fail = (msg) => {
  console.error('error ' + msg);
  process.exit(1);
};

// The limits an upload is checked against: https://claude.com/docs/skills/how-to
const front = readFileSync(join(root, 'SKILL.md'), 'utf8').match(/^---\n([\s\S]*?)\n---\n/)?.[1];
if (!front) fail('SKILL.md has no frontmatter');
const field = (key) => front.match(new RegExp(`^${key}:\\s*"?(.*?)"?\\s*$`, 'm'))?.[1] ?? '';
const name = field('name');
const description = field('description');
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || name.length > 64) fail(`name "${name}" must be kebab-case, 64 characters at most`);
if (!description || description.length > 1024) fail(`description is ${description.length} characters; it must be 1 to 1,024`);
if (/[<>]/.test(description)) fail('description must not contain angle brackets');

const files = execFileSync('git', ['ls-files', '-z', '--', ...SHIP], { cwd: root, encoding: 'utf8' })
  .split('\0')
  .filter((f) => f && existsSync(join(root, f)) && !LEAVE_OUT.some((p) => f.startsWith(p)));
const entries = files.filter((f) => basename(f) === 'SKILL.md');
if (entries.length !== 1) fail(`a skill holds exactly one SKILL.md, found: ${entries.join(', ')}`);

const stage = mkdtempSync(join(tmpdir(), 'skill-'));
try {
  for (const f of files) {
    const to = join(stage, name, f);
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(join(root, f), to);
  }
  mkdirSync(outDir, { recursive: true });
  const out = join(outDir, `${name}.skill`);
  rmSync(out, { force: true });
  execFileSync('zip', ['-qrX', out, name], { cwd: stage });
  console.log(`wrote ${out} (${files.length} files)`);
} finally {
  rmSync(stage, { recursive: true, force: true });
}
