// Loads registry.json once per path. Rules take { registry: 'path/to/registry.json' } as an option.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const cache = new Map();

export function loadRegistry(file, cwd = process.cwd()) {
  const path = resolve(cwd, file);
  if (!cache.has(path)) cache.set(path, JSON.parse(readFileSync(path, 'utf8')));
  return cache.get(path);
}

export function registryOption(context) {
  const opt = context.options[0] ?? {};
  if (!opt.registry) throw new Error(`${context.id}: set the "registry" option to the path of registry.json`);
  return loadRegistry(opt.registry, context.cwd ?? process.cwd());
}
