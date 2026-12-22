#!/usr/bin/env node
// Binding gates (token-bindings.md B1, B2, B3, B5) over every specs/*.bindings.json.
//
//   node scripts/check-bindings.mjs <system-dir> [--show-disabled]
//
// B1  every token exists, is semantic (never a primitive), and its $type fits the property
// B2  coverage: a part x property that is bound in the default state resolves in every state,
//     for every option combination; interactive components bind pressed, disabled and focus
// B3  contrast through the mapping, per option combination x state x context. Disabled is exempt
//     in WCAG 1.4.3, so it is counted in the summary and listed with --show-disabled
// B5  full visual set: a container part binds background, border-color, border-width, radius,
//     elevation and padding; a text part binds color and typography; a scrim binds background
// B4 (no token used outside its binding) needs a source scan; wire it into your lint.

import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadTokens, contextsOf, contextLabel, resolve, readJson, contrast } from './lib/tokens.mjs';

const PROPERTY_TYPES = {
  background: 'color', color: 'color', 'border-color': 'color',
  'border-width': 'dimension', radius: 'dimension', 'padding-inline': 'dimension', 'padding-block': 'dimension',
  gap: 'dimension', 'min-height': 'dimension', 'min-width': 'dimension', 'max-width': 'dimension', 'min-hit-area': 'dimension', 'icon-size': 'dimension',
  typography: 'typography', elevation: 'shadow', opacity: 'number', motion: ['transition', 'duration'],
};
const CONTAINER_SET = ['background', 'border-color', 'border-width', 'radius', 'elevation', ['padding-inline', 'padding-block']];
const TEXT_SET = ['color', 'typography'];
const INTERACTIVE_REQUIRED = ['pressed', 'disabled', 'focus'];

function combos(options) {
  let out = [{}];
  for (const [opt, spec] of Object.entries(options ?? {})) out = out.flatMap((c) => spec.values.map((v) => ({ ...c, [opt]: v })));
  return out;
}

// Most specific binding wins: a matching state beats no state, more matching `when` keys beat fewer.
export function lookup(bindings, part, property, combo, state) {
  let best = null;
  let bestScore = -1;
  for (const b of bindings) {
    if (b.part !== part || b.property !== property) continue;
    if (b.state && b.state !== state) continue;
    const when = b.when ?? {};
    if (!Object.entries(when).every(([k, v]) => combo[k] === v)) continue;
    const score = (b.state ? 100 : 0) + Object.keys(when).length;
    if (score > bestScore) [best, bestScore] = [b, score];
  }
  return best;
}

