#!/usr/bin/env node
// Deterministic token build: one DTCG source, every platform output, one command.
//
//   node scripts/build-tokens.mjs <system-dir>           write <system-dir>/build/
//   node scripts/build-tokens.mjs <system-dir> --check   rebuild in memory, fail on any diff
//
// Reads the DTCG 2025.10 resolver in tokens/. Builds every shipped context; testOnly contexts
// (the throwaway second brand) are left out.
//
// Platforms: registry/registry.json `system.platforms` lists what to emit, e.g. ["web"]; absent means
// all three. `system.androidPackage` is the Kotlin package. A build deletes files in build/ that it no
// longer generates, so dropping a platform removes its output.
//
// Outputs (semantic tokens only; primitives stay unreachable):
//   build/web/components/<id>.css            binding code per component, from specs/*.bindings.json
//   build/web/tokens.css                     custom properties, default context on :root,
//                                            other contexts under [data-<modifier>="<context>"]
//   build/ios/Colors.xcassets/*.colorset     light/dark (and high-contrast, if declared) appearances
//   build/ios/DSTokens.swift                 Color accessors, Font roles on Dynamic Type, dimensions
//   build/android/DsTokens.kt                DsColors per context, dimensions, DsTypography (sp), DsTheme
//   build/ios/DS<Component>Tokens.swift      binding code per component (native-code.mjs)
//   build/android/Ds<Component>Tokens.kt     binding code per component
//   build/resolved/<context>.json            flat resolved values, for Figma sync, docs and agents

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync, rmSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { loadTokens, contextsOf, contextLabel, resolve, hexOf, px, readJson } from './lib/tokens.mjs';
import { bindingsCss } from './lib/bindings-css.mjs';
import { swiftTypography, swiftLineSpacing, kotlinTypography, swiftBindings, kotlinBindings } from './lib/native-code.mjs';

const PLATFORMS = ['web', 'ios', 'android'];
const KOTLIN_PACKAGE = 'com.brand.ds.tokens'; // placeholder, used until system.androidPackage is set

const REM_CATEGORIES = ['space', 'font.size']; // tokens.md: text-related spacing and font size scale with the user
const BASE_PX = 16;

const camel = (parts) => parts.map((p, i) => p.split('-').map((s, j) => (i === 0 && j === 0 ? s : s[0].toUpperCase() + s.slice(1))).join('')).join('');

function cssValue(name, type, value) {
  switch (type) {
    case 'color':
      return hexOf(value);
    case 'dimension': {
      const n = px(value);
      const rem = REM_CATEGORIES.some((c) => name === c || name.startsWith(c + '.'));
      return n === 0 ? '0' : rem ? `${+(n / BASE_PX).toFixed(4)}rem` : `${n}px`;
    }
    case 'fontFamily':
      return (Array.isArray(value) ? value : [value]).map((f) => (/\s/.test(f) ? `"${f}"` : f)).join(', ');
    case 'fontWeight':
    case 'number':
      return String(value);
    case 'duration':
      return typeof value === 'object' ? `${value.value}${value.unit}` : String(value);
    case 'shadow': {
      const list = Array.isArray(value) ? value : [value];
      if (list.length === 0) return 'none';
      return list
        .map((s) => `${s.inset ? 'inset ' : ''}${px(s.offsetX)}px ${px(s.offsetY)}px ${px(s.blur)}px ${px(s.spread ?? 0)}px ${hexOf(s.color)}`)
        .join(', ');
    }
    default:
      return null; // composites are expanded by the caller
  }
}

function cssDeclarations(flat) {
  const lines = [];
  for (const name of Object.keys(flat).sort()) {
    const tok = flat[name];
    if (tok.tier !== 'semantic') continue;
    const value = resolve(flat, name);
    const varName = `--ds-${name.replaceAll('.', '-')}`;
    if (tok.$type === 'typography') {
      lines.push(`${varName}-font-family: ${cssValue(name, 'fontFamily', value.fontFamily)};`);
      lines.push(`${varName}-font-size: ${cssValue('font.size', 'dimension', value.fontSize)};`);
      lines.push(`${varName}-font-weight: ${value.fontWeight};`);
      lines.push(`${varName}-line-height: ${value.lineHeight};`);
      continue;
    }
    const v = cssValue(name, tok.$type, value);
    if (v === null) throw new Error(`No CSS emitter for $type ${tok.$type} (${name})`);
    lines.push(`${varName}: ${v};`);
  }
  return lines;
}

