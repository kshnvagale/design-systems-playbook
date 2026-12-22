#!/usr/bin/env node
// Binding gates (token-bindings.md B1, B2, B3, B5) over every specs/*.bindings.json.
//
//   node scripts/check-bindings.mjs <system-dir> [--show-disabled]
//
// B1  every token exists, is semantic (never a primitive), and its $type fits the property;
//     states and platforms are declared names, and no cell is bound twice
// B2  coverage: a part x property that is bound in the default state resolves in every state, on
//     every platform, for every option combination; interactive components bind pressed, disabled
//     and focus. A text field declares "interaction": "text-entry" and needs no pressed: pressing
//     it moves focus into it, and focus is the feedback
// B3  contrast through the mapping, per option combination x state x context x platform, with each
//     interaction also crossed with each prop state. A see-through colour is measured on what is
//     behind it: the canvas and surface. Disabled is exempt in WCAG 1.4.3, so it is counted in the
//     summary and listed with --show-disabled
// B5  full visual set: a container part binds background, border-color, border-width, radius,
//     elevation and padding on both axes; a text part binds color and typography; a scrim binds
//     background
// B4 (no token used outside its binding) needs a source scan; wire it into your lint.

import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadTokens, contextsOf, contextLabel, resolve, readJson, contrast, over, alphaOf, PLATFORMS } from './lib/tokens.mjs';
import { lookup, optionCombos, stateSets, setName, statesOf, appliesTo } from './lib/bindings.mjs';

export { lookup };

export const PROPERTY_TYPES = {
  background: 'color', color: 'color', 'border-color': 'color',
  'border-width': 'dimension', radius: 'dimension', 'padding-inline': 'dimension', 'padding-block': 'dimension',
  gap: 'dimension', 'min-height': 'dimension', 'min-width': 'dimension', 'max-width': 'dimension', 'min-hit-area': 'dimension', 'icon-size': 'dimension',
  typography: 'typography', elevation: 'shadow', opacity: 'number', motion: ['transition', 'duration'],
};
const CONTAINER_SET = ['background', 'border-color', 'border-width', 'radius', 'elevation', 'padding-inline', 'padding-block'];
const TEXT_SET = ['color', 'typography'];
const REQUIRED_STATES = { press: ['pressed', 'disabled', 'focus'], 'text-entry': ['disabled', 'focus'] };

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
    const interactive = (spec.states ?? []).some((s) => s.name !== 'default');
    const bindings = spec.bindings ?? [];
    const combos = optionCombos(spec.options);
    // One pass is enough unless the spec says something differs by platform.
    const perPlatform = [...bindings, ...(spec.states ?? [])].some((x) => x.platforms);
    const platforms = perPlatform ? PLATFORMS : [undefined];
    const on = (platform) => (platform ? ` on ${platform}` : '');

    // B1
    for (const s of spec.states ?? []) for (const p of s.platforms ?? []) if (!PLATFORMS.includes(p)) errors.push(`B1 ${id} state ${s.name}: platform "${p}" is not one of ${PLATFORMS.join(', ')}`);
    const cells = new Map();
    for (const b of bindings) {
      const where = `${id} ${b.part}.${b.property}${statesOf(b).length ? `[${setName(statesOf(b))}]` : ''}`;
      if (!spec.anatomy?.includes(b.part)) errors.push(`B1 ${where}: part "${b.part}" is not in anatomy`);
      if (!(b.property in PROPERTY_TYPES)) errors.push(`B1 ${where}: property "${b.property}" is not in the closed vocabulary`);
      for (const s of [b.state ?? []].flat()) if (!states.includes(s)) errors.push(`B1 ${where}: state "${s}" is not declared`);
      for (const p of b.platforms ?? []) if (!PLATFORMS.includes(p)) errors.push(`B1 ${where}: platform "${p}" is not one of ${PLATFORMS.join(', ')}`);
      for (const [k, v] of Object.entries(b.when ?? {})) {
        if (!spec.options?.[k]?.values.includes(v)) errors.push(`B1 ${where}: when ${k}=${v} is not a declared option value`);
      }
      for (const p of PLATFORMS) if (appliesTo(b, p)) {
        const cell = JSON.stringify([p, b.part, b.property, [...statesOf(b)].sort(), Object.entries(b.when ?? {}).sort()]);
        if (cells.has(cell) && cells.get(cell) !== b) {
          errors.push(`B1 ${where}: bound twice for the same options, state and platform; keep one`);
          break;
        }
        cells.set(cell, b);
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
    const required = REQUIRED_STATES[spec.interaction ?? 'press'];
    if (!required) errors.push(`B2 ${id}: interaction "${spec.interaction}" is not one of ${Object.keys(REQUIRED_STATES).join(', ')}`);
    if (interactive) for (const s of required ?? []) {
      if (!states.includes(s)) errors.push(`B2 ${id}: interactive component must declare a ${s} state`);
      else if (!bindings.some((b) => statesOf(b).includes(s))) errors.push(`B2 ${id}: nothing is bound for the ${s} state, so it has no visible feedback`);
    }
    for (const platform of platforms) {
      const here = bindings.filter((b) => appliesTo(b, platform));
      const sets = stateSets(spec, platform);
      for (const pair of new Set(here.map((b) => `${b.part}|${b.property}`))) {
        const [part, property] = pair.split('|');
        const own = here.filter((b) => b.part === part && b.property === property);
        const everyState = own.some((b) => !statesOf(b).length);
        const need = everyState ? sets : sets.filter((set) => own.some((b) => setName(statesOf(b)) === setName(set)));
        for (const combo of combos) for (const set of need) {
          if (!lookup(bindings, part, property, combo, set, { states: spec.states, platform })) {
            errors.push(`B2 ${id} ${part}.${property}: nothing resolves for ${JSON.stringify(combo)} in state ${setName(set)}${on(platform)}`);
          }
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
    const found = new Set();
    for (const sel of ctxCombos) {
      const f = loadTokens(dir, sel);
      const parents = Object.keys(f).filter((n) => /^color\.background\.(canvas|surface)$/.test(n)).map((n) => [n, resolve(f, n)]);
      for (const platform of platforms) for (const rule of spec.contrast ?? []) {
        const [fgPart, fgProp] = rule.foreground.split('.');
        for (const combo of combos) for (const set of stateSets(spec, platform, { crossed: true })) {
          const colorOf = (part, property) => {
            const b = lookup(bindings, part, property, combo, set, { states: spec.states, platform });
            return b && f[b.token] ? resolve(f, b.token) : null;
          };
          const fg = colorOf(fgPart, fgProp);
          if (!fg) continue;
          const fill = rule.background === '$parent' ? null : colorOf(...rule.background.split('.'));
          if (rule.background !== '$parent' && !fill) continue;
          for (const [parentName, parent] of parents) {
            const bg = fill ? over(fill, parent) : parent;
            const ratio = contrast(over(fg, bg), bg);
            if (ratio >= rule.min) continue;
            const seeThrough = fill && alphaOf(fill) < 1;
            const name = !fill ? parentName : seeThrough ? `${rule.background} over ${parentName}` : rule.background;
            const msg = `B3 [${contextLabel(sel)}] ${id} ${rule.foreground} on ${name} ${JSON.stringify(combo)} ${setName(set)}${on(platform)}: ${ratio.toFixed(2)}:1, needs ${rule.min}:1`;
            if (found.has(msg)) continue;
            found.add(msg);
            (set.includes('disabled') ? warnings : errors).push(msg);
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
