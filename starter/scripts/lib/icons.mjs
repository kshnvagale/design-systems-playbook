// Icons: a folder of SVGs in, one set of generated files per platform out (visual-language.md,
// "Iconography"). build-tokens.mjs calls this, so the token drift gate covers icons too.
//
//   icons/<name>.svg     lowercase words joined by hyphens: arrow-right.svg
//   icons/icons.json     optional: { "arrow-right": { "mirror": true } } flips an icon in
//                        right-to-left languages (i18n.md)
//
//   build/web/icons.ts                  paths as data, for the system's Icon component
//   build/ios/Icons.xcassets            template images, plus Image.dsIcon<Name>
//   build/android/DsIcons.kt            one ImageVector per icon
//
// An icon is one solid colour, set where it is used. Whatever has no equal on all three platforms
// (transforms, styles, gradients, masks, text) stops the build with the file's name: export the SVG
// again with shapes flattened. Dropping it would draw a different icon on each platform.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const pascal = (s) => s.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');
const num = (n) => +Number(n).toFixed(4);
const INHERITED = { fill: 'black', stroke: 'none', 'stroke-width': '1', 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter', 'fill-rule': 'nonzero' };
const IGNORED = ['xmlns', 'viewBox', 'width', 'height', 'id', 'version', 'role', 'aria-hidden', 'aria-label', 'focusable', 'clip-rule', 'stroke-miterlimit'];

// Every shape as path data, so each platform needs one drawing call.
const SHAPES = {
  path: (a) => a('d', true).replace(/\s+/g, ' '),
  line: (a) => `M${a('x1')} ${a('y1')}L${a('x2')} ${a('y2')}`,
  polyline: (a) => points(a),
  polygon: (a) => `${points(a)}Z`,
  circle: (a) => oval(a('cx'), a('cy'), a('r'), a('r')),
  ellipse: (a) => oval(a('cx'), a('cy'), a('rx'), a('ry')),
  rect: (a) => {
    const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((k) => a(k));
    const own = [a('rx', false, null), a('ry', false, null)];
    const rx = Math.min(own[0] ?? own[1] ?? 0, w / 2);
    const ry = Math.min(own[1] ?? own[0] ?? 0, h / 2);
    if (!rx || !ry) return `M${x} ${y}h${w}v${h}h${-w}Z`;
    const corner = (dx, dy) => `a${rx} ${ry} 0 0 1 ${dx} ${dy}`;
    return `M${num(x + rx)} ${y}h${num(w - 2 * rx)}${corner(rx, ry)}v${num(h - 2 * ry)}${corner(-rx, ry)}h${num(2 * rx - w)}${corner(-rx, -ry)}v${num(2 * ry - h)}${corner(rx, -ry)}Z`;
  },
};
const points = (a) => a('points', true).trim().split(/[\s,]+/).reduce((s, n, i) => s + (i === 0 ? 'M' : i % 2 ? ' ' : 'L') + num(n), '');
const oval = (cx, cy, rx, ry) => `M${num(cx - rx)} ${cy}a${rx} ${ry} 0 1 0 ${num(2 * rx)} 0a${rx} ${ry} 0 1 0 ${num(-2 * rx)} 0Z`;

export function parseIcon(svg, file) {
  const stop = (why) => { throw new Error(`icons/${file}: ${why}`); };
  const text = svg.replace(/<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE[^>]*>/gi, '').replace(/<(title|desc|metadata)\b[^>]*?(\/>|>[\s\S]*?<\/\1>)/g, '');
  const stack = [INHERITED];
  const paths = [];
  let size;
  for (const [, close, tag, body, selfClosed] of text.matchAll(/<(\/?)([\w:-]+)((?:\s+[\w:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g)) {
    if (close) {
      stack.pop();
      continue;
    }
    const attrs = Object.fromEntries([...body.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((m) => [m[1], m[2] ?? m[3]]));
    if (!['svg', 'g'].includes(tag) && !SHAPES[tag]) stop(`<${tag}> has no equal on every platform; export the icon as plain shapes`);
    const look = { ...stack.at(-1) };
    const geometry = {};
    for (const [k, v] of Object.entries(attrs)) {
      if (k in INHERITED) look[k] = v.trim();
      else if (/opacity$/.test(k) && Number(v) === 1) continue;
      else if (/opacity$/.test(k) || ['transform', 'style', 'class', 'mask', 'clip-path', 'filter', 'stroke-dasharray', 'stroke-dashoffset'].includes(k)) stop(`"${k}" on <${tag}> has no equal on every platform; flatten it when you export`);
      else if (SHAPES[tag]) geometry[k] = v;
      else if (!IGNORED.includes(k) && !/^(xmlns|data-)/.test(k)) stop(`"${k}" on <${tag}> is not supported`);
    }
    if (tag === 'svg') {
      const box = (attrs.viewBox ?? '').trim().split(/[\s,]+/).map(Number);
      if (box.length !== 4 || box.some(Number.isNaN) || box[0] || box[1] || !(box[2] > 0) || !(box[3] > 0)) stop('needs a viewBox that starts at 0 0, such as "0 0 24 24"');
      size = { width: box[2], height: box[3] };
    } else if (SHAPES[tag]) {
      const read = (key, raw, fallback = 0) => {
        const v = geometry[key];
        if (raw) return v?.trim() || stop(`<${tag}> has no ${key}`);
        if (v === undefined) return fallback;
        return Number.isFinite(Number(v)) ? num(v) : stop(`${key}="${v}" on <${tag}> is not a plain number`);
      };
      const fill = tag !== 'line' && look.fill !== 'none';
      const stroke = look.stroke !== 'none';
      // An export often carries an invisible square that marks the grid.
      if (fill || stroke) {
        const width = Number(look['stroke-width']);
        if (stroke && !Number.isFinite(width)) stop(`stroke-width="${look['stroke-width']}" is not a plain number`);
        paths.push({
          d: SHAPES[tag](read), fill, stroke, width: num(width), cap: look['stroke-linecap'], join: look['stroke-linejoin'], evenOdd: look['fill-rule'] === 'evenodd',
          colors: [...(fill ? [look.fill] : []), ...(stroke ? [look.stroke] : [])],
        });
      }
    }
    if (!selfClosed) stack.push(look);
  }
  if (!size) stop('is not an SVG');
  if (!paths.length) stop('draws nothing');
  const colors = [...new Set(paths.flatMap((p) => p.colors.map((c) => c.toLowerCase())))];
  if (colors.length > 1) stop(`uses ${colors.length} colours (${colors.join(', ')}); an icon is one colour, set where it is used`);
  return { ...size, paths: paths.map(({ colors: _, ...p }) => p) };
}

export function readIcons(dir) {
  const from = join(dir, 'icons');
  if (!existsSync(from)) return [];
  const extra = existsSync(join(from, 'icons.json')) ? JSON.parse(readFileSync(join(from, 'icons.json'), 'utf8')) : {};
  const icons = readdirSync(from).filter((f) => f.endsWith('.svg')).sort().map((file) => {
    const name = file.slice(0, -4);
    if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) throw new Error(`icons/${file}: name it in lowercase words joined by hyphens, starting with a letter`);
    return { name, mirror: extra[name]?.mirror === true, ...parseIcon(readFileSync(join(from, file), 'utf8'), file) };
  });
  for (const [i, a] of icons.entries()) for (const b of icons.slice(i + 1)) if (pascal(a.name) === pascal(b.name)) throw new Error(`icons: ${a.name} and ${b.name} get the same name in Swift and Kotlin`);
  for (const name of Object.keys(extra)) if (!icons.some((i) => i.name === name)) throw new Error(`icons/icons.json names "${name}", which has no SVG`);
  return icons;
}

const svgPaths = (icon, color) => icon.paths.map((p) => `<path d="${p.d}" fill="${p.fill ? color : 'none'}"${p.evenOdd ? ' fill-rule="evenodd"' : ''}${p.stroke ? ` stroke="${color}" stroke-width="${p.width}" stroke-linecap="${p.cap}" stroke-linejoin="${p.join}"` : ''}/>`).join('');

export function iconFiles(dir) {
  const icons = readIcons(dir);
  const files = {};
  const json = (o) => JSON.stringify(o, null, 2) + '\n';
  const info = { author: 'build-tokens', version: 1 };
  // Always there, because Package.swift names it as a resource.
  files['ios/Icons.xcassets/Contents.json'] = json({ info });
  if (!icons.length) return files;

  // ---- web: React attribute names, so a component spreads each one onto a <path>.
  const web = Object.fromEntries(icons.map((i) => [i.name, {
    viewBox: `0 0 ${i.width} ${i.height}`,
    mirror: i.mirror,
    paths: i.paths.map((p) => ({ d: p.d, fill: p.fill ? 'currentColor' : 'none', ...(p.evenOdd ? { fillRule: 'evenodd' } : {}), ...(p.stroke ? { stroke: 'currentColor', strokeWidth: p.width, strokeLinecap: p.cap, strokeLinejoin: p.join } : {}) })),
  }]));
  files['web/icons.ts'] = `// Generated from icons/*.svg by build-tokens.mjs. Do not edit.
export type IconName = ${icons.map((i) => `'${i.name}'`).join(' | ')};
export interface IconPath { d: string; fill: string; fillRule?: 'evenodd'; stroke?: string; strokeWidth?: number; strokeLinecap?: 'butt' | 'round' | 'square'; strokeLinejoin?: 'miter' | 'round' | 'bevel' }
export interface IconData { viewBox: string; /** Flip it in right-to-left languages. */ mirror: boolean; paths: IconPath[] }
export const icons: Record<IconName, IconData> = ${JSON.stringify(web, null, 2)};
`;

  // ---- iOS
  let swift = '// Generated from icons/*.svg by build-tokens.mjs. Do not edit.\nimport SwiftUI\n\npublic extension Image {\n';
  for (const i of icons) {
    const set = `ios/Icons.xcassets/icon-${i.name}.imageset`;
    files[`${set}/${i.name}.svg`] = `<svg xmlns="http://www.w3.org/2000/svg" width="${i.width}" height="${i.height}" viewBox="0 0 ${i.width} ${i.height}">${svgPaths(i, '#000000')}</svg>\n`;
    files[`${set}/Contents.json`] = json({ images: [{ filename: `${i.name}.svg`, idiom: 'universal', ...(i.mirror ? { 'language-direction': 'left-to-right' } : {}) }], info, properties: { 'preserves-vector-representation': true, 'template-rendering-intent': 'template' } });
    swift += `    static var dsIcon${pascal(i.name)}: Image { Image("icon-${i.name}", bundle: .module) }\n`;
  }
  files['ios/DSIcons.swift'] = `${swift}}\n`;
  return files;
}

export function kotlinIcons(dir, pkg) {
  const icons = readIcons(dir);
  if (!icons.length) return {};
  const cap = (s) => `Stroke${s === 'square' ? 'Cap.Square' : s === 'round' ? 'Cap.Round' : 'Cap.Butt'}`;
  const join_ = (s) => `Stroke${s === 'round' ? 'Join.Round' : s === 'bevel' ? 'Join.Bevel' : 'Join.Miter'}`;
  let s = `// Generated from icons/*.svg by build-tokens.mjs. Do not edit.\npackage ${pkg}\n\n`;
  s += ['Color', 'PathFillType', 'SolidColor', 'StrokeCap', 'StrokeJoin', 'vector.ImageVector', 'vector.addPathNodes'].map((i) => `import androidx.compose.ui.graphics.${i}\n`).join('');
  s += 'import androidx.compose.ui.unit.dp\n\n/** Every icon, in black: tint it with the text colour it sits beside. */\nobject DsIcons {\n';
  for (const i of icons) {
    s += `    val ${pascal(i.name)}: ImageVector by lazy {\n        icon("${i.name}", ${i.width}f, ${i.height}f, mirror = ${i.mirror}) {\n`;
    for (const p of i.paths) {
      const args = [`addPathNodes("${p.d}")`];
      if (p.evenOdd) args.push('pathFillType = PathFillType.EvenOdd');
      if (p.fill) args.push('fill = ink');
      if (p.stroke) args.push('stroke = ink', `strokeLineWidth = ${p.width}f`, `strokeLineCap = ${cap(p.cap)}`, `strokeLineJoin = ${join_(p.join)}`);
      s += `            addPath(${args.join(', ')})\n`;
    }
    s += '        }\n    }\n';
  }
  s += `
    private val ink = SolidColor(Color.Black)

    private fun icon(name: String, width: Float, height: Float, mirror: Boolean, draw: ImageVector.Builder.() -> Unit): ImageVector =
        ImageVector.Builder(name = name, defaultWidth = width.dp, defaultHeight = height.dp, viewportWidth = width, viewportHeight = height, autoMirror = mirror).apply(draw).build()
}
`;
  return { 'android/DsIcons.kt': s.replace(/^import .*PathFillType\n/m, (l) => (s.includes('PathFillType.EvenOdd') ? l : '')) };
}
