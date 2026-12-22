// Web binding code generated from a bindings file (token-bindings.md): one stylesheet per
// component, every value a token custom property, never a literal. Hand-editing the output is
// caught by the token drift gate, because build-tokens writes it.
//
// Conventions, overridable per spec with "web": { "class", "states", "parts", "base" }:
//   root element  .ds-<component>; options as data attributes ([data-variant="primary"])
//   parts         a part styles the root unless "parts" maps it: ".ds-dialog__title" for a child,
//                 "::backdrop" for a pseudo-element; a "focus-ring" part maps to the outline
//   base          layout keywords the bindings cannot carry (display, alignment), never a value
//   states        hover :hover, focus :focus-visible, pressed :active,
//                 disabled :disabled and [aria-disabled="true"]
//   cascade       every selector sits in :where(), so all rules weigh the same and source order
//                 decides: state rules come after base rules in the states' precedence order,
//                 and disabled beats hover. Author styles still beat the browser's own.

const STATE_SELECTORS = {
  hover: [':hover'],
  focus: [':focus-visible'],
  pressed: [':active'],
  disabled: [':disabled', '[aria-disabled="true"]'],
};

const v = (token) => `var(--ds-${token.replaceAll('.', '-')})`;

function declarations(part, property, token) {
  if (part === 'focus-ring') {
    if (property === 'color') return [['outline-color', v(token)]];
    if (property === 'border-width') return [['outline-width', v(token)], ['outline-style', 'solid'], ['outline-offset', '2px']];
  }
  switch (property) {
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
    case 'opacity': return [['opacity', v(token)]];
    case 'typography': {
      const base = `--ds-${token.replaceAll('.', '-')}`;
      return [['font-family', `var(${base}-font-family)`], ['font-size', `var(${base}-font-size)`], ['font-weight', `var(${base}-font-weight)`], ['line-height', `var(${base}-line-height)`]];
    }
    case 'min-hit-area':
      return []; // a layout concern of the parent (spacing around targets), documented, not styled here
    default:
      throw new Error(`No CSS mapping for property ${property}`);
  }
}

export function bindingsCss(spec) {
  const cls = spec.web?.class ?? `ds-${spec.component}`;
  const states = { ...STATE_SELECTORS, ...(spec.web?.states ?? {}) };
  // default, then interaction states by precedence, then prop states (disabled) last
  const rank = (s) => (s.name === 'default' ? -1 : s.trigger === 'prop' ? 1000 : s.precedence ?? 0);
  const order = [...(spec.states ?? [])].sort((a, b) => rank(a) - rank(b)).map((s) => s.name);
  if (!order.includes('default')) order.unshift('default');
  const rules = new Map(); // selector -> [[prop, value]]
  const ruleOrder = [];
  const sorted = [...spec.bindings].sort((a, b) => order.indexOf(a.state ?? 'default') - order.indexOf(b.state ?? 'default') || Object.keys(a.when ?? {}).length - Object.keys(b.when ?? {}).length);
  for (const b of sorted) {
    const when = Object.entries(b.when ?? {}).map(([k, val]) => `[data-${k}="${val}"]`).join('');
    const pseudos = b.state && b.state !== 'default' ? states[b.state] : [''];
    if (!pseudos) throw new Error(`${spec.component}: no web selector for state ${b.state}`);
    const target = spec.web?.parts?.[b.part] ?? '';
    const suffix = target.startsWith('::') ? target : target ? ` :where(${target})` : '';
    const selector = pseudos.map((p) => `:where(.${cls}${when}${p})${suffix}`).join(',\n');
    if (!rules.has(selector)) {
      rules.set(selector, []);
      ruleOrder.push(selector);
    }
    rules.get(selector).push(...declarations(b.part, b.property, b.token));
  }
  let css = `/* Generated from specs/${spec.component}.bindings.json by build-tokens.mjs. Do not edit. */\n`;
  const base = { 'box-sizing': 'border-box', ...(spec.web?.base ?? {}) };
  css += `:where(.${cls}) {\n` + Object.entries(base).map(([p, val]) => `  ${p}: ${val};`).join('\n') + '\n}\n';
  if (order.includes('disabled')) css += `:where(.${cls}:disabled),\n:where(.${cls}[aria-disabled="true"]) {\n  cursor: not-allowed;\n}\n`;
  for (const sel of ruleOrder) {
    const decls = rules.get(sel);
    if (!decls.length) continue;
    css += `\n${sel} {\n` + decls.map(([p, val]) => `  ${p}: ${val};`).join('\n') + '\n}\n';
  }
  return css;
}
