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
//     summary and listed with --show-disabled. A gradient is measured at every stop and between
//     them, and a part that draws one behind text has to have a contrast rule
// B5  full visual set: a container part binds background, border-color, border-width, radius,
//     elevation and padding on both axes; a text part binds color and typography; a scrim binds
//     background
// B6  a part bound to nothing ("none", an empty shadow or gradient, a 0 border) has no hand-written
//     style for the same thing in src/components/<id>/*.css or in web.base. The generated rule wins
//     over it without a word, so the look someone wrote never shows
// B4 (no token used outside its binding) needs a source scan; wire it into your lint.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadTokens, contextsOf, contextLabel, resolve, readJson, contrast, over, alphaOf, px, gradientColors, PLATFORMS } from './lib/tokens.mjs';
import { lookup, optionCombos, stateSets, setName, statesOf, appliesTo, PROPERTY_TYPES, NONE, NONE_FOR } from './lib/bindings.mjs';
import { STATE_SELECTORS } from './lib/bindings-css.mjs';
import { cssRules, splitTop } from './lib/css.mjs';

export { lookup, PROPERTY_TYPES };

const CONTAINER_SET = ['background', 'border-color', 'border-width', 'radius', 'elevation', 'padding-inline', 'padding-block'];
const TEXT_SET = ['color', 'typography'];
const REQUIRED_STATES = { press: ['pressed', 'disabled', 'focus'], 'text-entry': ['disabled', 'focus'] };

// The CSS a person might write for a property whose binding draws nothing.
const HAND_WRITTEN = {
  background: /^background(-color)?$/, gradient: /^background(-image)?$/, elevation: /^box-shadow$/, motion: /^transition(-\w+)?$/, 'motion-once': /^animation(-\w+)?$/,
  'border-color': /^border(-(top|right|bottom|left|block|inline)(-(start|end))?)?(-color)?$/, 'border-width': /^border(-(top|right|bottom|left|block|inline)(-(start|end))?)?(-width)?$/,
};
const DRAWS_NOTHING = /^(none|0(px)?|transparent|inherit|initial|unset|revert)(\s*!important)?$/;

