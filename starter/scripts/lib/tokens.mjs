// Shared token loading for the build and the gates.
// Reads DTCG 2025.10 JSON: $type inherits from groups, $root names a group's own value,
// {a.b.c} is an alias. No dependencies, so it runs anywhere Node 20+ runs.

import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ALIAS = /^\{([^}]+)\}$/;

export function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    throw new Error(`Cannot read ${path}: ${err.message}`);
  }
}

// Flatten one DTCG document into { name: { $type, $value, $description, $deprecated, $extensions, file } }.
export function flatten(doc, file, out = {}, prefix = [], inheritedType) {
  const type = doc.$type ?? inheritedType;
  for (const [key, node] of Object.entries(doc)) {
    if (key.startsWith('$') && key !== '$root') continue;
    if (node === null || typeof node !== 'object' || Array.isArray(node)) continue;
    const path = key === '$root' ? prefix : [...prefix, key];
    if ('$value' in node) {
      const name = path.join('.');
      const prev = out[name] ?? {};
      out[name] = {
        ...prev,
        $type: node.$type ?? type ?? prev.$type,
        $value: node.$value,
        $description: node.$description ?? prev.$description,
        $deprecated: node.$deprecated ?? prev.$deprecated,
        $extensions: node.$extensions ?? prev.$extensions,
        file: prev.file ?? file,
        overriddenBy: prev.file ? file : undefined,
      };
    }
    if (key !== '$root') flatten(node, file, out, path, node.$type ?? type);
  }
  return out;
}

// Load base files plus the override files of one context per modifier.
// selection: { theme: 'dark' }; missing modifiers use their default.
export function loadTokens(dir, selection = {}) {
  const tokensDir = join(dir, 'tokens');
  const manifest = readJson(join(tokensDir, 'contexts.json'));
  const files = [...manifest.base];
  const tiers = {};
  for (const [mod, spec] of Object.entries(manifest.modifiers ?? {})) {
    const ctx = selection[mod] ?? spec.default;
    if (!(ctx in spec.contexts)) throw new Error(`Unknown context ${mod}=${ctx}`);
    files.push(...spec.contexts[ctx]);
  }
  let flat = {};
  for (const f of files) {
    const path = join(tokensDir, f);
    if (!existsSync(path)) throw new Error(`contexts.json lists ${f}, which does not exist`);
    const before = new Set(Object.keys(flat));
    flat = flatten(readJson(path), f, flat);
    if (f === 'primitives.json') for (const k of Object.keys(flat)) if (!before.has(k)) tiers[k] = 'primitive';
  }
  for (const name of Object.keys(flat)) flat[name].tier = tiers[name] ?? 'semantic';
  return flat;
}

export function contextsOf(dir) {
  const manifest = readJson(join(dir, 'tokens', 'contexts.json'));
  // Cartesian product of every modifier's contexts.
  let combos = [{}];
  for (const [mod, spec] of Object.entries(manifest.modifiers ?? {})) {
    combos = combos.flatMap((c) => Object.keys(spec.contexts).map((ctx) => ({ ...c, [mod]: ctx })));
  }
  return { manifest, combos };
}

export function contextLabel(sel) {
  return Object.values(sel).join('-') || 'default';
}

// Resolve aliases, including aliases nested inside composite values.
export function resolve(flat, name, seen = []) {
  const tok = flat[name];
  if (!tok) throw new Error(`Unresolved alias {${name}}${seen.length ? ` (from ${seen.join(' -> ')})` : ''}`);
  if (seen.includes(name)) throw new Error(`Alias cycle: ${[...seen, name].join(' -> ')}`);
  return resolveValue(flat, tok.$value, [...seen, name]);
}

export function resolveValue(flat, value, seen = []) {
  if (typeof value === 'string') {
    const m = value.match(ALIAS);
    return m ? resolve(flat, m[1], seen) : value;
  }
  if (Array.isArray(value)) return value.map((v) => resolveValue(flat, v, seen));
  if (value && typeof value === 'object' && !('colorSpace' in value) && !('unit' in value)) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolveValue(flat, v, seen)]));
  }
  return value;
}

export function aliasTarget(value) {
  const m = typeof value === 'string' && value.match(ALIAS);
  return m ? m[1] : null;
}

export function aliasesIn(value, acc = []) {
  const t = aliasTarget(value);
  if (t) acc.push(t);
  else if (value && typeof value === 'object') for (const v of Object.values(value)) aliasesIn(v, acc);
  return acc;
}

// ---- value helpers ---------------------------------------------------------

export function hexOf(color) {
  if (typeof color === 'string') return normalizeHex(color);
  if (color?.hex) return normalizeHex(color.hex);
  if (color?.colorSpace === 'srgb' && Array.isArray(color.components)) {
    const [r, g, b] = color.components.map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255));
    return '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('');
  }
  throw new Error(`Unsupported color value ${JSON.stringify(color)} (use sRGB components or hex)`);
}

function normalizeHex(h) {
  let s = h.trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(s)) s = '#' + [...s.slice(1)].map((c) => c + c).join('');
  if (!/^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(s)) throw new Error(`Bad hex color ${h}`);
  return s;
}

export function rgbOf(color) {
  const h = hexOf(color);
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
}

// WCAG 2.x relative luminance and contrast ratio.
export function luminance(color) {
  const [r, g, b] = rgbOf(color).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

export function px(dim) {
  if (typeof dim === 'number') return dim;
  if (typeof dim === 'string') {
    const m = dim.match(/^(-?[\d.]+)(px|rem)?$/);
    if (!m) throw new Error(`Bad dimension ${dim}`);
    return m[2] === 'rem' ? Number(m[1]) * 16 : Number(m[1]);
  }
  if (dim && typeof dim === 'object' && 'value' in dim) return dim.unit === 'rem' ? dim.value * 16 : dim.value;
  throw new Error(`Bad dimension ${JSON.stringify(dim)}`);
}
