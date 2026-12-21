#!/usr/bin/env node
// Layer boundary audit (references/build-architecture.md): tokens -> icons -> atoms -> molecules ->
// organisms, one way only. Layers come from registry.json, so there is no second list to drift.
//
//   node scripts/check-layers.mjs <registry.json> <components-dir> [--package @brand/ui]
//
// Expects one folder per component, named by its registry id: <components-dir>/<id>/**.
// Fails when a file imports a component from a higher layer, or a component the registry
// does not know. Relative imports and package subpath imports are both checked.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, resolve, dirname, sep } from 'node:path';

const RANK = { tokens: 0, icons: 1, atom: 2, layout: 2, molecule: 3, organism: 4 };
const IMPORT = /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|require\(\s*['"]([^'"]+)['"]\s*\)/g;

function files(dir, acc = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) files(p, acc);
    else if (/\.(m?[jt]sx?)$/.test(f) && !/\.(test|spec|stories)\./.test(f)) acc.push(p);
  }
  return acc;
}

export function checkLayers(registryPath, componentsDir, pkg) {
  const registry = JSON.parse(readFileSync(registryPath, 'utf8'));
  pkg = pkg ?? registry.package?.web;
  const layer = new Map((registry.components ?? []).map((c) => [c.id, c.layer]));
  const root = resolve(componentsDir);
  const errors = [];
  if (!existsSync(root)) return { errors: [`L0 ${componentsDir} does not exist`], checked: 0 };
  const all = files(root);
  for (const file of all) {
    const from = relative(root, file).split(sep)[0];
    if (!layer.has(from)) {
      errors.push(`L1 ${relative(process.cwd(), file)}: folder "${from}" is not a registry id`);
      continue;
    }
    const src = readFileSync(file, 'utf8');
    for (const m of src.matchAll(IMPORT)) {
      const spec = m[1] ?? m[2] ?? m[3];
      let to = null;
      if (spec.startsWith('.')) {
        const target = resolve(dirname(file), spec);
        if (!target.startsWith(root + sep)) continue;
        to = relative(root, target).split(sep)[0];
      } else if (pkg && spec.startsWith(pkg + '/')) {
        to = spec.slice(pkg.length + 1).split('/')[0];
        if (to === 'tokens' || to === 'styles') continue;
      } else continue;
      if (to === from) continue;
      if (!layer.has(to)) {
        errors.push(`L1 ${relative(process.cwd(), file)}: imports "${spec}", which is not a registered component`);
        continue;
      }
      if (RANK[layer.get(to)] > RANK[layer.get(from)]) {
        errors.push(`L2 ${relative(process.cwd(), file)}: ${from} (${layer.get(from)}) imports ${to} (${layer.get(to)}); layers only import downward`);
      }
    }
  }
  return { errors, checked: all.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [registryPath, dir] = process.argv.slice(2);
  const pi = process.argv.indexOf('--package');
  if (!registryPath || !dir) {
    console.error('usage: check-layers.mjs <registry.json> <components-dir> [--package @brand/ui]');
    process.exit(2);
  }
  const { errors, checked } = checkLayers(registryPath, dir, pi > 0 ? process.argv[pi + 1] : undefined);
  for (const e of errors) console.error('error ' + e);
  if (errors.length) process.exit(1);
  console.log(`layer audit ok (${checked} files)`);
}
