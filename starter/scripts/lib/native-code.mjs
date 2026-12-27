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
//   Shadows:      a list of layers. A layer whose colour differs by theme is a themed colour like any
//                 other; layers are matched across themes by their geometry.
//   Gradients:    stops as themed colours plus the CSS angle, drawn as CSS draws them at any size.
//   Motion:       a transition is a SwiftUI Animation and a DsTransition (Compose easing and
//                 milliseconds). Pass nothing instead when the user asks for reduced motion.
//
// A property with no native form is listed in a comment in the generated file, never dropped
// silently.

import { resolve, gradientOf, px, hexOf, aliasesIn } from './tokens.mjs';
import { lookup, optionCombos, stateSets, setName, appliesTo, NONE, PROPERTY_TYPES } from './bindings.mjs';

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

// ---- shadows and motion -------------------------------------------------------------------

const ofType = (flat, ...types) => Object.keys(flat).filter((n) => flat[n].tier === 'semantic' && types.includes(flat[n].$type)).sort();
const ms = (d) => (typeof d === 'object' ? (d.unit === 's' ? d.value * 1000 : d.value) : parseFloat(d) * (/[^m]s$/.test(d) ? 1000 : 1));

// { token: [{ x, y, blur, spread, inset, name, colors: { theme: hex } }] }. `name` is the themed
// colour each platform gets for the layer. A theme that has no such layer gets a clear one.
export function shadowLayers(flats) {
  const themes = Object.keys(flats);
  const out = {};
  for (const token of ofType(flats[themes[0]], 'shadow')) {
    const layers = [];
    for (const theme of themes) {
      const free = [...layers];
      for (const s of [resolve(flats[theme], token)].flat()) {
        const geo = { x: px(s.offsetX), y: px(s.offsetY), blur: px(s.blur), spread: px(s.spread ?? 0), inset: s.inset === true };
        const known = free.findIndex((l) => Object.keys(geo).every((k) => l[k] === geo[k]));
        let layer = known < 0 ? null : free.splice(known, 1)[0];
        if (!layer) {
          layer = { ...geo, name: `color.${token}.${layers.length + 1}`, colors: Object.fromEntries(themes.map((t) => [t, '#00000000'])) };
          layers.push(layer);
        }
        layer.colors[theme] = hexOf(s.color);
      }
    }
    out[token] = layers;
  }
  return out;
}

const swiftColor = (name) => `.ds${pascal(name.replace(/^color\./, ''))}`;
const kotlinColor = (name) => `colors.${camel(name.replace(/^color\./, '').split('.'))}`;
const float = (n) => `${+Number(n).toFixed(4)}f`;

export function swiftShadows(flat, shadows) {
  if (!Object.keys(shadows).length) return '';
  let s = '/// One layer of a shadow token. `blur` is the CSS blur: SwiftUI takes half of it as a radius.\n';
  s += 'public struct DSShadow: Sendable {\n    public let color: Color\n    public let x, y, blur, spread: CGFloat\n    public let inset: Bool\n}\n\npublic enum DSShadows {\n';
  for (const [token, layers] of Object.entries(shadows)) {
    s += `    /// ${flat[token].$description ?? token}\n    public static var ${camel(token.split('.'))}: [DSShadow] {\n`;
    s += layers.length ? `        [\n${layers.map((l) => `            DSShadow(color: ${swiftColor(l.name)}, x: ${l.x}, y: ${l.y}, blur: ${l.blur}, spread: ${l.spread}, inset: ${l.inset}),\n`).join('')}        ]\n` : '        []\n';
    s += '    }\n';
  }
  return s + '}\n';
}

export function kotlinShadows(flat, shadows) {
  if (!Object.keys(shadows).length) return '';
  let s = '/** One layer of a shadow token, for Modifier.dropShadow, or innerShadow when [inset]. */\n';
  s += '@Immutable\ndata class DsShadow(val color: Color, val x: Dp, val y: Dp, val blur: Dp, val spread: Dp, val inset: Boolean)\n\nobject DsShadows {\n';
  for (const [token, layers] of Object.entries(shadows)) {
    s += `    /** ${flat[token].$description ?? token} */\n`;
    const list = layers.map((l) => `        DsShadow(${kotlinColor(l.name)}, x = ${l.x}.dp, y = ${l.y}.dp, blur = ${l.blur}.dp, spread = ${l.spread}.dp, inset = ${l.inset}),\n`).join('');
    s += `    fun ${camel(token.split('.'))}(${list ? '' : '@Suppress("UNUSED_PARAMETER") '}colors: DsColors): List<DsShadow> = ${list ? `listOf(\n${list}    )` : 'emptyList()'}\n`;
  }
  return s + '}\n';
}

