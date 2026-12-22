// The foundations generator: a few inputs in, every brand primitive out. No Node imports, so the
// build (generate-foundations.mjs) and the playground page run this same file. Bundle it for the
// page, for example: npx esbuild scripts/lib/foundations.mjs --bundle --format=esm
//
// The names it owns:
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
// Only when a token points at them and the system does not define them itself:
//
//   color.<hue>.{1-12}, color.<hue>-dark.{1-12}   a ramp per seed in `hues`, e.g. { "red": "#..." }
//   font.family.display       type.display, else type.family
//   font.weight.heading       type.headingWeight
//   density.control-height, density.control-inset   density.controlHeight, density.controlInset
//   shadow-dark.{1,2,3}       the same shadows, opacity times depth.darkShadow (tokens.md: one
//                             value per mode, because a light-theme shadow disappears on dark)
//   motion.duration.{1-12}    50ms steps (Material 3's short1 to long4) times motion.speed,
//                             kept inside 50 to 600ms
//   motion.easing.standard    motion.easing, four cubic-bezier numbers
//
// `radius` is one number, or { "control": 9999, "container": 16 } to set them apart.
// Everything else (spacing, sizes, focus width) stays in primitives.json, because a rebrand does
// not move it. Ramp lightness steps follow Radix's step roles (color.md).

import { hexToOklch, oklchToHex } from './oklch.mjs';
import { aliasesIn, contrast, luminance } from './color.mjs';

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

// Material 3's standard easing (https://m3.material.io/styles/motion/easing-and-duration/tokens-specs).
const STANDARD_EASING = [0.2, 0, 0, 1];

const corner = (v) => typeof v === 'number' && v >= 0 && v <= 24;
const PARAMS_SCHEMA = {
  'brand.seed': (v) => /^#[0-9a-f]{6}$/i.test(v),
  'neutral.hue': (v) => typeof v === 'number' && v >= 0 && v < 360,
  'neutral.chroma': (v) => typeof v === 'number' && v >= 0 && v <= 0.04,
  'type.family': (v) => Array.isArray(v) && v.length > 0,
  'type.base': (v) => typeof v === 'number' && v >= 14 && v <= 20,
  'type.ratio': (v) => typeof v === 'number' && v >= 1.067 && v <= 1.333,
  radius: (v) => corner(v) || (v && typeof v === 'object' && (corner(v.control) || v.control === 9999) && corner(v.container)),
  'depth.border': (v) => [0, 1, 2].includes(v),
  'depth.shadow': (v) => v in SHADOWS,
};

