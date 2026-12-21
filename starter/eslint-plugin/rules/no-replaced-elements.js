// DS-REG-002: a raw element that a registered component replaces (registry "replaces": ["<button>"])
// is an invented component. Point at the system one.

import { registryOption } from '../registry.js';

export default {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow raw elements that a registered design system component replaces.' },
    schema: [{ type: 'object', properties: { registry: { type: 'string' } }, required: ['registry'], additionalProperties: false }],
    messages: { replaced: '<{{el}}> is replaced by {{symbol}} ({{importLine}}). Rule DS-REG-002.' },
  },
  create(context) {
    const registry = registryOption(context);
    const map = new Map();
    for (const c of registry.components ?? []) {
      const web = c.platforms?.web;
      if (!web || c.status === 'removed') continue;
      for (const r of web.replaces ?? []) {
        const m = r.match(/^<([a-z][a-z0-9-]*)>$/);
        if (m) map.set(m[1], web);
      }
    }
    return {
      JSXOpeningElement(node) {
        if (node.name.type !== 'JSXIdentifier') return;
        const web = map.get(node.name.name);
        if (web) context.report({ node, messageId: 'replaced', data: { el: node.name.name, symbol: web.symbol, importLine: web.import } });
      },
    };
  },
};
