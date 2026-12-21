import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const transform = require('../codemods/migrate.cjs');
const { applyTransform } = require('jscodeshift/dist/testUtils');

const migration = {
  components: [{ from: { source: '@brand/ui/modal', name: 'Modal' }, to: { source: '@brand/ui/dialog', name: 'Dialog' } }],
  props: [{ component: 'Button', from: 'kind', to: 'variant', values: { blue: 'primary' } }],
  tokens: { 'color-text-subtle': 'color-text-muted' },
};
const run = (src) => applyTransform(transform, { migrationData: migration }, { source: src, path: 'x.tsx' }, { parser: 'tsx' });

test('renames a moved component and its JSX', () => {
  const out = run("import { Modal } from '@brand/ui/modal';\nexport const A = () => <Modal open>Hi</Modal>;");
  assert.match(out, /import \{ Dialog \} from ['"]@brand\/ui\/dialog['"]/);
  assert.match(out, /<Dialog open>Hi<\/Dialog>/);
  assert.doesNotMatch(out, /modal/);
});

test('renames a prop and maps its value', () => {
  const out = run("import { Button } from '@brand/ui/button';\nconst a = <Button kind=\"blue\">Pay</Button>;");
  assert.match(out, /<Button variant="primary">/);
});

test('leaves dynamic values for a person', () => {
  const out = run("import { Button } from '@brand/ui/button';\nconst a = <Button kind={k}>Pay</Button>;");
  assert.match(out, /variant=\{k\}/);
});

test('renames tokens inside strings, not partial matches', () => {
  const out = run("const s = { color: 'var(--ds-color-text-subtle)', b: 'var(--ds-color-text-subtle-strong)' };");
  assert.match(out, /--ds-color-text-muted\)/);
  assert.match(out, /--ds-color-text-subtle-strong/);
});

test('no change returns the source untouched', () => {
  const src = "import { Card } from '@brand/ui/card';\nconst a = <Card />;";
  assert.equal(run(src), src);
});
