#!/usr/bin/env node
// A local MCP server over the system's own files (agent-context.md, "The MCP surface").
//
//   node mcp/server.mjs <system-dir>          stdio; register it in your agent's MCP config
//
// It reads registry/registry.json and the tokens on every call, so it never drifts from them,
// and `validate` runs the same ESLint rules as CI rather than a re-implementation.
//
// Tools: list_components, get_component, find_tokens, validate, report_gap.
// get_recipe and get_golden join them once the system has recipes and golden renders
// (agent-context.md); the example has neither. Every call is logged to stderr: the log of
// what agents ask for and do not find is the cheapest gap data you will get.

import { readFileSync, appendFileSync, existsSync } from 'node:fs';
import { join, resolve as resolvePath } from 'node:path';
import { Linter } from 'eslint';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { loadTokens, contextsOf, contextLabel, resolve, hexOf, readJson, contrast } from '../scripts/lib/tokens.mjs';
import { recommended } from '../eslint-plugin/index.js';

const text = (value) => ({ content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }] });

export function createServer(dir, { log = (m) => process.stderr.write(m + '\n') } = {}) {
  const registryPath = join(dir, 'registry', 'registry.json');
  const registry = () => readJson(registryPath);
  const server = new McpServer({ name: `${registry().system?.skill ?? 'design-system'}-mcp`, version: '0.1.0' });
  const logged = (name, fn) => async (args) => {
    const result = await fn(args);
    log(JSON.stringify({ tool: name, args, at: new Date().toISOString(), empty: result.empty ?? false }));
    delete result.empty;
    return result;
  };

  server.registerTool('list_components', {
    description: 'Every component that exists, with its one-line purpose and import, for one platform. If a component is not listed, it does not exist.',
    inputSchema: { platform: z.enum(['web', 'ios', 'android']).default('web') },
  }, logged('list_components', async ({ platform }) => {
    const rows = registry().components.filter((c) => c.platforms?.[platform] && c.status !== 'deprecated')
      .map((c) => ({ id: c.id, status: c.status, purpose: c.purpose, import: c.platforms[platform].import }));
    return { ...text(rows), empty: rows.length === 0 };
  }));

  server.registerTool('get_component', {
    description: 'The full contract of one component on one platform: variants, states, slots, when and when not, never rules, accessibility, what it replaces, and its token bindings.',
    inputSchema: { name: z.string(), platform: z.enum(['web', 'ios', 'android']).default('web') },
  }, logged('get_component', async ({ name, platform }) => {
    const c = registry().components.find((c) => c.id === name.toLowerCase() || c.platforms?.[platform]?.symbol === name);
    if (!c) return { ...text(`No component "${name}". It does not exist. Use list_components, or report_gap if the product needs it.`), empty: true };
    const { platforms, bindings, ...rest } = c;
    const spec = bindings && existsSync(join(dir, bindings)) ? readJson(join(dir, bindings)) : null;
    return text({ ...rest, platform: platforms?.[platform] ?? null, bindings: spec?.bindings ?? null });
  }));

  server.registerTool('find_tokens', {
    description: 'Semantic tokens by intent words ("primary button fill", "muted text") or by a value such as a hex you were about to hardcode. Returns names, intent and values per theme. Never write the value; write the name.',
    inputSchema: { query: z.string() },
  }, logged('find_tokens', async ({ query }) => {
    const { combos, manifest } = contextsOf(dir, { shipped: true });
    const defaults = Object.fromEntries(Object.entries(manifest.modifiers).map(([m, s]) => [m, s.default]));
    const flat = loadTokens(dir, defaults);
    const byCtx = combos.map((sel) => [contextLabel(sel), loadTokens(dir, sel)]);
    const q = query.toLowerCase().trim();
    const words = q.split(/[\s.,-]+/).filter((w) => w.length > 2);
    const isHex = /^#[0-9a-f]{3,8}$/.test(q);
    const scored = [];
    for (const name of Object.keys(flat).filter((n) => flat[n].tier === 'semantic')) {
      const t = flat[name];
      const values = Object.fromEntries(byCtx.map(([label, f]) => {
        const v = resolve(f, name);
        return [label, t.$type === 'color' ? hexOf(v) : v];
      }));
      let score = 0;
      if (isHex && t.$type === 'color') {
        const nearest = Math.min(...Object.values(values).map((v) => contrast(v, q)));
        if (nearest < 1.1) score = 10 - nearest;
      } else {
        const hay = `${name} ${t.$description ?? ''}`.toLowerCase();
        score = words.filter((w) => hay.includes(w)).length;
      }
      if (score > 0) scored.push({ name, score, intent: t.$description, type: t.$type, values });
    }
    scored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
    const top = scored.slice(0, 8).map(({ score, ...r }) => r);
    if (!top.length) return { ...text(`No token matches "${query}". Do not hardcode it; report_gap if the system needs one.`), empty: true };
    return text(top);
  }));

  server.registerTool('validate', {
    description: 'Lint a file of UI code with the same rules as CI: no raw colours or dimensions, registry-only imports, no raw element a component replaces. Run it after every edit and fix every violation.',
    inputSchema: { code: z.string(), filename: z.string().default('screen.jsx') },
  }, logged('validate', async ({ code, filename }) => {
    const pkg = registry().package?.web;
    const linter = new Linter({ configType: 'flat' });
    const messages = linter.verify(code, [
      { files: ['**/*.{js,jsx,ts,tsx}'], languageOptions: { ecmaVersion: 'latest', sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } } } },
      { files: ['**/*.{js,jsx,ts,tsx}'], ...recommended({ registry: registryPath, ...(pkg ? { package: pkg } : {}) }) },
    ], { filename });
    const violations = messages.map((m) => ({ rule: m.ruleId, line: m.line, column: m.column, message: m.message }));
    return text(violations.length ? { ok: false, violations } : { ok: true, violations: [] });
  }));

  server.registerTool('report_gap', {
    description: 'Record that the system lacks something a screen needs, instead of improvising it. Appends to GAPS.md for the system team.',
    inputSchema: { description: z.string().min(10), screen: z.string().optional(), needed: z.string().optional() },
  }, logged('report_gap', async ({ description, screen, needed }) => {
    const path = join(dir, 'GAPS.md');
    if (!existsSync(path)) appendFileSync(path, '# System gaps\n\nReported by agents through the MCP server. Triage weekly.\n');
    appendFileSync(path, `\n- ${new Date().toISOString().slice(0, 10)}${screen ? ` · ${screen}` : ''}: ${description}${needed ? ` (needed: ${needed})` : ''}\n`);
    return text('Recorded in GAPS.md. Stop here and tell the user what is missing; do not build a replacement.');
  }));

  return server;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = resolvePath(process.argv[2] ?? '.');
  if (!existsSync(join(dir, 'registry', 'registry.json'))) {
    console.error('usage: server.mjs <system-dir>  (needs registry/registry.json)');
    process.exit(2);
  }
  await createServer(dir).connect(new StdioServerTransport());
}
