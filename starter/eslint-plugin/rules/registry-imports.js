// DS-REG-001: imports from the design system package must name a component in registry.json.
// Deprecated entries warn with their replacement; removed entries fail.

import { registryOption } from '../registry.js';

export default {
  meta: {
    type: 'problem',
    docs: { description: 'Only import design system components that exist in registry.json.' },
    schema: [{ type: 'object', properties: { registry: { type: 'string' }, package: { type: 'string' } }, required: ['registry'], additionalProperties: false }],
    messages: {
      unknown: '"{{source}}" is not in the design system registry. Compose from registered components, or propose a new one. Rule DS-REG-001.',
      deprecated: '"{{id}}" is deprecated. Use "{{replacement}}" instead. Rule DS-REG-001.',
      removed: '"{{id}}" was removed from the design system. Use "{{replacement}}". Rule DS-REG-001.',
      barrel: 'Import components by subpath ("{{pkg}}/<component>"), not from the package root, so the allowlist and tree-shaking both work. Rule DS-REG-001.',
    },
  },
  create(context) {
    const registry = registryOption(context);
    const pkg = context.options[0]?.package ?? registry.package?.web;
    const byId = new Map((registry.components ?? []).map((c) => [c.id, c]));
    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        if (source === pkg) return context.report({ node, messageId: 'barrel', data: { pkg } });
        if (!source.startsWith(pkg + '/')) return;
        const id = source.slice(pkg.length + 1).split('/')[0];
        if (id === 'tokens' || id === 'styles') return;
        const entry = byId.get(id);
        if (!entry) return context.report({ node, messageId: 'unknown', data: { source } });
        if (entry.status === 'deprecated') context.report({ node, messageId: 'deprecated', data: { id, replacement: entry.replacedBy } });
        if (entry.status === 'removed') context.report({ node, messageId: 'removed', data: { id, replacement: entry.replacedBy ?? 'the documented alternative' } });
      },
    };
  },
};
