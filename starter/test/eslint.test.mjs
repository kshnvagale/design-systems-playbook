import { test } from 'node:test';
import { RuleTester } from 'eslint';
import { join } from 'node:path';
import { example } from './helpers.mjs';
import plugin from '../eslint-plugin/index.js';

const registry = join(example, 'registry', 'registry.json');
const tester = new RuleTester({
  languageOptions: { ecmaVersion: 'latest', sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } } },
});

test('no-raw-values', () => {
  tester.run('no-raw-values', plugin.rules['no-raw-values'], {
    valid: [
      'const s = <div style={{ padding: "var(--ds-space-inset-md)" }} />',
      'const c = <div className="stack gap-md" />',
      'const s = <div style={{ margin: 0 }} />',
      'const id = "#main"',
      'const s = {\n  // tokens-ok: third-party embed requires a literal hex\n  backgroundColor: "#1877F2",\n};',
    ],
    invalid: [
      { code: 'const c = <div style={{ color: "#1f5fe0" }} />', errors: [{ messageId: 'color' }] },
      { code: 'const c = <div className="bg-[#fff] p-4" />', errors: [{ messageId: 'color' }] },
      { code: 'const c = <div className="p-[13px]" />', errors: [{ messageId: 'arbitrary' }] },
      { code: 'const c = <div style={{ padding: 13 }} />', errors: [{ messageId: 'dimension' }] },
      { code: 'const cardStyle = { marginTop: "12px" }', errors: [{ messageId: 'dimension' }] },
      { code: 'const css = `color: rgb(0, 0, 0);`', errors: [{ messageId: 'color' }] },
      { code: 'const s = {\n  // tokens-ok:\n  backgroundColor: "#1877F2",\n};', errors: [{ messageId: 'color' }] },
    ],
  });
});

test('registry-imports', () => {
  tester.run('registry-imports', plugin.rules['registry-imports'], {
    valid: [
      { code: "import { Button } from '@brand/ui/button'", options: [{ registry }] },
      { code: "import '@brand/ui/styles/tokens.css'", options: [{ registry }] },
      { code: "import x from 'react'", options: [{ registry }] },
    ],
    invalid: [
      { code: "import { Fancy } from '@brand/ui/fancy-button'", options: [{ registry }], errors: [{ messageId: 'unknown' }] },
      { code: "import { Button } from '@brand/ui'", options: [{ registry }], errors: [{ messageId: 'barrel' }] },
    ],
  });
});

test('no-replaced-elements', () => {
  tester.run('no-replaced-elements', plugin.rules['no-replaced-elements'], {
    valid: [{ code: 'const a = <Button>Pay</Button>', options: [{ registry }] }],
    invalid: [{ code: 'const a = <button onClick={pay}>Pay</button>', options: [{ registry }], errors: [{ messageId: 'replaced' }] }],
  });
});
