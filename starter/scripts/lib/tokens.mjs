// Shared token loading for the build and the gates.
// Reads DTCG 2025.10 JSON: $type inherits from groups, $root names a group's own value,
// {a.b.c} is an alias. No dependencies, so it runs anywhere Node 20+ runs.

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { aliasTarget, aliasesIn } from './color.mjs';

export { aliasTarget, aliasesIn, hexOf, rgbOf, alphaOf, over, luminance, contrast, gradientColors } from './color.mjs';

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

// The tokens one platform gets. A token keeps one name everywhere; where the value has to differ
// (naming.md, `size.target.min`: 44pt on iOS, 48dp on Android) it says so in
// $extensions["org.design-systems-playbook"].platforms: { "android": "{size.48}" }.
export const PLATFORMS = ['web', 'ios', 'android'];
export function platformValues(token) {
  return token.$extensions?.[EXT]?.platforms ?? {};
}
export function flatFor(flat, platform) {
  return Object.fromEntries(Object.entries(flat).map(([name, tok]) => {
    const own = platformValues(tok)[platform];
    return [name, own === undefined ? tok : { ...tok, $value: own }];
  }));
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

// ---- gradients -------------------------------------------------------------
// A DTCG gradient is a list of { color, position } and says nothing about direction. The angle rides in
// $extensions["org.design-systems-playbook"].gradient.angle, in CSS degrees: 0 points up, 90 right,
// 180 down. An empty list means no gradient. Returns { angle, stops } or throws with the reason.
export function gradientOf(flat, name) {
  const stops = resolve(flat, name);
  const stop = (why) => { throw new Error(`${name}: ${why}`); };
  if (!Array.isArray(stops)) stop('a gradient is a list of { "color", "position" } stops, or [] for none');
  if (!stops.length) return { angle: 0, stops };
  let angle;
  for (let at = name; at && angle === undefined; at = aliasTarget(flat[at].$value)) angle = flat[at].$extensions?.[EXT]?.gradient?.angle;
  if (typeof angle !== 'number') stop(`a DTCG gradient has no direction; add $extensions["${EXT}"].gradient.angle in CSS degrees, such as 180 for top to bottom`);
  if (stops.length < 2) stop('a gradient needs at least two stops');
  for (const [i, s] of stops.entries()) {
    if (!s?.color || typeof s.position !== 'number' || s.position < 0 || s.position > 1) stop('every stop needs a color and a position from 0 to 1');
    if (i && s.position < stops[i - 1].position) stop('stops go in order of position');
  }
  return { angle, stops };
}

// ---- value helpers ---------------------------------------------------------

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
