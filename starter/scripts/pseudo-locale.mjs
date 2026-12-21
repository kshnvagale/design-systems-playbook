#!/usr/bin/env node
// Pseudo-localize a message catalog so layout breaks show up before translation does.
// Only for systems that opted in to localization in discovery (references/i18n.md).
//
//   node scripts/pseudo-locale.mjs messages/en.json --locale en-XA > messages/en-XA.json
//   node scripts/pseudo-locale.mjs messages/en.json --locale ar-XB > messages/ar-XB.json
//
// en-XA  accents every letter, brackets the string, and pads it to the expansion the W3C cites
//        from IBM for translations out of English (short strings grow most). Brackets expose
//        concatenation: a sentence built from pieces shows several bracket pairs.
// ar-XB  reverses the text so it reads right to left. Render it with dir="rtl" on the root.
// Same names as Android's built-in pseudolocales, so web and native test the same thing.
// ICU placeholders ({name}, {count, plural, ...}) and tags (<b>…</b>) are kept intact.

import { readFileSync } from 'node:fs';

const ACCENTS = { a: 'á', b: 'ƀ', c: 'ç', d: 'ð', e: 'é', f: 'ƒ', g: 'ĝ', h: 'ĥ', i: 'í', j: 'ĵ', k: 'ķ', l: 'ļ', m: 'ɱ', n: 'ñ', o: 'ó', p: 'þ', q: 'ǫ', r: 'ŕ', s: 'š', t: 'ţ', u: 'ú', v: 'ṽ', w: 'ŵ', x: 'ẋ', y: 'ý', z: 'ž',
  A: 'Á', B: 'Ɓ', C: 'Ç', D: 'Ð', E: 'É', F: 'Ƒ', G: 'Ĝ', H: 'Ĥ', I: 'Í', J: 'Ĵ', K: 'Ķ', L: 'Ļ', M: 'Ṁ', N: 'Ñ', O: 'Ó', P: 'Þ', Q: 'Ǫ', R: 'Ŕ', S: 'Š', T: 'Ţ', U: 'Ú', V: 'Ṽ', W: 'Ŵ', X: 'Ẋ', Y: 'Ý', Z: 'Ž' };

// Lower bound of each row of the IBM table quoted at w3.org/International/articles/article-text-size
// (the 51-70 row is out of sequence in the source, so it is folded into "over 50").
export function expansionFactor(len) {
  if (len <= 10) return 2.0;
  if (len <= 20) return 1.8;
  if (len <= 30) return 1.6;
  if (len <= 50) return 1.4;
  return 1.3;
}

// Split into text and protected spans: ICU arguments (balanced braces) and tags.
function segments(s) {
  const out = [];
  let i = 0;
  let buf = '';
  while (i < s.length) {
    if (s[i] === '{') {
      let depth = 0;
      let j = i;
      for (; j < s.length; j++) {
        if (s[j] === '{') depth++;
        else if (s[j] === '}' && --depth === 0) break;
      }
      if (buf) out.push({ text: buf }), (buf = '');
      out.push({ keep: s.slice(i, j + 1) });
      i = j + 1;
    } else if (s[i] === '<') {
      const j = s.indexOf('>', i);
      if (j < 0) { buf += s[i++]; continue; }
      if (buf) out.push({ text: buf }), (buf = '');
      out.push({ keep: s.slice(i, j + 1) });
      i = j + 1;
    } else buf += s[i++];
  }
  if (buf) out.push({ text: buf });
  return out;
}

export function enXA(s) {
  const parts = segments(s);
  const visible = parts.reduce((n, p) => n + (p.text?.length ?? 0), 0);
  const body = parts.map((p) => p.keep ?? [...p.text].map((c) => ACCENTS[c] ?? c).join('')).join('');
  const pad = Math.max(0, Math.round(visible * expansionFactor(visible)) - visible);
  const filler = 'one two three four five six seven eight nine ten '.repeat(Math.ceil(pad / 40) + 1).slice(0, pad).trimEnd();
  return `[${body}${filler ? ' ' + filler : ''}]`;
}

export function arXB(s) {
  const parts = segments(s);
  return parts.map((p) => p.keep ?? [...p.text].reverse().join('')).reverse().join('');
}

export function pseudo(catalog, locale) {
  const fn = locale === 'ar-XB' ? arXB : enXA;
  const walk = (v) => (typeof v === 'string' ? fn(v) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v);
  return walk(catalog);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv[2];
  const li = process.argv.indexOf('--locale');
  const locale = li > 0 ? process.argv[li + 1] : 'en-XA';
  if (!file || !['en-XA', 'ar-XB'].includes(locale)) {
    console.error('usage: pseudo-locale.mjs <messages.json> --locale en-XA|ar-XB');
    process.exit(2);
  }
  process.stdout.write(JSON.stringify(pseudo(JSON.parse(readFileSync(file, 'utf8')), locale), null, 2) + '\n');
}
