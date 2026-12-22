import tseslint from 'typescript-eslint';
import { recommended } from './eslint-plugin/index.js';

const files = ['src/**/*.{js,jsx,ts,tsx}'];

export default [
  { files, languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: true } } } },
  { files, ...recommended({ registry: 'registry/registry.json', package: '{{PACKAGE}}' }) },
  // The system's own Button is the one place a raw <button> belongs.
  { files: ['src/components/**'], rules: { 'ds/no-replaced-elements': 'off' } },
];
