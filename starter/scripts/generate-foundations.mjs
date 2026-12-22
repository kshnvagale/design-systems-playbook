#!/usr/bin/env node
// Brand primitives, derived from a few inputs (rebrand.md rule 4).
//
//   node scripts/generate-foundations.mjs <system-dir>           write tokens/brands/<name>.json
//   node scripts/generate-foundations.mjs <system-dir> --check   regenerate in memory, fail on any diff
//
// Reads every tokens/brands/<name>.params.json and writes tokens/brands/<name>.json beside it.
// It emits only the primitives the semantic layer points at (SKILL.md order of operations,
// step 5), so the orphan gate A2 stays green. The names it owns:
//
//   color.brand.{1-12}        light ramp from brand.seed, step 9 is the seed itself
//   color.brand-dark.{1-12}   dark ramp, a second authored set, never an inversion (tokens.md)
//   color.neutral.{1-12}      light neutral ramp, tinted by neutral.hue and neutral.chroma
//   color.neutral-dark.{1-12} dark neutral ramp
//   color.<ramp>.on-{N}       text colour for a fill of step N, picked by a WCAG contrast check
//   font.family.base          type.family
//   font.size.{1-8}           type.base * type.ratio^(step - 2), whole pixels; step 2 is body
//   radius.{1,2,3}, radius.full   radius / 2, radius, radius * 2, pill
//   shadow.{1,2,3}            depth.shadow: none, soft or strong
//   border.width.brand        depth.border: the control border, 0 for a flat brand
//
// Everything else (status hues, spacing, sizes, focus width) stays in primitives.json, because a
// rebrand does not move it. Ramp lightness steps follow Radix's step roles (color.md).

import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { hexToOklch, oklchToHex } from './lib/oklch.mjs';
import { readJson, aliasesIn, contrast, luminance } from './lib/tokens.mjs';

// Lightness per step. Steps 9 and 10 (null) are solved from the seed; see ramp().
const L_LIGHT = [0.993, 0.982, 0.958, 0.93, 0.9, 0.865, 0.815, 0.745, null, null, 0.47, 0.27];
const L_DARK = [0.18, 0.205, 0.245, 0.28, 0.315, 0.355, 0.415, 0.5, null, null, 0.82, 0.95];
const L_NEUTRAL_LIGHT = [0.99, 0.97, 0.945, 0.92, 0.895, 0.865, 0.82, 0.74, 0.64, 0.6, 0.47, 0.25];
const L_NEUTRAL_DARK = [0.18, 0.21, 0.25, 0.28, 0.31, 0.35, 0.4, 0.48, 0.58, 0.63, 0.8, 0.95];
// Share of the seed's chroma per step: tints near white and black, full at the solid steps.
const C_SHARE = [0.04, 0.08, 0.16, 0.26, 0.36, 0.46, 0.58, 0.76, 1, 1, 0.9, 0.5];

const SHADOWS = {
  none: [[], [], []],
  soft: [
    [{ y: 1, blur: 2, a: 0.08 }],
    [{ y: 2, blur: 6, a: 0.1 }],
    [{ y: 8, blur: 24, a: 0.12 }],
  ],
  strong: [
    [{ y: 1, blur: 3, a: 0.2 }],
    [{ y: 4, blur: 10, a: 0.24 }],
    [{ y: 12, blur: 32, a: 0.28 }],
  ],
};

const PARAMS_SCHEMA = {
  'brand.seed': (v) => /^#[0-9a-f]{6}$/i.test(v),
  'neutral.hue': (v) => typeof v === 'number' && v >= 0 && v < 360,
  'neutral.chroma': (v) => typeof v === 'number' && v >= 0 && v <= 0.04,
  'type.family': (v) => Array.isArray(v) && v.length > 0,
  'type.base': (v) => typeof v === 'number' && v >= 14 && v <= 20,
  'type.ratio': (v) => typeof v === 'number' && v >= 1.067 && v <= 1.333,
  radius: (v) => typeof v === 'number' && v >= 0 && v <= 24,
  'depth.border': (v) => [0, 1, 2].includes(v),
  'depth.shadow': (v) => v in SHADOWS,
};

const get = (o, path) => path.split('.').reduce((x, k) => x?.[k], o);
const dim = (n) => ({ value: n, unit: 'px' });
const hex = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => +(parseInt(h.slice(i, i + 2), 16) / 255).toFixed(4));
  return { colorSpace: 'srgb', components: [r, g, b], hex: h };
};

export function validateParams(params, where = 'params') {
  const errors = [];
  for (const [path, ok] of Object.entries(PARAMS_SCHEMA)) {
    const v = get(params, path);
    if (v === undefined) errors.push(`${where}: missing ${path}`);
    else if (!ok(v)) errors.push(`${where}: ${path} = ${JSON.stringify(v)} is out of range`);
  }
  return errors;
}