export function checkBindings(dir) {
  const errors = [];
  const warnings = [];
  const { combos: ctxCombos, manifest } = contextsOf(dir);
  const defaults = Object.fromEntries(Object.entries(manifest.modifiers ?? {}).map(([m, s]) => [m, s.default]));
  const flat = loadTokens(dir, defaults);
  const specsDir = join(dir, 'specs');
  const files = readdirSync(specsDir).filter((f) => f.endsWith('.bindings.json'));

  for (const file of files) {
    const spec = readJson(join(specsDir, file));
    const id = spec.component ?? file;
    const states = (spec.states ?? [{ name: 'default' }]).map((s) => s.name);
    const interactive = states.some((s) => s !== 'default');
    const bindings = spec.bindings ?? [];

    // B1
    for (const b of bindings) {
      const where = `${id} ${b.part}.${b.property}${b.state ? `[${b.state}]` : ''}`;
      if (!spec.anatomy?.includes(b.part)) errors.push(`B1 ${where}: part "${b.part}" is not in anatomy`);
      if (!(b.property in PROPERTY_TYPES)) errors.push(`B1 ${where}: property "${b.property}" is not in the closed vocabulary`);
      if (b.state && !states.includes(b.state)) errors.push(`B1 ${where}: state "${b.state}" is not declared`);
      for (const [k, v] of Object.entries(b.when ?? {})) {
        if (!spec.options?.[k]?.values.includes(v)) errors.push(`B1 ${where}: when ${k}=${v} is not a declared option value`);
      }
      const tok = flat[b.token];
      if (!tok) {
        errors.push(`B1 ${where}: token ${b.token} does not exist`);
        continue;
      }
      if (tok.tier === 'primitive') errors.push(`B1 ${where}: ${b.token} is a primitive; bind a semantic token`);
      const want = [PROPERTY_TYPES[b.property]].flat();
      if (want[0] && !want.includes(tok.$type)) errors.push(`B1 ${where}: ${b.token} is $type ${tok.$type}, property needs ${want.join(' or ')}`);
    }

    // B2
    if (interactive) for (const s of INTERACTIVE_REQUIRED) {
      if (!states.includes(s)) errors.push(`B2 ${id}: interactive component must declare a ${s} state`);
      else if (!bindings.some((b) => b.state === s)) errors.push(`B2 ${id}: nothing is bound for the ${s} state, so it has no visible feedback`);
    }
    const pairs = [...new Set(bindings.map((b) => `${b.part}|${b.property}`))];
    for (const pair of pairs) {
      const [part, property] = pair.split('|');
      const own = bindings.filter((b) => b.part === part && b.property === property);
      const everyState = own.some((b) => !b.state || b.state === 'default');
      const needStates = everyState ? states : [...new Set(own.map((b) => b.state))];
      for (const combo of combos(spec.options)) for (const state of needStates) {
        if (!lookup(bindings, part, property, combo, state)) {
          errors.push(`B2 ${id} ${part}.${property}: nothing resolves for ${JSON.stringify(combo)} in state ${state}`);
        }
      }
    }

    // B5
    const parts = spec.anatomy ?? [];
    for (const part of parts) {
      const props = new Set(bindings.filter((b) => b.part === part).map((b) => b.property));
      // A scrim or backdrop is a wash of colour, not a surface: it binds background only.
      const isOverlay = /^(scrim|backdrop)$/.test(part);
      if (isOverlay && !props.has('background')) errors.push(`B5 ${id} ${part}: an overlay part binds no background`);
      const isContainer = !isOverlay && (part === 'container' || props.has('background'));
      const isText = props.has('typography') || part === 'label';
      if (isContainer) for (const need of CONTAINER_SET) {
        const any = [need].flat();
        if (!any.some((p) => props.has(p))) errors.push(`B5 ${id} ${part}: binds no ${any.join(' or ')}; bind it even if the value is 0 or none today`);
      }
      if (isText) for (const need of TEXT_SET) if (!props.has(need)) errors.push(`B5 ${id} ${part}: text part binds no ${need}`);
    }

    // B3
    for (const sel of ctxCombos) {
      const f = loadTokens(dir, sel);
      const colorOf = (part, property, combo, state) => {
        const b = lookup(bindings, part, property, combo, state);
        return b && f[b.token] ? resolve(f, b.token) : null;
      };
      for (const rule of spec.contrast ?? []) {
        const [fgPart, fgProp] = rule.foreground.split('.');
        for (const combo of combos(spec.options)) for (const state of states) {
          const fg = colorOf(fgPart, fgProp, combo, state);
          if (!fg) continue;
          const bgs = rule.background === '$parent'
            ? Object.keys(f).filter((n) => /^color\.background\.(canvas|surface)$/.test(n)).map((n) => [n, resolve(f, n)])
            : [[rule.background, colorOf(...rule.background.split('.'), combo, state)]];
          for (const [bgName, bg] of bgs) {
            if (!bg) continue;
            const ratio = contrast(fg, bg);
            if (ratio < rule.min) {
              const msg = `B3 [${contextLabel(sel)}] ${id} ${rule.foreground} on ${bgName} ${JSON.stringify(combo)} ${state}: ${ratio.toFixed(2)}:1, needs ${rule.min}:1`;
              (state === 'disabled' ? warnings : errors).push(msg);
            }
          }
        }
      }
    }
  }
  return { errors, warnings, count: files.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { errors, warnings, count } = checkBindings(process.argv[2]);
  if (process.argv.includes('--show-disabled')) for (const w of warnings) console.warn('info  ' + w);
  for (const e of errors) console.error('error ' + e);
  if (errors.length) process.exit(1);
  console.log(`binding gates ok (${count} components, ${warnings.length} disabled pairs below the ratio, exempt in WCAG 1.4.3; --show-disabled lists them)`);
}