// { token: { angle, stops: [{ position, name, colors: { theme: hex } }] } }. The stops line up across
// themes. A theme with no gradient draws the same stops fully clear.
export function gradientLayers(flats) {
  const themes = Object.keys(flats);
  const out = {};
  for (const token of ofType(flats[themes[0]], 'gradient')) {
    const each = themes.map((t) => gradientOf(flats[t], token));
    const drawn = each.filter((g) => g.stops.length);
    const [first = each[0]] = drawn;
    const same = (g) => g.angle === first.angle && g.stops.length === first.stops.length && g.stops.every((s, i) => s.position === first.stops[i].position);
    if (!drawn.every(same)) throw new Error(`${token}: the stops, their positions and the angle must be the same in every theme; change only the colours`);
    out[token] = {
      angle: first.angle,
      stops: first.stops.map((s, i) => ({ position: s.position, name: `color.${token}.stop-${i + 1}`, colors: Object.fromEntries(themes.map((t, k) => [t, each[k].stops.length ? hexOf(each[k].stops[i].color) : `${hexOf(s.color).slice(0, 7)}00`])) })),
    };
  }
  return out;
}

export function swiftGradients(flat, gradients) {
  if (!Object.keys(gradients).length) return '';
  let s = `/// A linear gradient token. \`angle\` is the CSS angle: 0 points up, 90 right, 180 down.
public struct DSGradient: Sendable {
    public let stops: [Gradient.Stop]
    public let angle: Double

    public init(stops: [Gradient.Stop], angle: Double) {
        self.stops = stops
        self.angle = angle
    }

    /// The gradient as CSS draws it in a box of this size. With no stops there is nothing to draw.
    public func linear(in size: CGSize) -> LinearGradient {
        let turn = angle * Double.pi / 180
        let width = Double(max(size.width, 1)), height = Double(max(size.height, 1))
        let half = (abs(width * sin(turn)) + abs(height * cos(turn))) / 2
        let dx = sin(turn) * half / width, dy = -cos(turn) * half / height
        return LinearGradient(stops: stops, startPoint: UnitPoint(x: 0.5 - dx, y: 0.5 - dy), endPoint: UnitPoint(x: 0.5 + dx, y: 0.5 + dy))
    }
}

public enum DSGradients {
`;
  for (const [token, { angle, stops }] of Object.entries(gradients)) {
    s += `    /// ${flat[token].$description ?? token}\n    public static var ${camel(token.split('.'))}: DSGradient {\n`;
    s += `        DSGradient(stops: [${stops.length ? `\n${stops.map((x) => `            Gradient.Stop(color: ${swiftColor(x.name)}, location: ${x.position}),\n`).join('')}        ` : ''}], angle: ${angle})\n    }\n`;
  }
  return s + '}\n';
}

export function kotlinGradients(flat, gradients) {
  if (!Object.keys(gradients).length) return '';
  let s = `@Immutable
data class DsGradientStop(val position: Float, val color: Color)

/** A linear gradient token. [angle] is the CSS angle: 0 points up, 90 right, 180 down. */
@Immutable
data class DsGradient(val stops: List<DsGradientStop>, val angle: Float) {
    /** The gradient as CSS draws it, sized to what it fills. Null when there is nothing to draw. */
    fun brush(): Brush? = if (stops.isEmpty()) null else object : ShaderBrush() {
        override fun createShader(size: Size): Shader {
            val turn = Math.toRadians(angle.toDouble())
            val half = (abs(size.width * sin(turn)) + abs(size.height * cos(turn))) / 2
            val reach = Offset((sin(turn) * half).toFloat(), (-cos(turn) * half).toFloat())
            val center = Offset(size.width / 2, size.height / 2)
            return LinearGradientShader(center - reach, center + reach, stops.map { it.color }, stops.map { it.position })
        }
    }
}

object DsGradients {
`;
  for (const [token, { angle, stops }] of Object.entries(gradients)) {
    const list = stops.map((x) => `        DsGradientStop(${float(x.position)}, ${kotlinColor(x.name)}),\n`).join('');
    s += `    /** ${flat[token].$description ?? token} */\n`;
    s += `    fun ${camel(token.split('.'))}(${list ? '' : '@Suppress("UNUSED_PARAMETER") '}colors: DsColors): DsGradient = DsGradient(${list ? `listOf(\n${list}    )` : 'emptyList()'}, ${float(angle)})\n`;
  }
  return s + '}\n';
}