function hiddenStyles(dir, spec, combos, flats) {
  const id = spec.component;
  const cls = spec.web?.class ?? `ds-${id}`;
  const nothing = (b) => b && (b.token === NONE || flats.some((f) => {
    if (!f[b.token]) return false;
    const v = resolve(f, b.token);
    return (Array.isArray(v) && !v.length && ['elevation', 'gradient'].includes(b.property)) || (b.property === 'border-width' && px(v) === 0);
  }));
  const states = (spec.states ?? []).filter((s) => appliesTo(s, 'web')).map((s) => s.name);
  const pairs = [...new Set((spec.bindings ?? []).filter((b) => appliesTo(b, 'web') && b.property in HAND_WRITTEN && b.part !== 'focus-ring').map((b) => `${b.part}|${b.property}`))].map((k) => k.split('|'));
  const target = (part) => spec.web?.parts?.[part] ?? '';
  const errors = new Set();
  const look = (where, on, wanted, active, decls) => {
    for (const [prop, value] of decls) {
      if (DRAWS_NOTHING.test(value)) continue;
      for (const [part, property] of pairs) {
        if (!HAND_WRITTEN[property].test(prop) || !on(target(part))) continue;
        const hits = combos.filter((c) => Object.entries(wanted).every(([k, v]) => !(k in c) || c[k] === v)).map((c) => lookup(spec.bindings, part, property, c, active, { states: spec.states, platform: 'web' }));
        // "background: linear-gradient()" is about the gradient, not the solid colour under it.
        if (prop === 'background' && property === (/gradient\(|url\(/.test(value) ? 'background' : 'gradient')) continue;
        const b = hits.find(nothing);
        if (b) errors.add(`B6 ${id} ${part}.${property}: ${b.token} draws nothing and hides "${prop}: ${value}" in ${where}; bind the look to a token, or delete the line`);
      }
    }
  };
  look('web.base', (t) => t === '', {}, [], Object.entries(spec.web?.base ?? {}));
  const src = join(dir, 'src', 'components', id);
  const sheets = existsSync(src) ? readdirSync(src, { recursive: true }).filter((f) => f.endsWith('.css')) : [];
  const has = (compound, name) => new RegExp(`\\${name}(?![\\w-])`).test(compound);
  for (const f of sheets) for (const { selector, decls } of cssRules(readFileSync(join(src, f), 'utf8'))) for (const one of splitTop(selector, (c) => c === ',')) {
    const plain = one.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '');
    const last = splitTop(plain, (c) => /[\s>+~]/.test(c)).at(-1) ?? '';
    const pseudo = last.match(/::[\w-]+/)?.[0] ?? '';
    const wanted = Object.fromEntries([...plain.matchAll(/\[data-([\w-]+)=["']?([^"'\]]+)/g)].map((m) => [m[1], m[2]]));
    const active = states.filter((s) => (spec.web?.states?.[s] ?? STATE_SELECTORS[s] ?? []).some((x) => plain.includes(x)));
    const on = (t) => (t === '' ? !pseudo && has(last, `.${cls}`) : t.startsWith('::') ? pseudo === t && has(last, `.${cls}`) : has(last, t));
    look(`src/components/${id}/${f}`, on, wanted, active, decls);
  }
  return [...errors];
}

export function checkBindings(dir) {
  const errors = [];
  const warnings = [];
  const { combos: ctxCombos, manifest } = contextsOf(dir);
  const defaults = Object.fromEntries(Object.entries(manifest.modifiers ?? {}).map(([m, s]) => [m, s.default]));
  const flat = loadTokens(dir, defaults);
  const specsDir = join(dir, 'specs');
  const shipped = contextsOf(dir, { shipped: true }).combos.map((sel) => loadTokens(dir, sel));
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
      if (b.token === NONE) {
        if (!NONE_FOR.includes(b.property)) errors.push(`B1 ${where}: "none" is not a value for ${b.property}; bind a token`);
        continue;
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
      const noGradient = (part, platform) => combos.every((combo) => stateSets(spec, platform, { crossed: true }).every((set) => {
        const b = lookup(bindings, part, 'gradient', combo, set, { states: spec.states, platform });
        return !b || b.token === NONE || !resolve(f, b.token).length;
      }));
      for (const part of parts) for (const platform of platforms) {
        if (!parts.some((p) => bindings.some((b) => b.part === p && b.property === 'color' && p !== 'focus-ring'))) continue;
        if ((spec.contrast ?? []).some((r) => r.background === `${part}.background` || r.background === `${part}.gradient`)) continue;
        const msg = `B3 ${id} ${part}.gradient: text can sit on this gradient, and no contrast rule has "background": "${part}.background"`;
        if (!found.has(msg) && !noGradient(part, platform)) {
          found.add(msg);
          errors.push(msg);
        }
      }
      for (const platform of platforms) for (const rule of spec.contrast ?? []) {
        const [fgPart, fgProp] = rule.foreground.split('.');
        for (const combo of combos) for (const set of stateSets(spec, platform, { crossed: true })) {
          const bound = (part, property) => {
            const b = lookup(bindings, part, property, combo, set, { states: spec.states, platform });
            return b?.token === NONE || f[b?.token] ? b.token : null;
          };
          const colorOf = (part, property) => {
            const token = bound(part, property);
            return token === NONE ? '#00000000' : token && resolve(f, token);
          };
          const fg = colorOf(fgPart, fgProp);
          if (!fg) continue;
          const [bgPart, bgProp] = rule.background.split('.');
          const drawn = rule.background === '$parent' ? null : bound(bgPart, 'gradient');
          const stops = drawn && drawn !== NONE ? gradientColors(resolve(f, drawn)) : [];
          // A gradient with no solid colour under it sits on the page.
          const fill = rule.background === '$parent' ? null : (bgProp === 'gradient' ? null : colorOf(bgPart, bgProp)) ?? colorOf(bgPart, 'background') ?? (stops.length ? '#00000000' : null);
          if (rule.background !== '$parent' && !fill) continue;
          for (const [parentName, parent] of parents) {
            const under = fill ? over(fill, parent) : parent;
            const [ratio] = (stops.length ? stops.map((c) => over(c, under)) : [under]).map((bg) => contrast(over(fg, bg), bg)).sort((x, y) => x - y);
            if (ratio >= rule.min) continue;
            const seeThrough = fill && alphaOf(fill) < 1;
            const name = !fill ? parentName : `${rule.background}${stops.length ? ` (worst point of ${drawn})` : ''}${seeThrough ? ` over ${parentName}` : ''}`;
            const msg = `B3 [${contextLabel(sel)}] ${id} ${rule.foreground} on ${name} ${JSON.stringify(combo)} ${setName(set)}${on(platform)}: ${ratio.toFixed(2)}:1, needs ${rule.min}:1`;
            if (found.has(msg)) continue;
            found.add(msg);
            (set.includes('disabled') ? warnings : errors).push(msg);
          }
        }
      }
    }

    // B6
    errors.push(...hiddenStyles(dir, spec, combos, shipped));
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
