// Web binding code generated from a bindings file (token-bindings.md): one stylesheet per
// component, every value a token custom property, never a literal. Hand-editing the output is
// caught by the token drift gate, because build-tokens writes it.
//
// Conventions, overridable per spec with "web": { "class", "states", "parts", "base", "hitArea" }:
//   root element  .ds-<component>; options as data attributes ([data-variant="primary"])
//   parts         a part styles the root unless "parts" maps it: ".ds-dialog__title" for a child,
//                 "::backdrop" for a pseudo-element; a "focus-ring" part maps to the outline
//   base          layout keywords the bindings cannot carry (display, alignment), never a value
//   hitArea       true grows the tap area to the min-hit-area token with an invisible ::after,
//                 without making the control look bigger (mobile-web.md)
//   states        hover :hover, focus :focus-visible, pressed :active, disabled :disabled and
//                 [aria-disabled="true"], loading [aria-busy="true"]. Hover sits behind
//                 (hover: hover), or it sticks after a tap. Hover and pressed stop on a control
//                 that is disabled or loading
//   gradient      is drawn over the background, which stays a solid colour underneath
//   motion-once   plays when its state begins and stays on its last frame. The component owns the
//                 keyframes: animation: shine var(--_motion-once). Under reduced motion it starts
//                 on the last frame
//   private       --_motion and --_motion-once are registered with inherits: false, so a component
//   properties    nested in another never plays its parent's motion. Read them on the element the
//                 part maps to: a ::after needs "parts": { "<part>": "::after" }
//   cascade       every rule weighs the same: the root class twice, everything else about the root
//                 in :where(). So source order decides, and it follows lib/bindings.mjs. Twice,
//                 because an app's own `button { color: inherit }` or `:focus-visible { outline }`
//                 must not replace a component's colours, whatever order the stylesheets load in

import { appliesTo, inOrder, statesOf, INERT_STATES, DROPPED_STATES, NONE } from './bindings.mjs';

export const STATE_SELECTORS = {
  hover: [':hover'],
  focus: [':focus-visible'],
  pressed: [':active'],
  selected: ['[aria-selected="true"]', '[aria-pressed="true"]'],
  invalid: ['[aria-invalid="true"]'],
  'read-only': ['[readonly]', '[aria-readonly="true"]'],
  loading: ['[aria-busy="true"]'],
  disabled: [':disabled', '[aria-disabled="true"]'],
};

const v = (token) => `var(--ds-${token.replaceAll('.', '-')})`;

// What each property looks like when a part has none of it.
const NOTHING = {
  background: [['background-color', 'transparent']],
  gradient: [['background-image', 'none']],
  'border-color': [['border-color', 'transparent']],
  'border-width': [['border-width', '0']],
  elevation: [['box-shadow', 'none']],
};

function declarations(part, property, token) {
  if (part === 'focus-ring') {
    if (token === NONE) return [['outline-style', 'none']];
    if (property === 'color') return [['outline-color', v(token)]];
    if (property === 'border-width') return [['outline-width', v(token)], ['outline-style', 'solid'], ['outline-offset', '2px']];
  }
  if (token === NONE && NOTHING[property]) return NOTHING[property];
  switch (property) {
    case 'gradient': return [['background-image', v(token)]];
    case 'background': return [['background-color', v(token)]];
    case 'color': return [['color', v(token)]];
    case 'border-color': return [['border-color', v(token)]];
    case 'border-width': return [['border-width', v(token)], ['border-style', 'solid']];
    case 'radius': return [['border-radius', v(token)]];
    case 'elevation': return [['box-shadow', v(token)]];
    case 'padding-inline': return [['padding-inline', v(token)]];
    case 'padding-block': return [['padding-block', v(token)]];
    case 'gap': return [['gap', v(token)]];
    case 'min-height': return [['min-block-size', v(token)]];
    case 'min-width': return [['min-inline-size', v(token)]];
    case 'max-width': return [['max-inline-size', v(token)]];
    case 'icon-size': return [['inline-size', v(token)], ['block-size', v(token)]];
    case 'opacity': return [['opacity', v(token)]];
    case 'typography': {
      const base = `--ds-${token.replaceAll('.', '-')}`;
      return [['font-family', `var(${base}-font-family)`], ['font-size', `var(${base}-font-size)`], ['font-weight', `var(${base}-font-weight)`], ['line-height', `var(${base}-line-height)`]];
    }
    case 'min-hit-area':
      return []; // drawn by web.hitArea below, else the parent's spacing around the control
    case 'motion':
    case 'motion-once':
      return []; // needs the part's other bindings; see transitionOf
    default:
      throw new Error(`No CSS mapping for property ${property}`);
  }
}

// A motion binding eases what the part's own states change, and nothing else. These are fades of
// colour, shadow and opacity: no movement, so they are the reduced-motion variant already.
const FADES = ['background', 'color', 'border-color', 'elevation', 'opacity'];
function transitionOf(spec, bindings, motion) {
  const target = (part) => spec.web?.parts?.[part] ?? '';
  const changed = bindings.filter((b) => target(b.part) === target(motion.part) && b.part !== 'focus-ring' && statesOf(b).length && FADES.includes(b.property));
  const props = [...new Set(changed.flatMap((b) => declarations(b.part, b.property, b.token).map(([p]) => p)))];
  // Nothing to fade: a loop such as a spinner. The component owns the keyframes and reads the timing:
  // animation: spin var(--_motion) infinite
  if (!props.length) return [['--_motion', motion.token === NONE ? '0s' : v(motion.token)]];
  if (motion.token === NONE) return [['transition', 'none']];
  return [['transition', props.map((p) => `${p} ${v(motion.token)}`).join(', ')]];
}

