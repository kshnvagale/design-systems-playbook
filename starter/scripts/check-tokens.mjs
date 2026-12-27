#!/usr/bin/env node
// Token gates (token-bindings.md N1-N3, plus the foundations contrast audit).
//
//   node scripts/check-tokens.mjs <system-dir> [--show-disabled]
//
// N1  name grammar: closed vocabularies, lowercase, one hyphen-joined word per segment, depth cap
// N2  every semantic token has a $description
// N3  every $deprecated token names a replacement that exists
// A1  every alias resolves, no cycles; semantic tokens alias, never hold raw values; a gradient has
//     an angle and ordered stops
// A2  every primitive has a job. For a colour ramp the question is asked of the hue, not the step
//     (color.md): a full ramp may stay whole once a semantic token uses any of its steps
// C1  contrast in every context: text 4.5:1 and icon/border-focus 3:1 against the surfaces they sit
//     on, and `on-<role>` text against that role's solid fills. A `.subtle` fill is pale and carries
//     other text, so its pairs are declared where they are used, in the bindings file (gate B3).
//     Disabled is exempt in WCAG 1.4.3, so it is counted, and listed with --show-disabled
//
// Vocabularies are naming.md's starting set. Extend them in <system-dir>/tokens/vocabulary.json
// ({ "property": [...], "role": [...] }) rather than editing this file.

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadTokens, contextsOf, contextLabel, resolve, gradientOf, aliasTarget, aliasesIn, contrast, over, readJson, platformValues, PLATFORMS } from './lib/tokens.mjs';

export const VOCAB = {
  property: ['background', 'text', 'icon', 'border', 'ring', 'overlay', 'shadow'],
  role: ['canvas', 'surface', 'accent', 'neutral', 'danger', 'warning', 'success', 'info', 'inverse', 'selected', 'disabled', 'default', 'muted', 'focus'],
  emphasis: ['subtle', 'strong'],
  state: ['hover', 'pressed', 'focus', 'selected', 'disabled', 'dragged'],
};
const RESERVED = ['new', 'v2', 'alt', 'legacy', 'temp'];
const SEGMENT = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$|^[0-9]+$/;

