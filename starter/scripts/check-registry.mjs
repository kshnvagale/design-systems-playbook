#!/usr/bin/env node
// Registry gate: registry.json is the allowlist that lint, docs, the generated skill file and the
// MCP server all read, so it must be valid and agree with the bindings files.
//
//   node scripts/check-registry.mjs <system-dir>
//
// R1  every entry matches schemas/registry-entry.schema.json
// R2  ids and rule ids are unique; whenNot.use and replacedBy name real entries
// R3  the bindings file exists, and its options and states equal the entry's variants and states
// R4  a stable entry has a keyboard pass, a desktop screen reader pass and a mobile screen reader
//     pass on record (references/accessibility.md), none older than a year, none failed

import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { readJson } from './lib/tokens.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const DESKTOP_SR = ['JAWS', 'NVDA', 'VoiceOver macOS', 'Narrator'];
const MOBILE_SR = ['VoiceOver iOS', 'TalkBack'];

export function checkRegistry(dir, today = new Date()) {
  const errors = [];
  const registry = readJson(join(dir, 'registry', 'registry.json'));
  const schema = readJson(join(here, '..', 'schemas', 'registry-entry.schema.json'));
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validate = ajv.compile(schema);
  const ids = new Set();
  const rules = new Set();
  const entries = registry.components ?? [];

  for (const e of entries) {
    const id = e.id ?? '(no id)';
    if (!validate(e)) for (const err of validate.errors) errors.push(`R1 ${id}${err.instancePath}: ${err.message}`);
    if (ids.has(id)) errors.push(`R2 ${id}: duplicate id`);
    ids.add(id);
    for (const n of e.never ?? []) {
      if (rules.has(n.rule)) errors.push(`R2 ${id}: rule id ${n.rule} is used twice`);
      rules.add(n.rule);
    }
  }
  for (const e of entries) {
    for (const w of e.whenNot ?? []) if (!ids.has(w.use)) errors.push(`R2 ${e.id}: whenNot points at "${w.use}", which is not in the registry`);
    if (e.replacedBy && !ids.has(e.replacedBy)) errors.push(`R2 ${e.id}: replacedBy "${e.replacedBy}" is not in the registry`);

    // R3
    if (e.bindings) {
      const p = join(dir, e.bindings);
      if (!existsSync(p)) errors.push(`R3 ${e.id}: bindings file ${e.bindings} does not exist`);
      else {
        const b = readJson(p);
        for (const [opt, values] of Object.entries(e.variants ?? {})) {
          const bv = b.options?.[opt]?.values;
          if (!bv) errors.push(`R3 ${e.id}: variant "${opt}" has no option in ${e.bindings}`);
          else if ([...values].sort().join() !== [...bv].sort().join()) errors.push(`R3 ${e.id}: ${opt} values differ: registry [${values}] vs bindings [${bv}]`);
        }
        for (const opt of Object.keys(b.options ?? {})) if (!(opt in (e.variants ?? {}))) errors.push(`R3 ${e.id}: bindings option "${opt}" is missing from the registry`);
        const bs = (b.states ?? []).map((s) => s.name).sort().join();
        if (bs !== [...(e.states ?? [])].sort().join()) errors.push(`R3 ${e.id}: states differ: registry [${e.states}] vs bindings [${bs}]`);
      }
    }

    // R4
    if (e.status === 'stable') {
      const tested = e.a11y?.tested ?? [];
      const yearAgo = new Date(today);
      yearAgo.setFullYear(yearAgo.getFullYear() - 1);
      const fresh = tested.filter((t) => new Date(t.date) >= yearAgo && t.result !== 'fail');
      for (const t of tested) if (t.result === 'fail') errors.push(`R4 ${e.id}: ${t.at} with ${t.with} failed on ${t.date}; a stable component cannot carry a failed pass`);
      if (!fresh.some((t) => t.at === 'keyboard')) errors.push(`R4 ${e.id}: stable needs a keyboard pass from the last 12 months`);
      if (!fresh.some((t) => DESKTOP_SR.includes(t.at))) errors.push(`R4 ${e.id}: stable needs a desktop screen reader pass (${DESKTOP_SR.join(', ')}) from the last 12 months`);
      if (!fresh.some((t) => MOBILE_SR.includes(t.at))) errors.push(`R4 ${e.id}: stable needs a mobile screen reader pass (${MOBILE_SR.join(', ')}) from the last 12 months`);
    }
  }
  return { errors, count: entries.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { errors, count } = checkRegistry(process.argv[2]);
  for (const e of errors) console.error('error ' + e);
  if (errors.length) process.exit(1);
  console.log(`registry gate ok (${count} entries)`);
}