// Without these inside, padding and a border make the part bigger than the token says.
const SIZED = ['min-height', 'min-width', 'max-width', 'padding-inline', 'padding-block', 'border-width'];

const block = (selector, decls) => `${selector} {\n${decls.map(([p, val]) => `  ${p}: ${val};`).join('\n')}\n}\n`;
const inside = (query, css) => `@media ${query} {\n${css.replace(/^(?=.)/gm, '  ')}}\n`;

export function bindingsCss(spec) {
  const cls = spec.web?.class ?? `ds-${spec.component}`;
  const selectors = { ...STATE_SELECTORS, ...(spec.web?.states ?? {}) };
  const declared = (spec.states ?? []).filter((s) => appliesTo(s, 'web')).map((s) => s.name);
  const bindings = spec.bindings.filter((b) => appliesTo(b, 'web') && statesOf(b).every((s) => declared.includes(s)));
  const select = (state) => {
    if (!selectors[state]) throw new Error(`${spec.component}: no web selector for state ${state}; add one in web.states`);
    return selectors[state];
  };
  const inert = INERT_STATES.filter((s) => declared.includes(s)).flatMap(select);
  const live = inert.length ? `:not(${inert.join(', ')})` : '';
  const rootIf = (condition) => `.${cls}.${cls}${condition && `:where(${condition})`}`;
  const partOf = (part) => {
    const target = spec.web?.parts?.[part] ?? '';
    return !target || target.startsWith('::') ? target : ` ${target}`;
  };

  const rules = new Map(); // key -> { selector, hover, decls }
  for (const b of inOrder(bindings, spec.states)) {
    const own = statesOf(b);
    const when = Object.entries(b.when ?? {}).map(([k, val]) => `[data-${k}="${val}"]`).join('');
    const drops = own.some((s) => DROPPED_STATES.includes(s)) ? live : '';
    const conditions = own.reduce((acc, s) => acc.flatMap((c) => select(s).map((p) => c + p)), [when]).map((c) => c + drops);
    const selector = conditions.map((c) => rootIf(c) + partOf(b.part)).join(',\n');
    const hover = own.includes('hover');
    const key = `${hover}|${selector}`;
    if (!rules.has(key)) rules.set(key, { selector, hover, decls: [], still: [] });
    const { decls, still } = rules.get(key);
    if (b.property === 'motion') decls.push(...transitionOf(spec, bindings, b));
    else if (b.property === 'motion-once') {
      decls.push(['--_motion-once', b.token === NONE ? NONE : `${v(b.token)} 1 both`]);
      if (b.token !== NONE) still.push(['--_motion-once', '0s 1 both']);
    } else decls.push(...declarations(b.part, b.property, b.token));
  }

  let css = `/* Generated from specs/${spec.component}.bindings.json by build-tokens.mjs. Do not edit. */\n`;
  const all = [...rules.values()].flatMap((r) => r.decls.map(([p]) => p));
  for (const p of [...new Set(all)].filter((p) => p.startsWith('--_')).sort()) css += block(`@property ${p}`, [['syntax', '"*"'], ['inherits', 'false']]);
  const hit = spec.web?.hitArea && bindings.find((b) => b.property === 'min-hit-area');
  if (spec.web?.hitArea && !hit) throw new Error(`${spec.component}: web.hitArea needs a min-hit-area binding`);
  css += block(rootIf(''), Object.entries({ 'box-sizing': 'border-box', ...(hit ? { position: 'relative' } : {}), ...(spec.web?.base ?? {}) }));
  // box-sizing is not inherited, and a system cannot count on the app having a reset.
  for (const part of new Set(bindings.filter((b) => SIZED.includes(b.property) && b.part !== 'focus-ring').map((b) => partOf(b.part)))) {
    if (part) css += block(rootIf('') + part, [['box-sizing', 'border-box']]);
  }
  if (hit) {
    const grow = `min(0px, (100% - ${v(hit.token)}) / 2)`;
    css += block(`${rootIf('')}::after`, [['content', '""'], ['position', 'absolute'], ['inset-inline', grow], ['inset-block', grow]]);
  }
  if (declared.includes('disabled')) css += block(select('disabled').map(rootIf).join(',\n'), [['cursor', 'not-allowed']]);
  // High contrast mode drops fills and shadows, so a filled control with no border loses its shape.
  // Before the state rules, so a focus ring still replaces this line.
  for (const part of new Set(bindings.filter((b) => b.property === 'background' && !partOf(b.part).startsWith('::')).map((b) => b.part))) {
    css += inside('(forced-colors: active)', block(rootIf('') + partOf(part), [['outline', '1px solid'], ['outline-offset', '-1px']]));
  }
  for (const { selector, hover, decls, still } of rules.values()) {
    if (!decls.length) continue;
    const rule = block(selector, decls) + (still.length ? inside('(prefers-reduced-motion: reduce)', block(selector, still)) : '');
    css += '\n' + (hover ? inside('(hover: hover)', rule) : rule);
  }
  return css;
}
