#!/usr/bin/env node
// One portable copy of a local page: its stylesheets, scripts and images move inside the file, so
// it opens from an email, a chat or an artifact that serves a single file.
//
//   node scripts/inline-html.mjs <page.html> <out.html> [--fonts]
//
// Fonts stay out unless you pass --fonts: a font file inside a shared page is a copy of the font,
// and many licences do not allow that. The ones left out are listed, and the text falls back to the
// next family. Everything still pointing outside the file is listed too, never hidden.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf' };
const FONT = /\.(woff2?|ttf|otf)$/i;

export function inlineHtml(path, { fonts = false } = {}) {
  const left = { fonts: new Set(), outside: new Set() };
  const local = (ref, from) => {
    if (/^(data:|blob:|#)/i.test(ref)) return null;
    const file = resolve(dirname(from), decodeURIComponent(ref.replace(/[?#].*$/, '')));
    if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(ref) || !existsSync(file)) {
      left.outside.add(ref);
      return null;
    }
    return file;
  };
  const data = (file) => `data:${MIME[extname(file).toLowerCase()] ?? 'application/octet-stream'};base64,${readFileSync(file).toString('base64')}`;
  const css = (text, from) => text
    .replace(/@import\s+(?:url\()?\s*["']?([^"')\s;]+)["']?\s*\)?\s*([^;]*);/g, (whole, ref, media) => {
      const file = local(ref, from);
      if (!file) return whole;
      const body = css(readFileSync(file, 'utf8'), file);
      return media.trim() ? `@media ${media.trim()} {\n${body}\n}` : body;
    })
    .replace(/url\(\s*["']?([^"')]+)["']?\s*\)/g, (whole, ref) => {
      const file = local(ref, from);
      if (!file) return whole;
      if (FONT.test(file) && !fonts) {
        left.fonts.add(ref);
        return 'url("data:,")'; // an empty font fails to load, so the next family is used
      }
      return `url("${data(file)}")`;
    });
  const attr = (tag, name) => tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))?.slice(1).find((v) => v !== undefined);
  const strip = (tag, ...names) => names.reduce((t, n) => t.replace(new RegExp(`\\s${n}\\s*=\\s*("[^"]*"|'[^']*'|[^\\s>]+)`, 'i'), ''), tag);

  const html = readFileSync(path, 'utf8')
    .replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_, open, body, close) => open + css(body, path) + close)
    .replace(/<link\b[^>]*>/gi, (tag) => {
      const href = attr(tag, 'href');
      const rel = attr(tag, 'rel') ?? '';
      if (!href) return tag;
      if (/\bpreload\b/i.test(rel)) return FONT.test(href) && !fonts ? '' : tag;
      const file = local(href, path);
      if (!file) return tag;
      if (/\bicon\b/i.test(rel)) return tag.replace(href, data(file));
      if (!/\bstylesheet\b/i.test(rel)) return tag;
      const media = attr(tag, 'media');
      return `<style${media ? ` media="${media}"` : ''}>\n${css(readFileSync(file, 'utf8'), file).replaceAll('</style', '<\\/style')}\n</style>`;
    })
    .replace(/(<script\b[^>]*>)([\s\S]*?)<\/script>/gi, (whole, open) => {
      const src = attr(open, 'src');
      const file = src && local(src, path);
      if (!file) return whole;
      const code = readFileSync(file, 'utf8');
      // An inline module cannot resolve a relative import. Bundle it first (npx esbuild --bundle).
      for (const m of code.matchAll(/^\s*(?:import|export)\b[^'"\n]*?from\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]/gm)) left.outside.add(`${src} imports ${m[1] ?? m[2]}`);
      // Inline scripts ignore `defer`; a module script waits for the page the same way.
      const tag = strip(open, 'src').replace(/\sdefer\b/i, attr(open, 'type') ? '' : ' type="module"');
      return `${tag}\n${code.replaceAll('</script', '<\\/script')}\n</script>`;
    })
    .replace(/<img\b[^>]*>/gi, (tag) => {
      const src = attr(tag, 'src');
      const file = src && local(src, path);
      for (const part of (attr(tag, 'srcset') ?? '').split(',').map((p) => p.trim().split(/\s+/)[0]).filter(Boolean)) if (!file) left.outside.add(part);
      return file ? strip(tag, 'srcset').replace(src, () => data(file)) : tag;
    });
  return { html, fonts: [...left.fonts], outside: [...left.outside] };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [from, to, ...flags] = process.argv.slice(2);
  if (!from || !to || flags.some((f) => f !== '--fonts') || resolve(from) === resolve(to)) {
    console.error('usage: inline-html.mjs <page.html> <out.html> [--fonts]');
    process.exit(2);
  }
  const { html, fonts, outside } = inlineHtml(resolve(from), { fonts: flags.includes('--fonts') });
  writeFileSync(to, html);
  console.log(`wrote ${to} (${Math.round(html.length / 1024)} KB)`);
  if (fonts.length) console.log(`fonts left out, so the text falls back: ${fonts.join(', ')}. Pass --fonts only if their licence allows sharing the file.`);
  if (outside.length) console.log(`still outside the file:\n  ${outside.join('\n  ')}`);
}
