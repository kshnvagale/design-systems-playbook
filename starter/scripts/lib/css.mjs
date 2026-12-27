// Enough of a CSS reader to ask what a hand-written stylesheet sets, nesting included. Rules inside
// @media, @supports, @layer and @container count; @keyframes, @font-face and @property do not.

export function cssRules(text) {
  const css = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [];
  const read = (at, selector, skip) => {
    const decls = [];
    let start = at;
    const take = (end) => {
      const m = css.slice(start, end).match(/^\s*([\w-]+)\s*:\s*([\s\S]+?)\s*$/);
      if (m && selector) decls.push([m[1].toLowerCase(), m[2]]);
    };
    for (let i = at; i <= css.length; i++) {
      const c = css[i];
      if (c === '"' || c === "'") i = Math.max(i, css.indexOf(c, i + 1));
      else if (c === ';') {
        take(i);
        start = i + 1;
      } else if (c === '{') {
        const head = css.slice(start, i).trim();
        const inner = head.startsWith('@') ? selector : selector ? (head.includes('&') ? head.replaceAll('&', selector) : `${selector} ${head}`) : head;
        i = read(i + 1, inner, skip || /^@(-\w+-)?(keyframes|font-face|property|page)\b/.test(head));
        start = i + 1;
      } else if (c === '}' || i === css.length) {
        take(i);
        if (decls.length && !skip) rules.push({ selector, decls });
        return i;
      }
    }
    return css.length;
  };
  for (let i = 0; i < css.length;) i = read(i, '', false) + 1;
  return rules;
}

// Split at a separator that is not inside brackets.
export function splitTop(s, isSeparator) {
  const out = [''];
  let depth = 0;
  for (const c of s) {
    if ('(['.includes(c)) depth++;
    if (')]'.includes(c)) depth--;
    if (depth === 0 && isSeparator(c)) out.push('');
    else out[out.length - 1] += c;
  }
  return out.map((x) => x.trim()).filter(Boolean);
}