// Steps 9 and 10 are solid fills that carry text (Radix's step roles). Step 9 starts at the seed
// (clamped to a usable band in dark), then moves away from its text colour until the pair passes
// 4.5:1, so a pale or mid-tone seed can never ship an unreadable button (rebrand.md rule 4).
// Step 10 (hover) and the pressed step (11 in light, 8 in dark) move further the same way.
function ramp(seed, lightness, dark, neutral) {
  const s = hexToOklch(seed);
  const at = (L, i) => oklchToHex({ l: Math.min(0.99, Math.max(0.05, L)), c: s.c * C_SHARE[i], h: s.h });
  let l9 = dark ? Math.min(0.6, Math.max(0.45, s.l)) : s.l;
  const text = onColor(at(l9, 8), neutral);
  const away = luminance(text) > 0.5 ? -1 : 1; // light text: darken the fill; dark text: lighten it
  for (let n = 0; n < 200 && contrast(text, at(l9, 8)) < 4.6; n++) l9 += away * 0.005;
  const l10 = l9 + away * 0.05;
  const steps = lightness.map((l, i) => at(l, i));
  steps[8] = at(l9, 8);
  steps[9] = at(l10, 9);
  if (dark) steps[7] = at(away < 0 ? Math.min(lightness[7], l10 + away * 0.04) : Math.max(lightness[7], l10 + away * 0.04), 7);
  else steps[10] = at(away < 0 ? Math.min(lightness[10], l10 + away * 0.05) : Math.max(lightness[10], l10 + away * 0.05), 10);
  return steps;
}

function neutralRamp(hue, chroma, lightness) {
  return lightness.map((l) => oklchToHex({ l, c: chroma, h: hue }));
}

// Pick the text colour for a fill: the ramp's lightest or darkest neutral, whichever contrasts more.
function onColor(fill, neutral) {
  const [lightest, darkest] = luminance(neutral[0]) > luminance(neutral[11]) ? [neutral[0], neutral[11]] : [neutral[11], neutral[0]];
  return contrast(lightest, fill) >= contrast(darkest, fill) ? lightest : darkest;
}

const OWNED = [
  /^color\.(brand|brand-dark|neutral|neutral-dark)\.([1-9]|1[0-2]|on-([1-9]|1[0-2]))$/,
  /^font\.family\.base$/,
  /^font\.size\.[1-8]$/,
  /^radius\.([123]|full)$/,
  /^shadow\.[123]$/,
  /^border\.width\.brand$/,
];

// Every alias in the system's token files (brand outputs excluded) that the generator owns.
export function referencedNames(dir) {
  const tokensDir = join(dir, 'tokens');
  const names = new Set();
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    if ('$value' in node) for (const a of aliasesIn(node.$value)) names.add(a);
    for (const [k, v] of Object.entries(node)) if (k !== '$value') walk(v);
  };
  for (const f of readdirSync(tokensDir)) if (f.endsWith('.json') && !f.endsWith('.resolver.json')) walk(readJson(join(tokensDir, f)));
  return [...names].filter((n) => OWNED.some((re) => re.test(n))).sort();
}

export function generateBrand(params, names, source = 'params') {
  const errors = validateParams(params, source);
  if (errors.length) throw new Error(errors.join('\n'));
  const neutral = neutralRamp(params.neutral.hue, params.neutral.chroma, L_NEUTRAL_LIGHT);
  const neutralDark = neutralRamp(params.neutral.hue, params.neutral.chroma, L_NEUTRAL_DARK);
  const ramps = {
    brand: ramp(params.brand.seed, L_LIGHT, false, neutral),
    'brand-dark': ramp(params.brand.seed, L_DARK, true, neutralDark),
    neutral,
    'neutral-dark': neutralDark,
  };
  const neutralFor = { brand: neutral, neutral, 'brand-dark': neutralDark, 'neutral-dark': neutralDark };
  const out = {
    $description: `Generated by generate-foundations.mjs from ${source}. Do not edit; change the params and regenerate.`,
  };
  const put = (path, type, value) => {
    const segs = path.split('.');
    let node = out;
    for (const s of segs.slice(0, -1)) node = node[s] ??= {};
    node[segs.at(-1)] = { $type: type, $value: value };
  };
  for (const name of names) {
    const segs = name.split('.');
    if (segs[0] === 'color') {
      const [, rampName, step] = segs;
      const steps = ramps[rampName];
      const value = step.startsWith('on-') ? onColor(steps[+step.slice(3) - 1], neutralFor[rampName]) : steps[+step - 1];
      put(name, 'color', hex(value));
    } else if (name === 'font.family.base') put(name, 'fontFamily', params.type.family);
    else if (segs[0] === 'font') put(name, 'dimension', dim(Math.round(params.type.base * params.type.ratio ** (+segs[2] - 2))));
    else if (segs[0] === 'radius') put(name, 'dimension', dim({ 1: Math.round(params.radius / 2), 2: params.radius, 3: params.radius * 2, full: 9999 }[segs[1]]));
    else if (segs[0] === 'shadow') {
      const layers = SHADOWS[params.depth.shadow][+segs[1] - 1];
      put(name, 'shadow', layers.map((s) => ({
        color: { colorSpace: 'srgb', components: [0, 0, 0], alpha: s.a, hex: '#000000' + Math.round(s.a * 255).toString(16).padStart(2, '0') },
        offsetX: dim(0), offsetY: dim(s.y), blur: dim(s.blur), spread: dim(0),
      })));
    } else if (name === 'border.width.brand') put(name, 'dimension', dim(params.depth.border));
  }
  return out;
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
