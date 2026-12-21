// eslint-plugin-ds: the lint half of the enforcement layer (references/build-architecture.md,
// references/ai-agents.md). Copy this folder into your repo, rename the rule prefix if you like,
// and point the registry option at your registry.json.
import noRawValues from './rules/no-raw-values.js';
import registryImports from './rules/registry-imports.js';
import noReplacedElements from './rules/no-replaced-elements.js';

const plugin = {
  meta: { name: 'eslint-plugin-ds', version: '0.1.0' },
  rules: {
    'no-raw-values': noRawValues,
    'registry-imports': registryImports,
    'no-replaced-elements': noReplacedElements,
  },
};

export function recommended({ registry, package: pkg }) {
  return {
    plugins: { ds: plugin },
    rules: {
      'ds/no-raw-values': 'error',
      'ds/registry-imports': ['error', { registry, ...(pkg ? { package: pkg } : {}) }],
      'ds/no-replaced-elements': ['error', { registry }],
    },
  };
}

export default plugin;
