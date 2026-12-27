#!/usr/bin/env node
// Second-brand gate (rebrand.md, "The second-brand test").
//
//   node scripts/check-brands.mjs <system-dir>
//
// The token and binding gates already run in every brand x theme context, so a second brand
// that breaks contrast fails there. This gate adds what only a comparison between brands shows:
//
// SB1  the resolver has a `brand` modifier with at least one testOnly context: a throwaway
//      brand that CI checks and the build never ships
// SB2  every brand has its params file, and its generated file is current (generate-foundations)
// SB3  every visual binding changes between the real brand and the test brand in at least one
//      theme. A value that does not move is hardcoded, or not fed by the brand inputs.
//      A semantic token may opt out with $extensions["org.design-systems-playbook"]:
//      { "brand": "fixed", "reason": "..." }, for values a rebrand must not move (focus width).

import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readResolver, loadTokens, resolve, readJson, EXT } from './lib/tokens.mjs';
import { generate } from './generate-foundations.mjs';

// Properties a re-skin moves (rebrand.md: colour, typeface, scale, radius, border, depth).
const BRANDED = ['background', 'color', 'border-color', 'border-width', 'radius', 'elevation', 'typography', 'gradient'];

export function checkBrands(dir) {
  const errors = [];
  const { modifiers } = readResolver(dir);
  const brand = modifiers.brand;
  if (!brand) return { errors: ['SB1 the resolver has no `brand` modifier; add one with a throwaway second brand (rebrand.md)'], warnings: [] };
  const real = brand.default ?? Object.keys(brand.contexts)[0];
  const tests = brand.testOnly.filter((c) => c in brand.contexts);
  if (!tests.length) errors.push('SB1 the brand modifier marks no testOnly context; add a throwaway second brand that CI checks and the build skips');

  const brandsDir = join(dir, 'tokens', 'brands');
  for (const ctx of Object.keys(brand.contexts)) {
    if (!existsSync(join(brandsDir, `${ctx}.params.json`))) errors.push(`SB2 brand "${ctx}" has no tokens/brands/${ctx}.params.json; brand primitives are generated, never hand-picked`);
  }
  try {
    for (const [file, content] of Object.entries(generate(dir))) {
      const p = join(brandsDir, file);
      if (!existsSync(p) || readFileSync(p, 'utf8') !== content) errors.push(`SB2 tokens/brands/${file} is stale; run generate-foundations and commit`);
    }
  } catch (err) {
    errors.push(`SB2 ${err.message}`);
  }

  const themes = modifiers.theme ? Object.keys(modifiers.theme.contexts) : [undefined];
  const flats = {};
  const load = (b, t) => (flats[`${b}/${t}`] ??= loadTokens(dir, t ? { brand: b, theme: t } : { brand: b }));
  const value = (b, t, token) => {
    try {
      return JSON.stringify(resolve(load(b, t), token));
    } catch {
      return null; // unresolved aliases are reported by check-tokens
    }
  };
  const specsDir = join(dir, 'specs');
  const specs = existsSync(specsDir) ? readdirSync(specsDir).filter((f) => f.endsWith('.bindings.json')) : [];
  for (const test of tests) {
    for (const file of specs) {
      const spec = readJson(join(specsDir, file));
      const seen = new Set();
      for (const b of spec.bindings ?? []) {
        if (!BRANDED.includes(b.property) || seen.has(b.token)) continue;
        seen.add(b.token);
        const tok = load(real, themes[0])[b.token];
        const fixed = tok?.$extensions?.[EXT];
        if (fixed?.brand === 'fixed' && !fixed.reason) errors.push(`SB3 ${b.token} is marked brand-fixed without a reason`);
        if (!tok || fixed?.brand === 'fixed') continue;
        const moves = themes.some((t) => value(real, t, b.token) !== value(test, t, b.token));
        // No gradient in either brand is a decision, not a hardcoded value.
        if (!moves && !(b.property === 'gradient' && value(real, themes[0], b.token) === '[]')) {
          errors.push(`SB3 ${spec.component} ${b.part}.${b.property}: ${b.token} resolves the same in brand "${real}" and "${test}". It is hardcoded or not fed by the brand inputs; alias a generated primitive, or mark it { "brand": "fixed", "reason": ... }`);
        }
      }
    }
  }
  return { errors, warnings: [] };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2];
  const { errors } = checkBrands(dir);
  for (const e of errors) console.error('error ' + e);
  if (errors.length) process.exit(1);
  console.log('second-brand gate ok');
}