// Controls a system adds when it wants them. Left out, the output is what it was without them.
const isFamily = (v) => Array.isArray(v) && v.length > 0;
const between = (lo, hi) => (v) => typeof v === 'number' && v >= lo && v <= hi;
const OPTIONAL_SCHEMA = {
  'neutral.contrast': between(0.5, 1.25),
  'type.display': isFamily,
  'type.headingWeight': (v) => Number.isInteger(v) && v >= 100 && v <= 900,
  'density.controlHeight': between(24, 72),
  'density.controlInset': between(0, 40),
  'depth.darkShadow': between(1, 5),
  'motion.speed': between(0.5, 2),
  'motion.easing': (v) => Array.isArray(v) && v.length === 4 && v.every((n) => typeof n === 'number') && [v[0], v[2]].every((n) => n >= 0 && n <= 1),
  hues: (v) => v && typeof v === 'object' && Object.entries(v).every(([name, seed]) => /^[a-z]+$/.test(name) && !['brand', 'neutral'].includes(name) && /^#[0-9a-f]{6}$/i.test(seed)),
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
  for (const [path, ok] of Object.entries(OPTIONAL_SCHEMA)) {
    const v = get(params, path);
    if (v !== undefined && !ok(v)) errors.push(`${where}: ${path} = ${JSON.stringify(v)} is out of range`);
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

// `spread` scales how far the background steps (2 to 5) sit from step 1: the "surface contrast"
// control. The range keeps every step in order.
function neutralRamp(hue, chroma, lightness, spread = 1) {
  return lightness.map((l, i) => oklchToHex({ l: i >= 1 && i <= 4 ? lightness[0] + (l - lightness[0]) * spread : l, c: chroma, h: hue }));
}

// Pick the text colour for a fill: the ramp's lightest or darkest neutral, whichever contrasts more.
function onColor(fill, neutral) {
  const [lightest, darkest] = luminance(neutral[0]) > luminance(neutral[11]) ? [neutral[0], neutral[11]] : [neutral[11], neutral[0]];
  return contrast(lightest, fill) >= contrast(darkest, fill) ? lightest : darkest;
}

// The names the generator writes. `optional` ones belong to the system instead when its own token
// files define them, so adding a control never replaces a value somebody chose by hand.
const RAMP = String.raw`\.([1-9]|1[0-2]|on-([1-9]|1[0-2]))$`;
const OWNED = [
  new RegExp(`^color\\.(brand|brand-dark|neutral|neutral-dark)${RAMP}`),
  /^font\.family\.base$/,
  /^font\.size\.[1-8]$/,
  /^radius\.([123]|full)$/,
  /^shadow\.[123]$/,
  /^border\.width\.brand$/,
];
const OPTIONAL = [
  new RegExp(`^color\\.[a-z]+(-dark)?${RAMP}`),
  /^font\.family\.display$/,
  /^font\.weight\.heading$/,
  /^density\.control-(height|inset)$/,
  /^shadow-dark\.[123]$/,
  /^motion\.duration\.([1-9]|1[0-2])$/,
  /^motion\.easing\.standard$/,
];

// Every alias in the system's own token documents that the generator owns. Brand files are its own
// output, so leave them out of `docs`.
export function ownedAliases(docs) {
  const names = new Set();
  const own = new Set();
  const walk = (node, path) => {
    if (!node || typeof node !== 'object') return;
    if ('$value' in node) {
      for (const a of aliasesIn([node.$value, node.$extensions])) names.add(a);
      own.add(path.filter((p) => p !== '$root').join('.'));
    }
    for (const [k, v] of Object.entries(node)) if (!k.startsWith('$') || k === '$root') walk(v, [...path, k]);
  };
  for (const doc of docs) walk(doc, []);
  return [...names].filter((n) => OWNED.some((re) => re.test(n)) || (OPTIONAL.some((re) => re.test(n)) && !own.has(n))).sort();
}

export function generateBrand(params, names, source = 'params') {
  const errors = validateParams(params, source);
  if (errors.length) throw new Error(errors.join('\n'));
  const neutral = neutralRamp(params.neutral.hue, params.neutral.chroma, L_NEUTRAL_LIGHT, params.neutral.contrast);
  const neutralDark = neutralRamp(params.neutral.hue, params.neutral.chroma, L_NEUTRAL_DARK, params.neutral.contrast);
  const ramps = {
    brand: ramp(params.brand.seed, L_LIGHT, false, neutral),
    'brand-dark': ramp(params.brand.seed, L_DARK, true, neutralDark),
    neutral,
    'neutral-dark': neutralDark,
  };
  for (const [hue, seed] of Object.entries(params.hues ?? {})) {
    ramps[hue] = ramp(seed, L_LIGHT, false, neutral);
    ramps[`${hue}-dark`] = ramp(seed, L_DARK, true, neutralDark);
  }
  const neutralFor = (name) => (name.endsWith('-dark') ? neutralDark : neutral);
  const corners = typeof params.radius === 'number' ? { control: params.radius, container: params.radius * 2 } : params.radius;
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
      if (!steps) throw new Error(`${source}: a token points at ${name}, but hues has no "${rampName.replace(/-dark$/, '')}" seed`);
      const value = step.startsWith('on-') ? onColor(steps[+step.slice(3) - 1], neutralFor(rampName)) : steps[+step - 1];
      put(name, 'color', hex(value));
    } else if (name === 'font.family.base') put(name, 'fontFamily', params.type.family);
    else if (name === 'font.family.display') put(name, 'fontFamily', params.type.display ?? params.type.family);
    else if (name === 'font.weight.heading') {
      if (params.type.headingWeight === undefined) throw new Error(`${source}: a token points at ${name}, so set type.headingWeight`);
      put(name, 'fontWeight', params.type.headingWeight);
    } else if (segs[0] === 'density') {
      const key = { 'control-height': 'controlHeight', 'control-inset': 'controlInset' }[segs[1]];
      if (params.density?.[key] === undefined) throw new Error(`${source}: a token points at ${name}, so set density.${key}`);
      put(name, 'dimension', dim(params.density[key]));
    } else if (segs[0] === 'motion' && segs[1] === 'duration') {
      const ms = Math.min(600, Math.max(50, Math.round(+segs[2] * 50 * (params.motion?.speed ?? 1))));
      put(name, 'duration', { value: ms, unit: 'ms' });
    } else if (segs[0] === 'motion') put(name, 'cubicBezier', params.motion?.easing ?? STANDARD_EASING);
    else if (segs[0] === 'font') put(name, 'dimension', dim(Math.round(params.type.base * params.type.ratio ** (+segs[2] - 2))));
    else if (segs[0] === 'radius') put(name, 'dimension', dim({ 1: corners.control === 9999 ? 9999 : Math.round(corners.control / 2), 2: corners.control, 3: corners.container, full: 9999 }[segs[1]]));
    else if (segs[0] === 'shadow' || segs[0] === 'shadow-dark') {
      const strength = segs[0] === 'shadow-dark' ? params.depth.darkShadow ?? 1 : 1;
      const layers = SHADOWS[params.depth.shadow][+segs[1] - 1].map((s) => ({ ...s, a: Math.min(1, +(s.a * strength).toFixed(3)) }));
      put(name, 'shadow', layers.map((s) => ({
        color: { colorSpace: 'srgb', components: [0, 0, 0], alpha: s.a, hex: '#000000' + Math.round(s.a * 255).toString(16).padStart(2, '0') },
        offsetX: dim(0), offsetY: dim(s.y), blur: dim(s.blur), spread: dim(0),
      })));
    } else if (name === 'border.width.brand') put(name, 'dimension', dim(params.depth.border));
  }
  return out;
}
