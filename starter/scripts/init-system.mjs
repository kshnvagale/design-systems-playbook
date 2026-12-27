#!/usr/bin/env node
// Set up a design-system repo that passes its own checks from the first commit.
//
//   node <starter>/scripts/init-system.mjs <target-dir> --name "Acme" --package @acme/ui [--skill acme-ui]
//       [--platforms web,ios,android] [--android-package com.acme.ds.tokens]
//
// Copies the tools and the example system to the repo root, writes package.json with commands that
// point at the root, and adds CLAUDE.md, PROGRESS.md, eslint.config.js and a GitHub Actions workflow.
// --platforms limits the generated token files (default: all three). Change it later in
// registry/registry.json `system.platforms`, then run tokens:build.
// Never overwrites: if any file it would write exists, it lists them and writes nothing.

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const starter = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TOOLS = ['scripts', 'a11y', 'mcp', 'schemas', 'eslint-plugin', 'codemods', 'coverage'];
const SYSTEM = ['tokens', 'icons', 'specs', 'preview', 'registry', 'skill'];

const [target, ...rest] = process.argv.slice(2);
const opts = {};
for (let i = 0; i < rest.length; i += 2) opts[rest[i].replace(/^--/, '')] = rest[i + 1];
const { name, package: pkg } = opts;
const platforms = (opts.platforms ?? 'web,ios,android').split(',');
const androidPackage = opts['android-package'];
const platformsOk = platforms.every((p) => ['web', 'ios', 'android'].includes(p));
const androidOk = !('android-package' in opts) || (platforms.includes('android') && /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(androidPackage ?? ''));
const skill = opts.skill ?? pkg?.replace(/^@/, '').replace('/', '-');
if (!target || target.startsWith('--') || !name || !/^@[a-z0-9-]+\/[a-z0-9-]+$/.test(pkg ?? '') || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(skill) || !platformsOk || !androidOk) {
  console.error('usage: init-system.mjs <target-dir> --name "Acme" --package @acme/ui [--skill acme-ui] [--platforms web,ios,android] [--android-package com.acme.ds.tokens]');
  process.exit(2);
}

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const plan = new Map(); // target path -> { from } or { text }
for (const t of TOOLS) for (const f of walk(join(starter, t))) plan.set(relative(starter, f), { from: f });
for (const f of ['scripts/init-system.mjs', 'scripts/add-native.mjs']) plan.delete(f); // these run from the starter
for (const s of SYSTEM) for (const f of walk(join(starter, 'example', s))) plan.set(relative(join(starter, 'example'), f), { from: f });
// The example's React Button waits for the Core gate, so its page starts as plain HTML.
for (const f of [...plan.keys()].filter((f) => /^preview\/.*\.tsx$/.test(f))) {
  plan.delete(f);
  const script = `specs/${f.slice('preview/'.length, -'.tsx'.length)}.keyboard.json`;
  plan.set(script, { text: readFileSync(plan.get(script).from, 'utf8').replaceAll(f, f.replace(/tsx$/, 'html')) });
}

const template = (f) => readFileSync(join(starter, 'templates', f), 'utf8').replaceAll('{{NAME}}', name).replaceAll('{{PACKAGE}}', pkg);
plan.set('CLAUDE.md', { text: template('CLAUDE.template.md') });
plan.set('PROGRESS.md', { text: template('PROGRESS.md') });
plan.set('eslint.config.js', { text: template('eslint.config.js') });
plan.set('.github/workflows/verify.yml', { text: template('verify.yml') });
plan.set('src/components/.gitkeep', { text: '' });
plan.set('vitest.config.ts', { from: join(starter, 'example/vitest.config.ts') });
plan.set('tsconfig.json', { text: template('tsconfig.json') });
plan.set('src/env.d.ts', { text: template('env.d.ts') });

const registry = JSON.parse(readFileSync(join(starter, 'example/registry/registry.json'), 'utf8').replaceAll('@brand/ui', pkg));
Object.assign(registry.system, { name, skill, platforms, ...(androidPackage ? { androidPackage } : {}) });
// build/ is generated for the chosen platforms below, not copied.
plan.set('registry/registry.json', { text: JSON.stringify(registry, null, 2) + '\n' });

const resolver = JSON.parse(readFileSync(join(starter, 'example/tokens/design-system.resolver.json'), 'utf8'));
plan.set('tokens/design-system.resolver.json', { text: JSON.stringify({ ...resolver, name: `${name} system` }, null, 2) + '\n' });

const base = JSON.parse(readFileSync(join(starter, 'package.json'), 'utf8'));
plan.set('package.json', {
  text: JSON.stringify({
    name: `${skill}-system`,
    private: true,
    version: '0.0.0',
    type: 'module',
    engines: base.engines,
    scripts: {
      'tokens:build': 'node scripts/generate-foundations.mjs . && node scripts/build-tokens.mjs . && node scripts/generate-skill.mjs . --repo',
      'foundations:check': 'node scripts/generate-foundations.mjs . --check',
      'tokens:check': 'node scripts/build-tokens.mjs . --check',
      'skill:build': 'node scripts/generate-skill.mjs . --repo',
      'skill:check': 'node scripts/generate-skill.mjs . --repo --check',
      gates: 'node scripts/check-tokens.mjs . && node scripts/check-bindings.mjs . && node scripts/check-brands.mjs . && node scripts/check-registry.mjs . && node scripts/check-layers.mjs registry/registry.json src/components',
      'progress:check': 'node scripts/check-progress.mjs .',
      typecheck: 'tsc',
      test: 'vitest run --passWithNoTests',
      lint: 'eslint --no-error-on-unmatched-pattern src',
      a11y: 'node a11y/check-a11y.mjs .',
      verify: 'npm run foundations:check && npm run tokens:check && npm run skill:check && npm run gates && npm run progress:check && npm run typecheck && npm test && npm run lint',
      mcp: 'node mcp/server.mjs .',
    },
    devDependencies: { ...base.devDependencies, 'typescript-eslint': '^8.46.0' },
  }, null, 2) + '\n',
});

const generated = ['AGENTS.md', `.agents/skills/${skill}`, `.claude/skills/${skill}`];
const taken = [...plan.keys(), 'build', ...generated].filter((p) => existsSync(join(target, p)));
if (taken.length) {
  console.error(`nothing written: these already exist in ${target}\n  ` + taken.join('\n  '));
  process.exit(1);
}
for (const [rel, f] of plan) {
  const to = join(target, rel);
  mkdirSync(dirname(to), { recursive: true });
  f.from ? copyFileSync(f.from, to) : writeFileSync(to, f.text);
}
const ignore = join(target, '.gitignore');
const lines = existsSync(ignore) ? readFileSync(ignore, 'utf8') : '';
if (!/^\/?node_modules\/?$/m.test(lines)) writeFileSync(ignore, `${lines}${lines && !lines.endsWith('\n') ? '\n' : ''}node_modules/\n`);
execFileSync('node', ['scripts/build-tokens.mjs', '.'], { cwd: target, stdio: 'inherit' });
execFileSync('node', ['scripts/generate-skill.mjs', '.', '--repo'], { cwd: target, stdio: 'inherit' });
console.log(`${name} is set up in ${target}. Next: npm install, npm run verify, then commit everything, package-lock.json included.`);
if (platforms.includes('android') && !androidPackage) console.log('The Android token files use the placeholder package com.brand.ds.tokens. Set system.androidPackage in registry/registry.json, then run npm run tokens:build.');