// Members of DSTokens / DsMotion for every number, duration, easing and transition token.
export function swiftMotion(flat) {
  const line = (name, type, value) => `    public static let ${camel(name.split('.'))}: ${type} = ${value}\n`;
  return ofType(flat, 'number', 'duration', 'cubicBezier', 'transition').map((name) => {
    const v = resolve(flat, name);
    switch (flat[name].$type) {
      case 'number': return line(name, 'Double', v);
      case 'duration': return line(name, 'TimeInterval', ms(v) / 1000);
      case 'cubicBezier': return line(name, 'UnitCurve', `.bezier(startControlPoint: UnitPoint(x: ${v[0]}, y: ${v[1]}), endControlPoint: UnitPoint(x: ${v[2]}, y: ${v[3]}))`);
      default: return line(name, 'Animation', `.timingCurve(${v.timingFunction.join(', ')}, duration: ${ms(v.duration) / 1000})${ms(v.delay ?? '0ms') ? `.delay(${ms(v.delay) / 1000})` : ''}`);
    }
  }).join('');
}

export function kotlinMotion(flat) {
  const numbers = ofType(flat, 'number');
  const motion = ofType(flat, 'duration', 'cubicBezier', 'transition');
  let s = '';
  if (numbers.length) s += `object DsNumbers {\n${numbers.map((n) => `    const val ${camel(n.split('.'))}: Float = ${float(resolve(flat, n))}\n`).join('')}}\n\n`;
  if (!motion.length) return s;
  s += '/** A motion token: `animateColorAsState(color, m.spec())`. */\n@Immutable\ndata class DsTransition(val durationMillis: Int, val delayMillis: Int, val easing: Easing) {\n';
  s += '    fun <T> spec(): TweenSpec<T> = tween(durationMillis, delayMillis, easing)\n}\n\nobject DsMotion {\n';
  for (const name of motion) {
    const v = resolve(flat, name);
    const curve = (c) => `CubicBezierEasing(${c.map(float).join(', ')})`;
    const [type, value] = {
      duration: () => ['Int', Math.round(ms(v))],
      cubicBezier: () => ['Easing', curve(v)],
      transition: () => ['DsTransition', `DsTransition(${Math.round(ms(v.duration))}, ${Math.round(ms(v.delay ?? '0ms'))}, ${curve(v.timingFunction)})`],
    }[flat[name].$type]();
    s += `    val ${camel(name.split('.'))}: ${type} = ${value}\n`;
  }
  return s + '}\n';
}

// ---- bindings -----------------------------------------------------------------------------

const SWIFT = {
  color: ['Color', swiftColor],
  dimension: ['CGFloat', (t) => `DSTokens.${camel(t.split('.'))}`],
  typography: ['Font', (t) => `.ds${pascal(t.split('.').slice(1).join('-'))}`],
  shadow: ['[DSShadow]', (t) => `DSShadows.${camel(t.split('.'))}`],
  gradient: ['DSGradient', (t) => `DSGradients.${camel(t.split('.'))}`],
  number: ['Double', (t) => `DSTokens.${camel(t.split('.'))}`],
  duration: ['TimeInterval', (t) => `DSTokens.${camel(t.split('.'))}`],
  transition: ['Animation', (t) => `DSTokens.${camel(t.split('.'))}`],
};
const KOTLIN = {
  color: ['Color', kotlinColor],
  dimension: ['Dp', (t) => `DsDimens.${camel(t.split('.'))}`],
  typography: ['TextStyle', (t) => `DsTypography.${camel(t.split('.').slice(1))}`],
  shadow: ['List<DsShadow>', (t) => `DsShadows.${camel(t.split('.'))}(colors)`],
  gradient: ['DsGradient', (t) => `DsGradients.${camel(t.split('.'))}(colors)`],
  number: ['Float', (t) => `DsNumbers.${camel(t.split('.'))}`],
  duration: ['Int', (t) => `DsMotion.${camel(t.split('.'))}`],
  transition: ['DsTransition', (t) => `DsMotion.${camel(t.split('.'))}`],
};

