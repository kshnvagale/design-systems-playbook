import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkLayers } from '../scripts/check-layers.mjs';

function setup(files) {
  const d = mkdtempSync(join(tmpdir(), 'ds-layers-'));
  writeFileSync(join(d, 'registry.json'), JSON.stringify({ package: { web: '@brand/ui' }, components: [
    { id: 'button', layer: 'atom' }, { id: 'card', layer: 'molecule' }, { id: 'stack', layer: 'layout' } ] }));
  for (const [p, src] of Object.entries(files)) {
    mkdirSync(join(d, 'src', p, '..'), { recursive: true });
    writeFileSync(join(d, 'src', p), src);
  }
  return d;
}

test('downward imports pass', () => {
  const d = setup({ 'card/card.tsx': "import { Button } from '../button/button';\nimport { Stack } from '@brand/ui/stack';" , 'button/button.tsx': 'export const Button = 1;', 'stack/stack.tsx': '' });
  assert.deepEqual(checkLayers(join(d, 'registry.json'), join(d, 'src')).errors, []);
});

test('an atom importing a molecule fails', () => {
  const d = setup({ 'button/button.tsx': "import { Card } from '../card/card';", 'card/card.tsx': '' });
  assert.ok(checkLayers(join(d, 'registry.json'), join(d, 'src')).errors.some((e) => e.startsWith('L2')));
});

test('an unregistered folder fails', () => {
  const d = setup({ 'fancy/fancy.tsx': '' });
  assert.ok(checkLayers(join(d, 'registry.json'), join(d, 'src')).errors.some((e) => e.startsWith('L1')));
});
