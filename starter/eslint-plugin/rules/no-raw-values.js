// DS-STYLE-002: no raw colors or arbitrary dimensions in product code. Use a token or a component prop.
// Catches hex and color functions in any string, Tailwind arbitrary values (bg-[#fff], p-[13px]),
// and numeric or px values on spacing, sizing and color keys inside style objects.

const COLOR = /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\(/;
const ARBITRARY = /(?:^|\s|:)[a-z-]+-\[[^\]]+\]/;
const STYLE_KEYS = /^(?:margin|padding|gap|rowGap|columnGap|top|right|bottom|left|inset|width|height|minWidth|minHeight|maxWidth|maxHeight|fontSize|lineHeight|letterSpacing|borderRadius|borderWidth|color|background|backgroundColor|borderColor|outlineColor|fill|stroke|boxShadow)/;

export default {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow raw colors and arbitrary dimensions; use design tokens or component props.' },
    schema: [{ type: 'object', properties: { allowPx: { type: 'array', items: { type: 'number' } } }, additionalProperties: false }],
    messages: {
      color: 'Raw color "{{value}}". Use a semantic token (var(--ds-color-…)) or a component prop. Rule DS-STYLE-002.',
      arbitrary: 'Arbitrary utility "{{value}}" bypasses the token scale. Use a scale step or a component. Rule DS-STYLE-002.',
      dimension: 'Raw value {{value}} on "{{key}}". Use a token (var(--ds-space-…)) or a layout component. Rule DS-STYLE-002.',
    },
  },
  create(context) {
    const allowPx = new Set(context.options[0]?.allowPx ?? [0]);
    // The greppable escape hatch (build-architecture.md): "// tokens-ok: <reason>" on the line
    // above or the same line exempts that line. A marker with no reason does not count.
    const exempt = new Set();
    for (const c of (context.sourceCode ?? context.getSourceCode()).getAllComments()) {
      if (/tokens-ok:\s*\S/.test(c.value)) exempt.add(c.loc.end.line).add(c.loc.end.line + 1);
    }
    const report = (d) => { if (!exempt.has(d.node.loc.start.line)) context.report(d); };
    function checkString(node, text) {
      const c = text.match(COLOR);
      if (c) return report({ node, messageId: 'color', data: { value: c[0] } });
      const a = text.match(ARBITRARY);
      if (a) report({ node, messageId: 'arbitrary', data: { value: a[0].trim() } });
    }
    return {
      Literal(node) {
        if (typeof node.value === 'string') checkString(node, node.value);
      },
      TemplateElement(node) {
        checkString(node, node.value.raw);
      },
      Property(node) {
        const key = node.key.type === 'Identifier' ? node.key.name : node.key.value;
        if (typeof key !== 'string' || !STYLE_KEYS.test(key)) return;
        // Only inside a JSX style attribute or a variable named *style*.
        let p = node.parent;
        let inStyle = false;
        for (let i = 0; p && i < 4; i++, p = p.parent) {
          if (p.type === 'JSXAttribute' && p.name.name === 'style') inStyle = true;
          if (p.type === 'VariableDeclarator' && /style/i.test(p.id.name ?? '')) inStyle = true;
        }
        if (!inStyle) return;
        const v = node.value;
        if (v.type === 'Literal' && typeof v.value === 'number' && !allowPx.has(v.value)) {
          report({ node: v, messageId: 'dimension', data: { value: String(v.value), key } });
        } else if (v.type === 'Literal' && typeof v.value === 'string' && /^-?\d+(\.\d+)?(px|rem|em)$/.test(v.value) && !allowPx.has(parseFloat(v.value))) {
          report({ node: v, messageId: 'dimension', data: { value: v.value, key } });
        }
      },
    };
  },
};
