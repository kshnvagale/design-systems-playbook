import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { fixture, example } from './helpers.mjs';
import { createServer } from '../mcp/server.mjs';

async function connect(dir) {
  const logs = [];
  const server = createServer(dir, { log: (m) => logs.push(JSON.parse(m)) });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a);
  const client = new Client({ name: 'test', version: '0' });
  await client.connect(b);
  const call = async (name, args) => {
    const r = await client.callTool({ name, arguments: args });
    const t = r.content[0].text;
    try { return JSON.parse(t); } catch { return t; }
  };
  return { client, call, logs };
}

test('lists exactly the five tools', async () => {
  const { client } = await connect(example);
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), ['find_tokens', 'get_component', 'list_components', 'report_gap', 'validate']);
});

test('list_components and get_component read the registry', async () => {
  const { call } = await connect(example);
  assert.deepEqual((await call('list_components', { platform: 'web' })).map((c) => c.id), ['button', 'dialog']);
  const button = await call('get_component', { name: 'Button', platform: 'web' });
  assert.equal(button.platform.symbol, 'Button');
  assert.ok(button.bindings.some((b) => b.token === 'color.background.accent'));
  assert.match(await call('get_component', { name: 'Modal' }), /does not exist/);
});

test('find_tokens answers by intent and by a hex an agent was about to hardcode', async () => {
  const { call } = await connect(example);
  assert.equal((await call('find_tokens', { query: 'most important action fill' }))[0].name, 'color.background.accent');
  assert.ok((await call('find_tokens', { query: '#1f5fe0' })).some((t) => t.name === 'color.background.accent'));
});

test('validate runs the CI lint rules', async () => {
  const { call } = await connect(example);
  const bad = await call('validate', { code: 'import { Button } from "@brand/ui";\nexport const A = () => <div style={{ color: "#1f5fe0" }}><button>Pay</button></div>;' });
  assert.equal(bad.ok, false);
  const rules = new Set(bad.violations.map((v) => v.rule));
  for (const r of ['ds/no-raw-values', 'ds/registry-imports', 'ds/no-replaced-elements']) assert.ok(rules.has(r), r);
  const good = await call('validate', { code: 'import { Button } from "@brand/ui/button";\nexport const A = () => <Button variant="primary" size="md">Pay</Button>;' });
  assert.deepEqual(good, { ok: true, violations: [] });
});

test('report_gap appends to GAPS.md, and misses are logged', async () => {
  const d = fixture();
  const { call, logs } = await connect(d);
  await call('get_component', { name: 'DatePicker' });
  await call('report_gap', { description: 'No date picker for the transfer schedule screen', screen: 'Schedule transfer' });
  assert.match(readFileSync(join(d, 'GAPS.md'), 'utf8'), /Schedule transfer: No date picker/);
  assert.ok(logs.some((l) => l.tool === 'get_component' && l.empty));
  assert.ok(!existsSync(join(example, 'GAPS.md')));
});
