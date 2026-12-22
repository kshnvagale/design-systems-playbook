// Native code generated from the tokens and the bindings files (native-build.md, token-bindings.md).
//
//   Type roles:   iOS Font.custom(_, size:, relativeTo:) so every role follows Dynamic Type;
//                 Android TextStyle with size and line height in sp, so both follow font scale.
//                 The iOS text style a role scales with comes from the token's
//                 $extensions["org.design-systems-playbook"].ios.textStyle, else from its role.
//   Bindings:     one Swift enum and one Kotlin object per component. Each part x property is a
//                 function of the component's options and state, every case resolved at build
//                 time to a semantic token accessor, never a literal.
//
// Native shadows are not emitted yet: a CSS blur has no one-to-one native elevation. Elevation
// bindings are listed in a comment in each generated file so they are not silently dropped.

import { resolve, px, aliasesIn } from './tokens.mjs';
import { lookup } from '../check-bindings.mjs';

const EXT = 'org.design-systems-playbook';
const pascal = (s) => s.split(/[-.]/).map((w) => w[0].toUpperCase() + w.slice(1)).join('');
export const camel = (parts) => {
  const p = pascal(parts.join('-'));
  return p[0].toLowerCase() + p.slice(1);
};

// Role -> iOS text style it scales with (native-design.md "Typography: roles map to platform text styles").
const IOS_TEXT_STYLE = { display: 'largeTitle', headline: 'title2', title: 'headline', body: 'body', label: 'subheadline' };
const SWIFT_WEIGHT = { 100: 'ultraLight', 200: 'thin', 300: 'light', 400: 'regular', 500: 'medium', 600: 'semibold', 700: 'bold', 800: 'heavy', 900: 'black' };
const GENERIC = { 'sans-serif': 'SansSerif', serif: 'Serif', monospace: 'Monospace', 'system-ui': 'Default' };

const typeNames = (flat) => Object.keys(flat).filter((n) => flat[n].tier === 'semantic' && flat[n].$type === 'typography').sort();

export function swiftTypography(flat) {
  let s = '';
  for (const name of typeNames(flat)) {
    const v = resolve(flat, name);
    const family = [v.fontFamily].flat()[0];
    const size = px(v.fontSize);
    const role = name.split('.')[1];
    const style = flat[name].$extensions?.[EXT]?.ios?.textStyle ?? IOS_TEXT_STYLE[role] ?? 'body';
    const weight = SWIFT_WEIGHT[Math.round(Number(v.fontWeight) / 100) * 100] ?? 'regular';
    const id = camel(name.split('.').slice(1));
    s += `    /// ${flat[name].$description ?? name} Scales with Dynamic Type like .${style}.\n`;
    s += `    static var ds${pascal(id)}: Font { .custom("${family}", size: ${size}, relativeTo: .${style}).weight(.${weight}) }\n`;
  }
  return s ? `public extension Font {\n${s}}\n` : '';
}

export function swiftLineSpacing(flat) {
  // SwiftUI sets leading as extra space between lines: lineHeight * size - size.
  return typeNames(flat).map((name) => {
    const v = resolve(flat, name);
    const size = px(v.fontSize);
    return `    public static let lineSpacing${pascal(camel(name.split('.').slice(1)))}: CGFloat = ${Math.round(Number(v.lineHeight) * size - size)}\n`;
  }).join('');
}