// Which platforms this system ships, from the registry.
function targets(dir) {
  const p = join(dir, 'registry', 'registry.json');
  const system = (existsSync(p) && readJson(p).system) || {};
  const platforms = system.platforms ?? PLATFORMS;
  if (!Array.isArray(platforms) || !platforms.length) throw new Error('registry system.platforms must be a non-empty list');
  for (const x of platforms) if (!PLATFORMS.includes(x)) throw new Error(`registry system.platforms: "${x}" is not one of ${PLATFORMS.join(', ')}`);
  return { platforms, kotlinPackage: system.androidPackage ?? KOTLIN_PACKAGE };
}

export function build(dir) {
  const { platforms, kotlinPackage } = targets(dir);
  const { manifest, combos } = contextsOf(dir, { shipped: true }); // testOnly contexts (the second brand) are gated, never shipped
  const files = {};
  const header = '/* Generated by build-tokens.mjs. Do not edit; change tokens/*.json and rebuild. */\n';
  const defaults = Object.fromEntries(Object.entries(manifest.modifiers ?? {}).map(([m, s]) => [m, s.default]));
  const byContext = Object.fromEntries(combos.map((sel) => [contextLabel(sel), { sel, flat: loadTokens(dir, sel) }]));
  const defaultLabel = contextLabel(defaults);
  const base = cssDeclarations(byContext[defaultLabel].flat);

  // ---- web
  let css = header + ':root {\n' + base.map((l) => '  ' + l).join('\n') + '\n}\n';
  for (const [label, { sel }] of Object.entries(byContext)) {
    if (label === defaultLabel) continue;
    const decls = cssDeclarations(byContext[label].flat).filter((l) => !base.includes(l));
    if (!decls.length) continue;
    const selector = Object.entries(sel)
      .filter(([m, c]) => c !== defaults[m])
      .map(([m, c]) => `[data-${m}="${c}"]`)
      .join('');
    css += `\n${selector} {\n` + decls.map((l) => '  ' + l).join('\n') + '\n}\n';
    if (sel.theme === 'dark' && Object.keys(sel).length === 1) {
      css += `\n@media (prefers-color-scheme: dark) {\n  :root:not([data-theme]) {\n` + decls.map((l) => '    ' + l).join('\n') + '\n  }\n}\n';
    }
  }
  files['web/tokens.css'] = css;

  // ---- web binding code: one stylesheet per component, from specs/*.bindings.json
  const specsDir = join(dir, 'specs');
  if (existsSync(specsDir)) {
    for (const f of readdirSync(specsDir).filter((f) => f.endsWith('.bindings.json')).sort()) {
      const spec = readJson(join(specsDir, f));
      files[`web/components/${spec.component}.css`] = bindingsCss(spec);
    }
  }

  // ---- resolved JSON per context
  for (const [label, { flat }] of Object.entries(byContext)) {
    const out = {};
    for (const name of Object.keys(flat).sort()) {
      if (flat[name].tier !== 'semantic') continue;
      const v = resolve(flat, name);
      out[name] = flat[name].$type === 'color' ? hexOf(v) : v;
    }
    files[`resolved/${label}.json`] = JSON.stringify(out, null, 2) + '\n';
  }

  // ---- iOS: one colorset per semantic color, appearances from theme contexts
  const theme = manifest.modifiers?.theme;
  const appearance = { light: null, dark: 'dark', lightHighContrast: 'contrast', darkHighContrast: 'dark+contrast' };
  const flatDefault = byContext[defaultLabel].flat;
  const colorNames = Object.keys(flatDefault).filter((n) => flatDefault[n].tier === 'semantic' && flatDefault[n].$type === 'color').sort();
  for (const name of colorNames) {
    const asset = name.replace(/^color\./, '').replaceAll('.', '-');
    const colors = [];
    for (const ctx of Object.keys(theme?.contexts ?? { light: [] })) {
      if (!(ctx in appearance)) continue;
      const label = contextLabel({ ...defaults, theme: ctx });
      const [r, g, b, a = 'ff'] = hexOf(resolve(byContext[label].flat, name)).slice(1).match(/../g);
      const alpha = (parseInt(a, 16) / 255).toFixed(3);
      const entry = { idiom: 'universal', color: { 'color-space': 'srgb', components: { red: `0x${r.toUpperCase()}`, green: `0x${g.toUpperCase()}`, blue: `0x${b.toUpperCase()}`, alpha } } };
      const app = appearance[ctx];
      if (app) {
        entry.appearances = [];
        if (app.includes('dark')) entry.appearances.push({ appearance: 'luminosity', value: 'dark' });
        if (app.includes('contrast')) entry.appearances.push({ appearance: 'contrast', value: 'high' });
      }
      colors.push(entry);
    }
    files[`ios/Colors.xcassets/${asset}.colorset/Contents.json`] = JSON.stringify({ colors, info: { author: 'build-tokens', version: 1 } }, null, 2) + '\n';
  }
  files['ios/Colors.xcassets/Contents.json'] = JSON.stringify({ info: { author: 'build-tokens', version: 1 } }, null, 2) + '\n';

  const dims = Object.keys(flatDefault).filter((n) => flatDefault[n].tier === 'semantic' && flatDefault[n].$type === 'dimension').sort();
  let swift = '// Generated by build-tokens.mjs. Do not edit.\nimport SwiftUI\n\n';
  swift += 'public extension ShapeStyle where Self == Color {\n';
  for (const name of colorNames) {
    const asset = name.replace(/^color\./, '').replaceAll('.', '-');
    const pascal = asset.split('-').map((s) => s[0].toUpperCase() + s.slice(1)).join('');
    swift += `    static var ds${pascal}: Color { Color("${asset}", bundle: .module) }\n`;
  }
  swift += '}\n\n' + swiftTypography(flatDefault) + '\npublic enum DSTokens {\n';
  for (const name of dims) swift += `    public static let ${camel(name.split('.'))}: CGFloat = ${px(resolve(flatDefault, name))}\n`;
  swift += swiftLineSpacing(flatDefault);
  swift += '}\n';
  files['ios/DSTokens.swift'] = swift;

  // ---- Android: DsColors per theme context, dimensions as dp
  let kt = `// Generated by build-tokens.mjs. Do not edit.\npackage ${kotlinPackage}\n\n`;
  kt += [
    'androidx.compose.foundation.isSystemInDarkTheme', 'androidx.compose.runtime.Composable', 'androidx.compose.runtime.CompositionLocalProvider',
    'androidx.compose.runtime.Immutable', 'androidx.compose.runtime.ReadOnlyComposable', 'androidx.compose.runtime.staticCompositionLocalOf',
    'androidx.compose.ui.graphics.Color', 'androidx.compose.ui.text.TextStyle', 'androidx.compose.ui.text.font.FontFamily',
    'androidx.compose.ui.text.font.FontWeight', 'androidx.compose.ui.unit.dp', 'androidx.compose.ui.unit.sp',
  ].map((i) => `import ${i}`).join('\n') + '\n\n';
  kt += '@Immutable\ndata class DsColors(\n';
  kt += colorNames.map((n) => `    val ${camel(n.replace(/^color\./, '').split('.'))}: Color,`).join('\n') + '\n)\n\n';
  for (const ctx of Object.keys(theme?.contexts ?? { light: [] })) {
    const label = contextLabel({ ...defaults, theme: ctx });
    kt += `val ${camel([ctx, 'ds', 'colors'])} = DsColors(\n`;
    kt += colorNames.map((n) => {
      const h = hexOf(resolve(byContext[label].flat, n)).slice(1).toUpperCase();
      return `    ${camel(n.replace(/^color\./, '').split('.'))} = Color(0x${h.length === 8 ? h.slice(6) + h.slice(0, 6) : 'FF' + h}),`;
    }).join('\n');
    kt += '\n)\n\n';
  }
  kt += 'object DsDimens {\n';
  for (const name of dims) kt += `    val ${camel(name.split('.'))} = ${px(resolve(flatDefault, name))}.dp\n`;
  kt += '}\n\n' + kotlinTypography(flatDefault);
  const themes = Object.keys(theme?.contexts ?? { light: [] });
  if (themes.includes('light') && themes.includes('dark')) {
    kt += '\nval LocalDsColors = staticCompositionLocalOf { lightDsColors }\n\n';
    kt += '/** Provides the system colors. The app sets the theme; components read DsTheme.colors. */\n';
    kt += '@Composable\nfun DsTheme(darkTheme: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {\n';
    kt += '    CompositionLocalProvider(LocalDsColors provides if (darkTheme) darkDsColors else lightDsColors, content = content)\n}\n\n';
    kt += 'object DsTheme {\n    val colors: DsColors\n        @Composable @ReadOnlyComposable get() = LocalDsColors.current\n}\n';
  }
  files['android/DsTokens.kt'] = kt;

  // ---- native binding code, one file per component per platform
  if (existsSync(join(dir, 'specs'))) {
    for (const f of readdirSync(join(dir, 'specs')).filter((f) => f.endsWith('.bindings.json')).sort()) {
      const spec = readJson(join(dir, 'specs', f));
      const C = spec.component.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');
      files[`ios/DS${C}Tokens.swift`] = swiftBindings(spec, flatDefault);
      files[`android/Ds${C}Tokens.kt`] = kotlinBindings(spec, flatDefault, kotlinPackage);
    }
  }

  return Object.fromEntries(Object.entries(files).filter(([rel]) => {
    const top = rel.split('/')[0];
    return !PLATFORMS.includes(top) || platforms.includes(top);
  }));
}