// "token": "none", per type. No transition is no value at all: the change is instant.
const SWIFT_NONE = { color: 'Color.clear', dimension: '0', shadow: '[]', gradient: 'DSGradient(stops: [], angle: 0)', duration: '0', transition: 'nil' };
const KOTLIN_NONE = { color: 'Color.Transparent', dimension: 'Dp(0f)', shadow: 'emptyList()', gradient: 'DsGradient(emptyList(), 0f)', duration: '0', transition: 'null' };
const always = (cells, type) => cells.every((c) => c.token && !(c.token === NONE && type === 'transition'));

// Everything both languages need about a spec on one platform: its options and states, and per
// part x property the token for every combination.
function shape(spec, platform, flat) {
  const options = Object.entries(spec.options ?? {}).filter(([, o]) => o.values.length);
  const sets = stateSets(spec, platform);
  const dims = [...options.map(([name, o]) => ({ name, values: o.values })), ...(sets.length > 1 ? [{ name: 'state', values: sets.map(setName) }] : [])];
  const bindings = (spec.bindings ?? []).filter((b) => appliesTo(b, platform));
  const pairs = [...new Set(bindings.map((b) => `${b.part}|${b.property}`))].map((key) => {
    const [part, property] = key.split('|');
    const cells = optionCombos(Object.fromEntries(options)).flatMap((combo) => sets.map((set) => ({
      at: { ...combo, state: setName(set) },
      token: lookup(bindings, part, property, combo, set, { states: spec.states, platform })?.token ?? null,
    })));
    const token = cells.find((c) => c.token && c.token !== NONE)?.token;
    return { part, property, cells, type: token ? flat[token]?.$type : [PROPERTY_TYPES[property]].flat()[0] };
  });
  return { options, dims, pairs };
}

// The smallest decision that picks the token: a dimension that changes nothing is skipped, and
// values with the same answer share a branch. Returns a token (or null), or { dim, branches }.
function decide(cells, dims) {
  if (cells.every((c) => c.token === cells[0].token)) return cells[0].token;
  const [dim, ...rest] = dims;
  const branches = [];
  for (const value of dim.values) {
    const next = decide(cells.filter((c) => c.at[dim.name] === value), rest);
    const same = branches.find((b) => JSON.stringify(b.next) === JSON.stringify(next));
    same ? same.values.push(value) : branches.push({ values: [value], next });
  }
  return branches.length === 1 ? branches[0].next : { dim: dim.name, branches };
}

// An option or a value can be any word, so a keyword goes in backticks. No name starts with a digit
// in either language, so "2xl" becomes _2xl; Swift keeps "2xl" as the raw value.
const SWIFT_KEYWORDS = new Set('any as associatedtype break case catch class continue default defer deinit do else enum extension fallthrough false fileprivate for func guard if import in init inout internal is let nil operator precedencegroup private protocol public repeat rethrows return self static struct subscript super switch throw throws true try typealias var where while'.split(' '));
const KOTLIN_KEYWORDS = new Set('as break class continue do else false for fun if in interface is null object package return super this throw true try typealias typeof val var when while'.split(' '));
const named = (id, keywords) => (/^\d/.test(id) ? `_${id}` : keywords.has(id) ? `\`${id}\`` : id);
const swiftName = (v) => named(camel([v]), SWIFT_KEYWORDS);
// After a dot only these two still need the backticks.
const swiftMember = (v) => (['init', 'self'].includes(v) ? swiftName(v) : swiftName(v).replaceAll('`', ''));
const kotlinName = (v) => named(camel([v]), KOTLIN_KEYWORDS);
const kotlinEntry = (v) => named(pascal(v), KOTLIN_KEYWORDS);
const swiftCase = (v) => `${swiftName(v)}${/^\d/.test(v) ? ` = "${v}"` : ''}`;

