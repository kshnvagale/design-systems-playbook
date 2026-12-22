// Shared token loading for the build and the gates.
// Reads DTCG 2025.10 JSON: $type inherits from groups, $root names a group's own value,
// {a.b.c} is an alias. No dependencies, so it runs anywhere Node 20+ runs.

import { readFileSync, existsSync, readdirSync } from 'node:fs';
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

// ---- DTCG Resolver Module 2025.10 ----------------------------------------------
// The token source is tokens/*.resolver.json: sets and modifiers applied in resolutionOrder.
// Supported: $ref to a relative JSON file, $ref to #/sets/<name>, inline token objects,
// inline sets and modifiers in resolutionOrder. Remote URLs are not fetched.
//
// The playbook's own facts ride in $extensions["org.design-systems-playbook"] on a set or a
// modifier, which the spec allows and other tools ignore:
//   { "tier": "primitive" }   tokens this item introduces are primitives (never in outputs)
//   { "testOnly": ["second"] } contexts the gates check but the build never ships

export const EXT = 'org.design-systems-playbook';
export const RESOLVER_VERSION = '2025.10';

export function findResolver(dir) {
  const tokensDir = join(dir, 'tokens');
  const found = existsSync(tokensDir) ? readdirSync(tokensDir).filter((f) => f.endsWith('.resolver.json')) : [];
  if (found.length !== 1) throw new Error(`Expected exactly one tokens/*.resolver.json in ${dir}, found ${found.length}`);
  return join(tokensDir, found[0]);
}

const pointer = (doc, ref) => ref.slice(2).split('/').map((s) => s.replaceAll('~1', '/').replaceAll('~0', '~')).reduce((o, k) => o?.[k], doc);

// Parse and validate the resolver into { doc, order: [{ name, kind, item }], modifiers }.
export function readResolver(dir) {
  const path = findResolver(dir);
  const doc = readJson(path);
  const where = path.slice(dir.length + 1);
  if (doc.version !== RESOLVER_VERSION) throw new Error(`${where}: version must be "${RESOLVER_VERSION}"`);
  if (!Array.isArray(doc.resolutionOrder) || !doc.resolutionOrder.length) throw new Error(`${where}: resolutionOrder must be a non-empty array`);
  const order = doc.resolutionOrder.map((entry, i) => {
    if (entry.$ref) {
      const m = entry.$ref.match(/^#\/(sets|modifiers)\/(.+)$/);
      if (!m) throw new Error(`${where}: resolutionOrder[${i}] $ref must point to #/sets/... or #/modifiers/...`);
      const item = pointer(doc, entry.$ref);
      if (!item) throw new Error(`${where}: resolutionOrder[${i}] ${entry.$ref} does not exist`);
      return { name: m[2], kind: m[1] === 'sets' ? 'set' : 'modifier', item };
    }
    if (!entry.name || !['set', 'modifier'].includes(entry.type)) throw new Error(`${where}: inline resolutionOrder[${i}] needs name and type`);
    return { name: entry.name, kind: entry.type, item: entry };
  });
  const names = order.map((o) => o.name);
  const dup = names.find((n, i) => names.indexOf(n) !== i);
  if (dup) throw new Error(`${where}: "${dup}" appears twice in resolutionOrder`);
  const modifiers = {};
  for (const { name, kind, item } of order) {
    if (kind !== 'modifier') continue;
    const contexts = Object.keys(item.contexts ?? {});
    if (contexts.length < 2) throw new Error(`${where}: modifier ${name} needs at least two contexts`);
    if (item.default !== undefined && !contexts.includes(item.default)) throw new Error(`${where}: modifier ${name} default "${item.default}" is not one of its contexts`);
    modifiers[name] = { default: item.default, contexts: item.contexts, testOnly: item.$extensions?.[EXT]?.testOnly ?? [] };
  }
  return { doc, path, order, modifiers };
}

// Flatten the sources of one set or modifier context, in array order.
function applySources(dir, doc, sources, flat, label, seen = []) {
  for (const src of sources) {
    if (src.$ref?.startsWith('#/')) {
      if (!/^#\/sets\//.test(src.$ref)) throw new Error(`${label}: a source may reference only #/sets/..., not ${src.$ref}`);
      if (seen.includes(src.$ref)) throw new Error(`${label}: circular $ref ${[...seen, src.$ref].join(' -> ')}`);
      const set = pointer(doc, src.$ref);
      if (!set) throw new Error(`${label}: ${src.$ref} does not exist`);
      flat = applySources(dir, doc, set.sources ?? [], flat, label, [...seen, src.$ref]);
    } else if (src.$ref) {
      const file = join(dir, 'tokens', src.$ref);
      if (!existsSync(file)) throw new Error(`${label}: ${src.$ref} does not exist`);
      flat = flatten(readJson(file), src.$ref, flat);
    } else {
      flat = flatten(src, `${label} (inline)`, flat);
    }
  }
  return flat;
}

// Load every token for one input, e.g. { theme: 'dark' }; a modifier left out uses its default.
export function loadTokens(dir, input = {}) {
  const { doc, order, modifiers } = readResolver(dir);
  for (const k of Object.keys(input)) if (!(k in modifiers)) throw new Error(`Unknown modifier ${k}`);
  let flat = {};
  const tiers = {};
  for (const { name, kind, item } of order) {
    let sources = item.sources ?? [];
    if (kind === 'modifier') {
      const ctx = input[name] ?? item.default;
      if (ctx === undefined) throw new Error(`Modifier ${name} has no default; pass a context`);
      if (!(ctx in item.contexts)) throw new Error(`Unknown context ${name}=${ctx}`);
      sources = item.contexts[ctx];
    }
    const before = new Set(Object.keys(flat));
    flat = applySources(dir, doc, sources, flat, name);
    if (item.$extensions?.[EXT]?.tier === 'primitive') for (const k of Object.keys(flat)) if (!before.has(k)) tiers[k] = 'primitive';
  }
  for (const name of Object.keys(flat)) flat[name].tier = tiers[name] ?? 'semantic';
  return flat;
}

// Every combination of modifier contexts. { shipped: true } leaves out testOnly contexts.
export function contextsOf(dir, { shipped = false } = {}) {
  const { modifiers } = readResolver(dir);
  let combos = [{}];
  for (const [mod, spec] of Object.entries(modifiers)) {
    const ctxs = Object.keys(spec.contexts).filter((c) => !(shipped && spec.testOnly.includes(c)));
    combos = combos.flatMap((c) => ctxs.map((ctx) => ({ ...c, [mod]: ctx })));
  }
  return { manifest: { modifiers }, combos };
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