export function kotlinTypography(flat) {
  const names = typeNames(flat);
  if (!names.length) return '';
  const families = new Map();
  let s = 'object DsTypography {\n';
  for (const name of names) {
    const v = resolve(flat, name);
    const list = [v.fontFamily].flat();
    const generic = GENERIC[list.at(-1)] ?? 'Default';
    const ref = aliasesIn(flat[name].$value.fontFamily)[0] ?? 'font.family.base';
    const famId = camel(ref.split('.').slice(2));
    families.set(famId, { generic, face: list[0] });
    const size = px(v.fontSize);
    s += `    /** ${flat[name].$description ?? name} */\n`;
    s += `    val ${camel(name.split('.').slice(1))} = TextStyle(fontFamily = DsFontFamily.${famId}, fontSize = ${size}.sp, lineHeight = ${Math.round(Number(v.lineHeight) * size)}.sp, fontWeight = FontWeight(${Number(v.fontWeight)}))\n`;
  }
  s += '}\n';
  let f = 'object DsFontFamily {\n';
  for (const [id, { generic, face }] of families) {
    f += `    /** Brand face "${face}". Bundle it as a font resource and point this at it; until then the generic family. */\n`;
    f += `    val ${id}: FontFamily = FontFamily.${generic}\n`;
  }
  return f + '}\n\n' + s;
}

// ---- bindings -----------------------------------------------------------------------------

function optionCombos(options) {
  let out = [{}];
  for (const [opt, spec] of Object.entries(options ?? {})) out = out.flatMap((c) => spec.values.map((v) => ({ ...c, [opt]: v })));
  return out;
}

function shape(spec, platform) {
  const states = (spec.states ?? [{ name: 'default' }]).filter((s) => !s.platforms || s.platforms.includes(platform)).map((s) => s.name);
  const options = Object.entries(spec.options ?? {}).filter(([, o]) => o.values.length);
  const pairs = [];
  for (const b of spec.bindings ?? []) if (!pairs.some((p) => p.part === b.part && p.property === b.property)) pairs.push({ part: b.part, property: b.property });
  return { states, options, pairs };
}

function cases(spec, flat, part, property, states) {
  const out = [];
  for (const combo of optionCombos(spec.options)) for (const state of states) {
    const b = lookup(spec.bindings, part, property, combo, state);
    out.push({ combo, state, token: b?.token ?? null, type: b ? flat[b.token]?.$type : null });
  }
  return out;
}

const NATIVE_TYPES = ['color', 'dimension', 'typography'];

export function swiftBindings(spec, flat) {
  const C = pascal(spec.component);
  const { states, options, pairs } = shape(spec, 'ios');
  let s = `// Generated from specs/${spec.component}.bindings.json by build-tokens.mjs. Do not edit.\nimport SwiftUI\n\n`;
  for (const [opt, o] of options) s += `public enum DS${C}${pascal(opt)}: String, CaseIterable, Sendable {\n${o.values.map((v) => `    case ${camel([v])}`).join('\n')}\n}\n\n`;
  if (states.length > 1) s += `public enum DS${C}State: CaseIterable, Sendable {\n${states.map((st) => `    case ${st === 'default' ? '`default`' : camel([st])}`).join('\n')}\n}\n\n`;
  const params = [...options.map(([opt]) => `${camel([opt])}: DS${C}${pascal(opt)}`), ...(states.length > 1 ? [`state: DS${C}State`] : [])];
  const skipped = [];
  s += `public enum DS${C}Tokens {\n`;
  for (const { part, property } of pairs) {
    const all = cases(spec, flat, part, property, states).filter((c) => c.token);
    const type = all[0]?.type;
    if (!NATIVE_TYPES.includes(type)) {
      skipped.push(`${part}.${property}`);
      continue;
    }
    const swiftType = { color: 'Color', dimension: 'CGFloat', typography: 'Font' }[type];
    const expr = (t) => type === 'color' ? `.ds${pascal(t.replace(/^color\./, ''))}`
      : type === 'typography' ? `.ds${pascal(t.split('.').slice(1).join('-'))}`
      : `DSTokens.${camel(t.split('.'))}`;
    const fn = camel([part, property]);
    const total = optionCombos(spec.options).length * states.length;
    const optional = all.length < total;
    const ret = optional ? `${swiftType}?` : swiftType;
    if (!params.length) {
      s += `    public static var ${fn}: ${ret} { ${expr(all[0].token)} }\n`;
      continue;
    }
    const keyOf = (c) => [...options.map(([opt]) => `.${camel([c.combo[opt]])}`), ...(states.length > 1 ? [`.${c.state === 'default' ? 'default' : camel([c.state])}`] : [])];
    const subject = [...options.map(([opt]) => camel([opt])), ...(states.length > 1 ? ['state'] : [])];
    const tuple = (xs) => (xs.length === 1 ? xs[0] : `(${xs.join(', ')})`);
    s += `    public static func ${fn}(${params.join(', ')}) -> ${ret} {\n        switch ${tuple(subject)} {\n`;
    for (const c of all) s += `        case ${tuple(keyOf(c))}: return ${expr(c.token)}\n`;
    if (optional) s += '        default: return nil\n';
    s += '        }\n    }\n';
  }
  s += '}\n';
  if (skipped.length) s += `\n// Not emitted on iOS yet: ${skipped.join(', ')} (no one-to-one native mapping).\n`;
  return s;
}

