import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fixture, editJson, example, starter } from './helpers.mjs';
import { generateSkill } from '../scripts/generate-skill.mjs';
import { loadTokens } from '../scripts/lib/tokens.mjs';

const skillMd = (files) => files[Object.keys(files).find((f) => f.endsWith('/SKILL.md'))];

test('SKILL.md names every component and every semantic token, and no primitive', () => {
  const s = skillMd(generateSkill(example));
  const flat = loadTokens(example);
  for (const [name, t] of Object.entries(flat)) {
    if (t.tier === 'semantic') assert.ok(s.includes(`\`${name}\``), name);
    else assert.ok(!s.includes(`\`${name}\``), `primitive ${name} leaked`);
  }
  assert.ok(s.includes('| button |'));
  assert.match(s, /^---\nname: example-ui\ndescription: /);
});

test('whenNot entries print the case and the component to use instead', () => {
  const d = fixture((d) => editJson(join(d, 'registry/registry.json'), (o) => {
    o.components[0].whenNot = [{ case: 'The user must answer first', use: 'dialog' }];
  }));
  const s = generateSkill(d)['skills/example-ui/references/components-web.md'];
  assert.ok(s.includes('- Not when: The user must answer first (use `dialog`)\n'), s.match(/- Not when.*/)?.[0]);
});

test('hand-written judgment is copied in and marked; hard rules are verbatim', () => {
  const files = generateSkill(example);
  const s = skillMd(files);
  assert.ok(s.includes('<!-- Hand-written below') && s.includes('One primary action per surface'));
  assert.ok(s.includes('If it is not a token, it does not exist.'));
  assert.ok(files['AGENTS.md'].includes('If it is not a token, it does not exist.'));
  assert.ok(files['skills/example-ui/references/components-web.md'].includes("import { Button } from '@brand/ui/button'"));
});

test('skill --check fails when the registry changes and the skill was not regenerated', () => {
  const d = fixture((d) => editJson(join(d, 'registry', 'registry.json'), (o) => { o.components[0].purpose = 'Changed purpose for the drift test.'; }));
  assert.throws(() => execFileSync('node', [join(starter, 'scripts/generate-skill.mjs'), d, '--check'], { stdio: 'pipe' }));
  execFileSync('node', [join(starter, 'scripts/generate-skill.mjs'), d]);
  execFileSync('node', [join(starter, 'scripts/generate-skill.mjs'), d, '--check'], { stdio: 'pipe' });
});
