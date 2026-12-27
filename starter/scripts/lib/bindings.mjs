// How a bindings file resolves (token-bindings.md, "Resolution, per property"). The gates, the CSS
// and the native generators all read it from here, so they cannot disagree.
//
//   state      a name, or a list when a look needs several at once: ["invalid", "focus"]
//   platforms  a binding or a state that exists only there: ["android"]
//   precedence hover 50, focus 60, pressed 70, dragged 80. A prop state has none, so an
//              interaction beats it unless the spec gives it a number or binds both together
//   disabled   beats everything, and drops hover, pressed and dragged. So does loading, for a
//              control that ignores presses while busy. Focus stays: a control that is only
//              aria-disabled can still be reached, and has to show it.

// The closed property vocabulary, and the $type a token needs for each.
export const PROPERTY_TYPES = {
  background: 'color', gradient: 'gradient', color: 'color', 'border-color': 'color',
  'border-width': 'dimension', radius: 'dimension', 'padding-inline': 'dimension', 'padding-block': 'dimension',
  gap: 'dimension', 'min-height': 'dimension', 'min-width': 'dimension', 'max-width': 'dimension', 'min-hit-area': 'dimension', 'icon-size': 'dimension',
  typography: 'typography', elevation: 'shadow', opacity: 'number', motion: ['transition', 'duration'], 'motion-once': ['transition', 'duration'],
};

// "token": "none" says on purpose that a part has none of a property. Only for a property where
// nothing is a look of its own; text always has a colour, and a size of nothing is a 0 token.
export const NONE = 'none';
export const NONE_FOR = ['background', 'gradient', 'border-color', 'border-width', 'elevation', 'motion', 'motion-once'];

const DROPPED = ['hover', 'pressed', 'dragged'];
const INERT = ['disabled', 'loading'];

export const appliesTo = (x, platform) => !platform || !x.platforms || x.platforms.includes(platform);
export const statesOf = (b) => (b.state === undefined || b.state === 'default' ? [] : [b.state].flat());
export const setName = (set) => (set.length ? set.join('-') : 'default');

export function optionCombos(options) {
  let out = [{}];
  for (const [opt, spec] of Object.entries(options ?? {})) out = out.flatMap((c) => spec.values.map((v) => ({ ...c, [opt]: v })));
  return out;
}

export function rankOf(states, name) {
  const s = (states ?? []).find((x) => x.name === name);
  if (s?.precedence !== undefined) return s.precedence;
  return name === 'disabled' ? 1000 : 0;
}

// How strongly a binding holds: more states, then the higher precedence, then more options.
// Equal strength: the later one in the file, the same as CSS source order.
function strength(b, states) {
  const own = statesOf(b);
  const disabled = own.includes('disabled') ? 1 : 0;
  const rank = Math.max(-1, ...own.map((s) => rankOf(states, s)));
  return [disabled, own.length, rank, Object.keys(b.when ?? {}).length];
}
const compare = (a, b) => a.map((x, i) => x - b[i]).find((d) => d !== 0) ?? 0;

// Weakest first, for output where later rules win.
export function inOrder(bindings, states) {
  return bindings.map((b, i) => ({ b, i, s: strength(b, states) })).sort((x, y) => compare(x.s, y.s) || x.i - y.i).map((x) => x.b);
}

// The binding that decides one part x property for a set of options and active states.
export function lookup(bindings, part, property, combo, active = [], { states, platform } = {}) {
  let on = [active].flat().filter((s) => s !== 'default');
  if (on.some((s) => INERT.includes(s))) on = on.filter((s) => !DROPPED.includes(s));
  const hits = bindings.filter((b) => b.part === part && b.property === property && appliesTo(b, platform)
    && statesOf(b).every((s) => on.includes(s))
    && Object.entries(b.when ?? {}).every(([k, v]) => combo[k] === v));
  return inOrder(hits, states).at(-1) ?? null;
}

// Every state a component can be drawn in on a platform: rest, each state, and each combination a
// binding names. `crossed` adds each interaction on each prop state, for checks that have to see
// what a user can cause even where the spec does not mention it.
export function stateSets(spec, platform, { crossed = false } = {}) {
  const states = (spec.states ?? []).filter((s) => s.name !== 'default' && appliesTo(s, platform));
  const names = states.map((s) => s.name);
  const sets = [[], ...names.map((n) => [n])];
  const add = (set) => {
    const key = [...set].sort().join();
    if (set.every((s) => names.includes(s)) && !sets.some((x) => [...x].sort().join() === key)) sets.push(set);
  };
  for (const b of spec.bindings ?? []) if (appliesTo(b, platform) && statesOf(b).length > 1) add(statesOf(b));
  if (crossed) {
    for (const p of states.filter((s) => s.trigger === 'prop')) for (const i of states.filter((s) => s.trigger === 'interaction')) {
      if (!(INERT.includes(p.name) && DROPPED.includes(i.name)) && p.name !== 'disabled') add([p.name, i.name]);
    }
  }
  return sets;
}

export const INERT_STATES = INERT;
export const DROPPED_STATES = DROPPED;
