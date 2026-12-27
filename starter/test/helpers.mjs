import { mkdtempSync, cpSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const starter = join(dirname(fileURLToPath(import.meta.url)), '..');
export const example = join(starter, 'example');

// A throwaway copy of the example system, edited by `mutate(dir)`.
export function fixture(mutate = () => {}) {
  const dir = mkdtempSync(join(tmpdir(), 'ds-fixture-'));
  cpSync(example, dir, { recursive: true, filter: (f) => !f.endsWith('node_modules') }); // Vitest keeps a cache there
  mutate(dir);
  return dir;
}

export function editJson(path, fn) {
  const o = JSON.parse(readFileSync(path, 'utf8'));
  fn(o);
  writeFileSync(path, JSON.stringify(o, null, 2));
}
