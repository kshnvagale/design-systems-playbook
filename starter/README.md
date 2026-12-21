# Starter: the playbook's tools, runnable

The references describe a token build, gates, lint rules, a codemod and a coverage meter.
This folder ships working versions of them, with tests, so a team or an agent copies and
adapts instead of rewriting them from prose. Everything here runs on Node 20+.

```
npm install
npm test          # 37 tests, including a fixture that makes every gate fail on purpose
npm run verify    # token drift, token gates, binding gates, registry gate, on example/
```

## What is here

| Tool | Command | Reference it implements |
|---|---|---|
| Token build | `node scripts/build-tokens.mjs <dir> [--check]` | `tokens.md`, `native-build.md`. DTCG in; CSS custom properties, iOS `.xcassets` colorsets plus Swift accessors, a Kotlin `DsColors` per theme, and resolved JSON out. Primitives never reach an output. `--check` is the token drift gate |
| Token gates | `node scripts/check-tokens.mjs <dir>` | `naming.md`, `token-bindings.md` N1-N3, plus alias, orphan-primitive and contrast checks in every context |
| Binding gates | `node scripts/check-bindings.mjs <dir>` | `token-bindings.md` B1, B2, B3, B5 |
| Registry gate | `node scripts/check-registry.mjs <dir>` | `agent-context.md` registry entry, `accessibility.md` (a stable component needs recorded screen reader passes) |
| Registry schema | `schemas/registry-entry.schema.json` | JSON Schema 2020-12 for one registry entry |
| Layer audit | `node scripts/check-layers.mjs <registry.json> <src>` | `build-architecture.md` layer boundaries, read from the registry |
| ESLint plugin | `eslint-plugin/` | `ai-agents.md` enforcement: no raw values, registry-only imports, no raw element a component replaces |
| Codemod | `npx jscodeshift -t codemods/migrate.cjs --migration=<json> src/` | `maintenance.md` section 1: component moves, prop renames with value maps, token renames, all from data |
| Page coverage | `node coverage/measure.mjs <url> [--min 70]` | `governance.md`, Razorpay Blade's % Page Coverage. Components must render `data-ds-component` |
| Pseudo-locale | `node scripts/pseudo-locale.mjs <messages.json> --locale en-XA\|ar-XB` | `i18n.md`. Only if localization is in scope |

## The example system

`example/` is the smallest system that passes every gate: a few primitives, light and dark
semantic tokens, one `button.bindings.json` and one registry entry. Copy its shape:

```
tokens/contexts.json     base files, then each modifier's contexts (theme: light, dark)
tokens/primitives.json   the only file whose tokens are primitives
tokens/semantic.json     every semantic token, with a $description, aliasing primitives
tokens/dark.json         overrides for the dark context, same names
specs/*.bindings.json    one per component
registry/registry.json   the allowlist
build/                   generated; committed; checked by tokens:check
```

`contexts.json` stands in for a DTCG Resolver file: base files plus per-context overrides.
Replace it once your token tools read Resolver files directly.

## Wiring it into a real repo

1. Copy `scripts/`, `schemas/`, `eslint-plugin/` and `codemods/` into the system repo.
2. Put the gates in the one ordered `verify` command (`build-architecture.md`), in this
   order: build, `build-tokens --check`, `check-tokens`, `check-bindings`, `check-registry`,
   `check-layers`, lint, types, tests.
3. In `eslint.config.js`:
   ```js
   import { recommended } from './eslint-plugin/index.js';
   export default [recommended({ registry: 'registry/registry.json', package: '@brand/ui' })];
   ```
4. Point the agent hooks (`agent-hooks.md`) at the same commands.
5. Every breaking change adds a `migrations/<version>.json` for the codemod and a lint rule
   (`maintenance.md`).

## Limits, stated

- The native outputs cover colors and dimensions. Type roles on native map to platform text
  styles (`native-design.md`) and are left to the native emitters.
- The coverage meter needs a browser (Playwright). Static usage counts per component and prop
  come from [react-scanner](https://www.npmjs.com/package/react-scanner).
- The vocabulary in `check-tokens.mjs` is `naming.md`'s starting set. Extend it in
  `tokens/vocabulary.json`, never by loosening the rule.