export function kotlinBindings(spec, flat, pkg) {
  const C = pascal(spec.component);
  const { states, options, pairs } = shape(spec, 'android');
  let s = `// Generated from specs/${spec.component}.bindings.json by build-tokens.mjs. Do not edit.\npackage ${pkg}\n\n`;
  s += 'import androidx.compose.ui.graphics.Color\nimport androidx.compose.ui.text.TextStyle\nimport androidx.compose.ui.unit.Dp\n\n';
  for (const [opt, o] of options) s += `enum class Ds${C}${pascal(opt)} { ${o.values.map((v) => pascal(v)).join(', ')} }\n\n`;
  if (states.length > 1) s += `enum class Ds${C}State { ${states.map((st) => pascal(st)).join(', ')} }\n\n`;
  const params = [...options.map(([opt]) => `${camel([opt])}: Ds${C}${pascal(opt)}`), ...(states.length > 1 ? [`state: Ds${C}State`] : [])];
  const skipped = [];
  s += `object Ds${C}Tokens {\n`;
  for (const { part, property } of pairs) {
    const all = cases(spec, flat, part, property, states).filter((c) => c.token);
    const type = all[0]?.type;
    if (!NATIVE_TYPES.includes(type)) {
      skipped.push(`${part}.${property}`);
      continue;
    }
    const kType = { color: 'Color', dimension: 'Dp', typography: 'TextStyle' }[type];
    const expr = (t) => type === 'color' ? `colors.${camel(t.replace(/^color\./, '').split('.'))}`
      : type === 'typography' ? `DsTypography.${camel(t.split('.').slice(1))}`
      : `DsDimens.${camel(t.split('.'))}`;
    const fn = camel([part, property]);
    const total = optionCombos(spec.options).length * states.length;
    const optional = all.length < total;
    const ret = optional ? `${kType}?` : kType;
    const fnParams = [...(type === 'color' ? ['colors: DsColors'] : []), ...params];
    const cond = (c) => [...options.map(([opt]) => `${camel([opt])} == Ds${C}${pascal(opt)}.${pascal(c.combo[opt])}`), ...(states.length > 1 ? [`state == Ds${C}State.${pascal(c.state)}`] : [])].join(' && ');
    if (!params.length) {
      s += type === 'color' ? `    fun ${fn}(colors: DsColors): ${ret} = ${expr(all[0].token)}\n` : `    val ${fn}: ${ret} get() = ${expr(all[0].token)}\n`;
      continue;
    }
    s += `    fun ${fn}(${fnParams.join(', ')}): ${ret} = when {\n`;
    for (const c of all) s += `        ${cond(c)} -> ${expr(c.token)}\n`;
    s += optional ? '        else -> null\n' : `        else -> error("${spec.component}.${fn}: no binding")\n`;
    s += '    }\n';
  }
  s += '}\n';
  if (skipped.length) s += `\n// Not emitted on Android yet: ${skipped.join(', ')} (no one-to-one native mapping).\n`;
  return s;
}