export function swiftBindings(spec, flat) {
  const C = pascal(spec.component);
  const { options, dims, pairs } = shape(spec, 'ios', flat);
  const states = dims.find((d) => d.name === 'state')?.values;
  let s = `// Generated from specs/${spec.component}.bindings.json by build-tokens.mjs. Do not edit.\nimport SwiftUI\n\n`;
  for (const [opt, o] of options) s += `public enum DS${C}${pascal(opt)}: String, CaseIterable, Sendable {\n${o.values.map((v) => `    case ${swiftCase(v)}`).join('\n')}\n}\n\n`;
  if (states) s += `public enum DS${C}State: CaseIterable, Sendable {\n${states.map((v) => `    case ${swiftName(v)}`).join('\n')}\n}\n\n`;
  const params = dims.map((d) => `${swiftName(d.name)}: DS${C}${pascal(d.name)}`).join(', ');
  const skipped = [];
  s += `public enum DS${C}Tokens {\n`;
  for (const { part, property, cells, type } of pairs) {
    if (!SWIFT[type]) {
      skipped.push(`${part}.${property}`);
      continue;
    }
    const [swiftType, expr] = SWIFT[type];
    const value = (t) => (t === NONE ? SWIFT_NONE[type] : t ? expr(t) : 'nil');
    const write = (node, pad) => {
      if (node === null || typeof node === 'string') return `${pad}return ${value(node)}\n`;
      return `${pad}switch ${swiftName(node.dim)} {\n${node.branches.map((b) => {
        const head = `${pad}case ${b.values.map((v) => `.${swiftMember(v)}`).join(', ')}:`;
        return typeof b.next === 'object' && b.next ? `${head}\n${write(b.next, pad + '    ')}` : `${head} return ${value(b.next)}\n`;
      }).join('')}${pad}}\n`;
    };
    const ret = always(cells, type) ? swiftType : `${swiftType}?`;
    const fn = camel([part, property]);
    const tree = decide(cells, dims);
    if (!dims.length) s += `    public static var ${fn}: ${ret} { ${value(tree)} }\n`;
    else if (typeof tree === 'string') s += `    public static func ${fn}(${params}) -> ${ret} { ${value(tree)} }\n`;
    else s += `    public static func ${fn}(${params}) -> ${ret} {\n${write(tree, '        ')}    }\n`;
  }
  s += '}\n';
  if (skipped.length) s += `\n// Not emitted on iOS: ${skipped.join(', ')} (no native form for its $type).\n`;
  return s;
}

export function kotlinBindings(spec, flat, pkg) {
  const C = pascal(spec.component);
  const { options, dims, pairs } = shape(spec, 'android', flat);
  const states = dims.find((d) => d.name === 'state')?.values;
  let s = `// Generated from specs/${spec.component}.bindings.json by build-tokens.mjs. Do not edit.\n`;
  s += '// Every function takes the same options, so a component can pass what it has; some ignore a few.\n@file:Suppress("UNUSED_PARAMETER")\n\n';
  s += `package ${pkg}\n\nimport androidx.compose.ui.graphics.Color\nimport androidx.compose.ui.text.TextStyle\nimport androidx.compose.ui.unit.Dp\n\n`;
  for (const [opt, o] of options) s += `enum class Ds${C}${pascal(opt)} { ${o.values.map(kotlinEntry).join(', ')} }\n\n`;
  if (states) s += `enum class Ds${C}State { ${states.map(kotlinEntry).join(', ')} }\n\n`;
  const params = dims.map((d) => `${kotlinName(d.name)}: Ds${C}${pascal(d.name)}`);
  const skipped = [];
  s += `object Ds${C}Tokens {\n`;
  for (const { part, property, cells, type } of pairs) {
    if (!KOTLIN[type]) {
      skipped.push(`${part}.${property}`);
      continue;
    }
    const [kotlinType, expr] = KOTLIN[type];
    const write = (node, pad) => {
      if (node === null || typeof node === 'string') return node === NONE ? KOTLIN_NONE[type] : node ? expr(node) : 'null';
      return `when (${kotlinName(node.dim)}) {\n${node.branches.map((b) => `${pad}    ${b.values.map((v) => `Ds${C}${pascal(node.dim)}.${kotlinEntry(v)}`).join(', ')} -> ${write(b.next, pad + '    ')}\n`).join('')}${pad}}`;
    };
    const ret = always(cells, type) ? kotlinType : `${kotlinType}?`;
    const fn = camel([part, property]);
    const all = [...(['color', 'shadow', 'gradient'].includes(type) ? ['colors: DsColors'] : []), ...params];
    const body = write(decide(cells, dims), '    ');
    s += all.length ? `    fun ${fn}(${all.join(', ')}): ${ret} = ${body}\n` : `    val ${fn}: ${ret} get() = ${body}\n`;
  }
  s += '}\n';
  if (skipped.length) s += `\n// Not emitted on Android: ${skipped.join(', ')} (no native form for its $type).\n`;
  return s;
}