function listFiles(root, acc = []) {
  if (!existsSync(root)) return acc;
  for (const f of readdirSync(root)) {
    const p = join(root, f);
    statSync(p).isDirectory() ? listFiles(p, acc) : acc.push(p);
  }
  return acc;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2];
  if (!dir) {
    console.error('usage: build-tokens.mjs <system-dir> [--check]');
    process.exit(2);
  }
  const check = process.argv.includes('--check');
  let files;
  try {
    files = build(dir);
  } catch (err) {
    console.error(`token build failed: ${err.message}`);
    process.exit(1);
  }
  const outDir = join(dir, 'build');
  if (check) {
    const problems = [];
    for (const [rel, content] of Object.entries(files)) {
      const p = join(outDir, rel);
      if (!existsSync(p)) problems.push(`missing ${rel}`);
      else if (readFileSync(p, 'utf8') !== content) problems.push(`stale ${rel}`);
    }
    for (const p of listFiles(outDir)) if (!(relative(outDir, p) in files)) problems.push(`orphan ${relative(outDir, p)}`);
    if (problems.length) {
      console.error('token drift: generated output differs from a clean rebuild. Run tokens:build and commit.\n  ' + problems.join('\n  '));
      process.exit(1);
    }
    console.log(`tokens:check ok (${Object.keys(files).length} files match a clean rebuild)`);
  } else {
    for (const [rel, content] of Object.entries(files)) {
      const p = join(outDir, rel);
      mkdirSync(dirname(p), { recursive: true });
      writeFileSync(p, content);
    }
    for (const p of listFiles(outDir)) if (!(relative(outDir, p) in files)) rmSync(p);
    for (const p of PLATFORMS) if (!Object.keys(files).some((f) => f.startsWith(`${p}/`))) rmSync(join(outDir, p), { recursive: true, force: true });
    console.log(`wrote ${Object.keys(files).length} files to ${outDir}`);
  }
}
