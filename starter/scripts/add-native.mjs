#!/usr/bin/env node
// Add the native starter to a repo that init-system.mjs set up: the Swift package, the Gradle build,
// the lint rules, the snapshot tests and Button on both. With iOS, also the workflow that builds it.
//
//   node <starter>/scripts/add-native.mjs <repo> [--ios] [--android]      default: what the registry ships
//
// Run it after the Foundations gate: the first native components are what the Core gate judges, and
// progress:check refuses them earlier. It renames the placeholder package to the registry's
// system.androidPackage, and points progress:check at the native folders.
// Never overwrites: if any file it would write exists, it lists them and writes nothing.

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync, chmodSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseProgress } from './check-progress.mjs';

const fail = (message, code = 1) => {
  console.error(message);
  process.exit(code);
};
const starter = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const example = join(starter, 'example');
const [target, ...flags] = process.argv.slice(2);
if (!target || target.startsWith('--') || flags.some((f) => !['--ios', '--android'].includes(f))) fail('usage: add-native.mjs <repo> [--ios] [--android]', 2);
for (const f of ['registry/registry.json', 'PROGRESS.md', 'package.json']) if (!existsSync(join(target, f))) fail(`${target} has no ${f}: run init-system.mjs first`);

const { system } = JSON.parse(readFileSync(join(target, 'registry/registry.json'), 'utf8'));
const shipped = system.platforms ?? ['web', 'ios', 'android'];
const want = flags.length ? flags.map((f) => f.slice(2)) : ['ios', 'android'].filter((p) => shipped.includes(p));
if (!want.length) fail('the registry ships no native platform; add ios or android to system.platforms first');
for (const p of want) if (!shipped.includes(p)) fail(`${p} is not in the registry's system.platforms; add it and run npm run tokens:build first`);
if (want.includes('android') && !system.androidPackage) fail('set system.androidPackage in registry/registry.json (for example "com.acme.ds.tokens") and run npm run tokens:build first');
if (parseProgress(readFileSync(join(target, 'PROGRESS.md'), 'utf8')).gates.Foundations?.status !== 'passed') fail('the Foundations gate is not passed in PROGRESS.md; native components come after it');

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const skip = /(^|\/)(build|\.gradle|\.kotlin|local\.properties)(\/|$)/;
const name = system.name.replace(/[^A-Za-z0-9]+(.)?/g, (_, c) => (c ?? '').toUpperCase());
const base = (system.androidPackage ?? 'com.brand.ds.tokens').replace(/\.tokens$/, '');
// In this order: the token package keeps its own name, whatever it ends in.
const RENAMES = [
  ['com.brand.ds.tokens', system.androidPackage],
  ['com.brand.feature.sample', `${base}.sample`],
  ['com.brand.ds', base],
  ['ExampleDesignSystem', `${name}DesignSystem`],
  ['example-design-system', `${name.toLowerCase()}-design-system`],
].filter(([, to]) => to);
const rename = (text, sep = '.') => RENAMES.reduce((t, [from, to], i) => t.replaceAll(from.replaceAll('.', sep), `\u0000${i}\u0000`), text).replace(/\u0000(\d)\u0000/g, (_, i) => RENAMES[i][1].replaceAll('.', sep));

const sources = [
  ...(want.includes('ios') ? [join(example, 'Package.swift')] : []),
  join(example, 'native/verify-mac.sh'),
  ...want.flatMap((p) => walk(join(example, 'native', p))),
].filter((f) => !skip.test(relative(example, f)));
const plan = new Map(sources.map((f) => [rename(relative(example, f), '/'), f]));
if (want.includes('ios')) plan.set('.github/workflows/verify-ios.yml', join(starter, 'templates/verify-ios.yml'));
const taken = [...plan.keys()].filter((f) => existsSync(join(target, f)));
if (taken.length) fail(`nothing written: these already exist in ${target}\n  ` + taken.join('\n  '));
for (const [rel, from] of plan) {
  const to = join(target, rel);
  mkdirSync(dirname(to), { recursive: true });
  const bytes = readFileSync(from);
  writeFileSync(to, bytes.includes(0) ? bytes : rename(bytes.toString('utf8')));
  chmodSync(to, statSync(from).mode);
}

const pkgPath = join(target, 'package.json');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
const dirs = [...(want.includes('ios') ? ['native/ios/Sources/DSComponents'] : []), ...(want.includes('android') ? ['native/android/ds-components/src/main'] : [])];
const before = pkg.scripts?.['progress:check'];
if (before) {
  pkg.scripts['progress:check'] = [before, ...dirs.filter((d) => !before.includes(d)).map((d) => `--native ${d}`)].join(' ');
  writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
}
console.log(`wrote ${plan.size} native files to ${target}. Put button on the "Core components" line in PROGRESS.md, or progress:check asks for the System gate and an approved group.`);
if (want.includes('android')) console.log('Android: cd native/android && ./setup-sdk.sh (a sandbox with no SDK), then ./gradlew :ds-components:recordRoborazziDebug, look at the images and commit them.');
if (want.includes('ios')) console.log('iOS: RECORD=1 ./native/verify-mac.sh ios, on a Mac. .github/workflows/verify-ios.yml runs the same checks on a GitHub Mac; make its `ios` job a required check. On a private repo macOS minutes cost about ten times Linux ones.');
if (!before) console.log(`package.json has no progress:check script; add ${dirs.map((d) => `--native ${d}`).join(' ')} where you run check-progress.mjs.`);
