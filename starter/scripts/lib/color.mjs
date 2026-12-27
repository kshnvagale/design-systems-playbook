// Colour and alias helpers with no Node imports, so the build, the gates and a preview page in the
// browser run the same code (foundations-playground.md, "one generator, two callers").

const ALIAS = /^\{([^}]+)\}$/;

export function aliasTarget(value) {
  const m = typeof value === 'string' && value.match(ALIAS);
  return m ? m[1] : null;
}

export function aliasesIn(value, acc = []) {
  const t = aliasTarget(value);
  if (t) acc.push(t);
  else if (value && typeof value === 'object') for (const v of Object.values(value)) aliasesIn(v, acc);
  return acc;
}

export function hexOf(color) {
  if (typeof color === 'string') return normalizeHex(color);
  if (color?.hex) return normalizeHex(color.hex);
  if (color?.colorSpace === 'srgb' && Array.isArray(color.components)) {
    const [r, g, b] = color.components.map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255));
    return '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('');
  }
  throw new Error(`Unsupported color value ${JSON.stringify(color)} (use sRGB components or hex)`);
}

function normalizeHex(h) {
  let s = h.trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(s)) s = '#' + [...s.slice(1)].map((c) => c + c).join('');
  if (!/^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(s)) throw new Error(`Bad hex color ${h}`);
  return s;
}

export function rgbOf(color) {
  const h = hexOf(color);
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
}

// Opacity, 0 to 1. The hex form carries it as a fourth pair; the component form as `alpha`.
export function alphaOf(color) {
  const h = hexOf(color);
  if (h.length === 9) return parseInt(h.slice(7), 16) / 255;
  return typeof color === 'object' && typeof color.alpha === 'number' ? color.alpha : 1;
}

// What a colour looks like on top of an opaque one. A contrast ratio means nothing before this:
// a transparent fill read as its own RGB is black, and black passes light text it never carries.
export function over(top, bottom) {
  const a = alphaOf(top);
  if (a === 1) return hexOf(top);
  const under = rgbOf(bottom);
  return '#' + rgbOf(top).map((c, i) => Math.round(c * a + under[i] * (1 - a)).toString(16).padStart(2, '0')).join('');
}

// WCAG 2.x relative luminance and contrast ratio, for opaque colours.
export function luminance(color) {
  const [r, g, b] = rgbOf(color).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

// The colours a gradient passes through: every stop, and points between them, because text can pass
// at both ends and fail in the middle. Mixed the way CSS does it, with premultiplied alpha.
export function gradientColors(stops, between = 8) {
  const rgba = (c) => [...rgbOf(c), alphaOf(c)];
  const hex = ([r, g, b, a]) => '#' + [r, g, b, a * 255].map((n) => Math.round(n).toString(16).padStart(2, '0')).join('');
  return stops.flatMap(({ color }, i) => {
    const next = stops[i + 1];
    if (!next) return [hex(rgba(color))];
    const [from, to] = [rgba(color), rgba(next.color)];
    return Array.from({ length: between + 1 }, (_, k) => {
      const t = k / (between + 1);
      const a = from[3] * (1 - t) + to[3] * t;
      return hex([0, 1, 2].map((j) => (a ? (from[j] * from[3] * (1 - t) + to[j] * to[3] * t) / a : from[j])).concat(a));
    });
  });
}