export function checkTokens(dir) {
  const errors = [];
  const warnings = [];
  const vocabFile = join(dir, 'tokens', 'vocabulary.json');
  const vocab = structuredClone(VOCAB);
  if (existsSync(vocabFile)) for (const [k, v] of Object.entries(readJson(vocabFile))) vocab[k] = [...(vocab[k] ?? []), ...v];

  const { combos, manifest } = contextsOf(dir);
  const defaults = Object.fromEntries(Object.entries(manifest.modifiers ?? {}).map(([m, s]) => [m, s.default]));
  const flat = loadTokens(dir, defaults);
  const names = Object.keys(flat);
  const lower = new Map();

  for (const name of names) {
    const tok = flat[name];
    const segs = name.split('.');
    // N1
    for (const s of segs) {
      if (!SEGMENT.test(s)) errors.push(`N1 ${name}: segment "${s}" must be lowercase words joined by hyphens (no camelCase, no underscores)`);
      if (RESERVED.includes(s)) errors.push(`N1 ${name}: "${s}" dates the name; version through releases and $deprecated instead`);
    }
    const key = name.toLowerCase();
    if (lower.has(key) && lower.get(key) !== name) errors.push(`N1 ${name}: collides with ${lower.get(key)} case-insensitively`);
    lower.set(key, name);
    if (tok.tier === 'semantic') {
      if (segs.length - 1 > 4) errors.push(`N1 ${name}: more than 4 segments after the category; a role is missing or a binding is posing as a token`);
      if (segs[0] === 'color') {
        const [, property, role, ...rest] = segs;
        if (!vocab.property.includes(property)) errors.push(`N1 ${name}: property "${property}" is not in the vocabulary (${vocab.property.join(', ')})`);
        const roleOk = role && (vocab.role.includes(role) || /^on-/.test(role) && vocab.role.includes(role.slice(3)) || /^static-/.test(role));
        if (!roleOk) errors.push(`N1 ${name}: role "${role}" is not in the vocabulary`);
        for (const r of rest) if (!vocab.emphasis.includes(r) && !vocab.state.includes(r)) errors.push(`N1 ${name}: "${r}" is neither an emphasis nor a state word`);
        if (rest.length === 2 && !(vocab.emphasis.includes(rest[0]) && vocab.state.includes(rest[1]))) errors.push(`N1 ${name}: order is role.emphasis.state`);
      }
      // N2
      if (!tok.$description || tok.$description.trim().length < 12) errors.push(`N2 ${name}: needs a $description that says when to use it`);
      // A1: semantic tokens point at something
      const refs = aliasesIn(tok.$value);
      for (const [p, value] of Object.entries(platformValues(tok))) {
        if (!PLATFORMS.includes(p)) errors.push(`A1 ${name}: platform "${p}" is not one of ${PLATFORMS.join(', ')}`);
        if (!aliasesIn(value).length) errors.push(`A1 ${name}: the ${p} value is raw; alias a primitive instead`);
        for (const r of aliasesIn(value)) if (!flat[r]) errors.push(`A1 ${name}: the ${p} value points at {${r}}, which does not exist`);
      }
      if (refs.length === 0 && !(['shadow', 'gradient'].includes(tok.$type) && Array.isArray(tok.$value) && tok.$value.length === 0) && tok.$type !== 'number') {
        errors.push(`A1 ${name}: semantic token holds a raw value; alias a primitive instead`);
      } else if (tok.$type === 'gradient' && Array.isArray(tok.$value) && tok.$value.some((s) => !aliasTarget(s.color))) {
        errors.push(`A1 ${name}: every stop's color aliases a token; one is raw`);
      }
    }
    // N3
    if (tok.$deprecated) {
      const repl = typeof tok.$deprecated === 'string' ? tok.$deprecated.match(/\{([^}]+)\}/)?.[1] : null;
      if (!repl) errors.push(`N3 ${name}: $deprecated must name its replacement as {token.name}`);
      else if (!flat[repl]) errors.push(`N3 ${name}: replacement {${repl}} does not exist`);
    }
  }

  // A1 resolution in every context, A2 orphan primitives
  const used = new Set();
  for (const sel of combos) {
    const f = loadTokens(dir, sel);
    for (const name of Object.keys(f)) {
      try {
        f[name].$type === 'gradient' ? gradientOf(f, name) : resolve(f, name);
      } catch (err) {
        errors.push(`A1 ${name} [${contextLabel(sel)}]: ${err.message}`);
      }
      if (f[name].tier === 'semantic') {
        const walk = (n, seen = new Set()) => {
          if (seen.has(n) || !f[n]) return;
          seen.add(n);
          for (const r of [...aliasesIn(f[n].$value), ...aliasesIn(platformValues(f[n]))]) {
            used.add(r);
            walk(r, seen);
          }
        };
        walk(name);
      }
    }
  }
  const rampOf = (name) => name.match(/^(color\..+)\.([1-9]|1[0-2])$/)?.[1];
  const usedRamps = new Set([...used].map(rampOf).filter(Boolean));
  for (const name of names) if (flat[name].tier === 'primitive' && !used.has(name) && !usedRamps.has(rampOf(name))) errors.push(`A2 ${name}: no semantic token uses this primitive; delete it or name the token that needs it`);

  // C1 contrast audit, every context
  for (const sel of combos) {
    const f = loadTokens(dir, sel);
    const color = (n) => {
      try {
        return f[n] && f[n].$type === 'color' ? resolve(f, n) : null;
      } catch {
        return null; // already reported under A1
      }
    };
    const sem = Object.keys(f).filter((n) => f[n].tier === 'semantic' && f[n].$type === 'color');
    const surfaces = sem.filter((n) => /^color\.background\.(canvas|surface)(\.|$)/.test(n));
    for (const fg of sem) {
      const [, property, role] = fg.split('.');
      if (!['text', 'icon'].includes(property) && fg !== 'color.border.focus') continue;
      const min = property === 'text' ? 4.5 : 3;
      let bgs;
      if (role.startsWith('on-')) {
        const fill = `color.background.${role.slice(3)}`;
        bgs = sem.filter((n) => (n === fill || n.startsWith(`${fill}.`)) && !/\.(disabled|subtle)(\.|$)/.test(n));
      } else bgs = surfaces;
      for (const bg of bgs) {
        if (!color(fg) || !color(bg)) continue;
        // See-through colours are measured on the canvas behind them.
        const behind = over(color(bg), color('color.background.canvas') ?? '#ffffff');
        const ratio = contrast(over(color(fg), behind), behind);
        const msg = `C1 [${contextLabel(sel)}] ${fg} on ${bg}: ${ratio.toFixed(2)}:1, needs ${min}:1`;
        if (ratio < min) (/disabled/.test(fg) ? warnings : errors).push(msg);
      }
    }
  }
  return { errors, warnings };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2];
  const { errors, warnings } = checkTokens(dir);
  if (process.argv.includes('--show-disabled')) for (const w of warnings) console.warn('info  ' + w);
  for (const e of errors) console.error('error ' + e);
  if (errors.length) process.exit(1);
  console.log(`token gates ok (${warnings.length} disabled pairs below the ratio, exempt in WCAG 1.4.3; --show-disabled lists them)`);
}
