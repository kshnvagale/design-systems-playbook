// % Page Coverage, after Razorpay Blade (references/governance.md):
//   system nodes / visible page nodes * 100
// A node counts as a system node if it, or an ancestor, carries data-ds-component.
// Every design system component must render that attribute on its root element.
// Runs in a browser: paste into DevTools, inject with Playwright (measure.mjs), or ship it as
// periodic instrumentation from each app.

export function pageCoverage(root = document.body, attr = 'data-ds-component') {
  const SKIP = new Set(['IMG', 'VIDEO', 'AUDIO', 'SOURCE', 'PICTURE', 'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'BR', 'svg', 'path', 'g']);
  let total = 0;
  let system = 0;
  const offenders = new Map();
  for (const el of root.querySelectorAll('*')) {
    if (SKIP.has(el.tagName) || el.closest('svg')) continue;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') continue;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) continue;
    const hasContent = el.children.length > 0 || (el.textContent ?? '').trim().length > 0 ||
      ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON', 'HR'].includes(el.tagName);
    if (!hasContent) continue;
    total++;
    if (el.closest(`[${attr}]`)) system++;
    else {
      const key = el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : '');
      offenders.set(key, (offenders.get(key) ?? 0) + 1);
    }
  }
  const top = [...offenders.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  return { coverage: total ? Math.round((system / total) * 1000) / 10 : 0, system, total, topNonSystem: top };
}

if (typeof window !== 'undefined') window.dsPageCoverage = pageCoverage;
