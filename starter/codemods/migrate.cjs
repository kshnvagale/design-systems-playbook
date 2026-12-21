// One codemod driven by data: every breaking change ships a migration entry, not new code
// (references/maintenance.md, section 1).
//
//   npx jscodeshift -t codemods/migrate.cjs --parser=tsx --migration=migrations/2.0.0.json src/
//
// migrations/<version>.json:
// {
//   "components": [ { "from": { "source": "@brand/ui/modal", "name": "Modal" },
//                     "to":   { "source": "@brand/ui/dialog", "name": "Dialog" } } ],
//   "props":      [ { "component": "Button", "from": "kind", "to": "variant",
//                     "values": { "blue": "primary" } } ],
//   "tokens":     { "color-text-subtle": "color-text-muted" }
// }
// Anything a mapping cannot express is left for a person and listed on stderr with its location.

const fs = require('node:fs');

function load(options) {
  if (options.migrationData) return options.migrationData;
  if (!options.migration) throw new Error('pass --migration=<path to migration json>');
  return JSON.parse(fs.readFileSync(options.migration, 'utf8'));
}

module.exports = function transform(file, api, options) {
  const j = api.jscodeshift;
  const m = load(options);
  const root = j(file.source);
  let changed = false;
  const local = new Map(); // local identifier -> exported name, for components we touch

  // 1. Component renames and moves.
  for (const c of m.components ?? []) {
    root.find(j.ImportDeclaration, { source: { value: c.from.source } }).forEach((path) => {
      for (const spec of path.node.specifiers) {
        if (spec.type !== 'ImportSpecifier' || spec.imported.name !== c.from.name) continue;
        const localName = spec.local.name;
        const renameLocal = localName === c.from.name;
        // Move the specifier to the new source.
        path.node.specifiers = path.node.specifiers.filter((s) => s !== spec);
        const newLocal = renameLocal ? c.to.name : localName;
        const newSpec = j.importSpecifier(j.identifier(c.to.name), renameLocal ? null : j.identifier(localName));
        const existing = root.find(j.ImportDeclaration, { source: { value: c.to.source } });
        if (existing.size()) existing.get().node.specifiers.push(newSpec);
        else j(path).insertAfter(j.importDeclaration([newSpec], j.literal(c.to.source)));
        if (renameLocal) {
          root.find(j.JSXIdentifier, { name: localName }).forEach((p) => { p.node.name = newLocal; });
          root.find(j.Identifier, { name: localName }).filter((p) => p.parent.node.type !== 'ImportSpecifier').forEach((p) => { p.node.name = newLocal; });
        }
        local.set(newLocal, c.to.name);
        changed = true;
      }
      if (path.node.specifiers.length === 0) j(path).remove();
    });
  }

  // 2. Prop renames and value maps, on the component's local name(s).
  for (const p of m.props ?? []) {
    const names = new Set([p.component]);
    root.find(j.ImportSpecifier, { imported: { name: p.component } }).forEach((s) => names.add(s.node.local.name));
    root.find(j.JSXOpeningElement).filter((el) => el.node.name.type === 'JSXIdentifier' && names.has(el.node.name.name)).forEach((el) => {
      for (const attr of el.node.attributes) {
        if (attr.type !== 'JSXAttribute' || attr.name.name !== p.from) continue;
        attr.name.name = p.to;
        changed = true;
        if (!p.values || !attr.value) continue;
        const v = attr.value;
        const lit = v.type === 'StringLiteral' || v.type === 'Literal' ? v : v.type === 'JSXExpressionContainer' && (v.expression.type === 'StringLiteral' || v.expression.type === 'Literal') ? v.expression : null;
        if (lit && typeof lit.value === 'string' && lit.value in p.values) {
          lit.value = p.values[lit.value];
          if (lit.extra) lit.extra = { rawValue: lit.value, raw: JSON.stringify(lit.value) };
        } else if (!lit) {
          const loc = attr.loc ? `${file.path}:${attr.loc.start.line}` : file.path;
          process.stderr.write(`manual: ${loc} ${p.component} ${p.to}={…} is dynamic; map its values by hand\n`);
        }
      }
    });
  }

  // 3. Token renames inside strings (CSS custom properties).
  const tokens = Object.entries(m.tokens ?? {});
  if (tokens.length) {
    const swap = (s) => tokens.reduce((acc, [from, to]) => acc.replace(new RegExp(`--ds-${from}(?![\\w-])`, 'g'), `--ds-${to}`), s);
    root.find(j.StringLiteral).forEach((p) => {
      const next = swap(p.node.value);
      if (next !== p.node.value) { p.node.value = next; if (p.node.extra) p.node.extra = { rawValue: next, raw: JSON.stringify(next) }; changed = true; }
    });
    root.find(j.TemplateElement).forEach((p) => {
      const next = swap(p.node.value.raw);
      if (next !== p.node.value.raw) { p.node.value = { raw: next, cooked: next }; changed = true; }
    });
  }

  return changed ? root.toSource({ quote: 'auto' }) : file.source;
};

module.exports.parser = 'tsx';
