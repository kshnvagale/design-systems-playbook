#!/usr/bin/env node
// Brand primitives, derived from a few inputs (rebrand.md rule 4).
//
//   node scripts/generate-foundations.mjs <system-dir>           write tokens/brands/<name>.json
//   node scripts/generate-foundations.mjs <system-dir> --check   regenerate in memory, fail on any diff
//
// Reads every tokens/brands/<name>.params.json and writes tokens/brands/<name>.json beside it.
// It emits only the primitives the semantic layer points at (SKILL.md order of operations,
// step 5), so the orphan gate A2 stays green. The generator itself, with the names it owns and the
// params it takes, is lib/foundations.mjs.

import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { readJson } from './lib/tokens.mjs';
import { generateBrand, validateParams, ownedAliases } from './lib/foundations.mjs';

export { generateBrand, validateParams };

// Every alias in the system's token files (brand outputs excluded) that the generator owns.
export function referencedNames(dir) {
  const tokensDir = join(dir, 'tokens');
  return ownedAliases(readdirSync(tokensDir).filter((f) => f.endsWith('.json') && !f.endsWith('.resolver.json')).map((f) => readJson(join(tokensDir, f))));
}

export function generate(dir) {
  const brandsDir = join(dir, 'tokens', 'brands');
  if (!existsSync(brandsDir)) throw new Error(`No tokens/brands/ in ${dir}`);
  const names = referencedNames(dir);
  const files = {};
  for (const f of readdirSync(brandsDir).filter((f) => f.endsWith('.params.json')).sort()) {
    const brand = f.replace('.params.json', '');
    const doc = generateBrand(readJson(join(brandsDir, f)), names, `brands/${f}`);
    files[`${brand}.json`] = JSON.stringify(doc, null, 2) + '\n';
  }
  if (!Object.keys(files).length) throw new Error('No tokens/brands/*.params.json found');
  return files;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2];
  if (!dir) {
    console.error('usage: generate-foundations.mjs <system-dir> [--check]');
    process.exit(2);
  }
  let files;
  try {
    files = generate(dir);
  } catch (err) {
    console.error(`foundations generation failed:\n${err.message}`);
    process.exit(1);
  }
  const brandsDir = join(dir, 'tokens', 'brands');
  if (process.argv.includes('--check')) {
    const stale = Object.entries(files).filter(([f, c]) => !existsSync(join(brandsDir, f)) || readFileSync(join(brandsDir, f), 'utf8') !== c).map(([f]) => f);
    if (stale.length) {
      console.error(`foundations drift: ${stale.join(', ')} differ from the params. Run foundations:build and commit.`);
      process.exit(1);
    }
    console.log(`foundations:check ok (${Object.keys(files).length} brands match their params)`);
  } else {
    for (const [f, c] of Object.entries(files)) writeFileSync(join(brandsDir, f), c);
    console.log(`wrote ${Object.keys(files).map((f) => 'tokens/brands/' + f).join(', ')}`);
  }
}
