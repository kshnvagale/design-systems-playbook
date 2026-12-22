# Starter: the playbook's tools, runnable

The references describe a token build, gates, lint rules, a codemod and a coverage meter.
This folder ships working versions of them, with tests, so a team or an agent copies and
adapts instead of rewriting them from prose. Everything here runs on Node 20+.

```
npm install
npm test          # 75 tests, including a fixture that makes every gate fail on purpose
npm run verify    # foundations, token and skill drift; token, binding, second-brand and registry gates
npm run a11y      # axe-core and the keyboard scripts on Button and Dialog, every theme (needs Playwright)
npm run mcp       # the example's MCP server on stdio
```

If you got this folder from an installed skill, copy it out first, then run
`npm run skill:build` once before `verify`: the packaged skill leaves out the generated
`example/agents/`, because an uploaded skill may contain only one `SKILL.md`.

## What is here

| Tool | Command | Reference it implements |
|---|---|---|
| Foundations generator | `node scripts/generate-foundations.mjs <dir> [--check]` | `rebrand.md` rule 4, `foundations-playground.md`. Each `tokens/brands/<name>.params.json` (seed colour, neutral tint, typeface, base size and ratio, radius, border, shadow) becomes `tokens/brands/<name>.json`: OKLCH ramps for light and dark, text-on-fill colours picked by a contrast check, type scale, radii, shadows. Emits only the primitives the semantic layer points at. `--check` fails on a hand edit |
| Token build | `node scripts/build-tokens.mjs <dir> [--check]` | `tokens.md`, `native-build.md`, `token-bindings.md`. Reads the DTCG 2025.10 Resolver file; CSS custom properties, one generated stylesheet per component from its bindings file, iOS `.xcassets` colorsets plus Swift accessors and type roles (`Font.custom(_:size:relativeTo:)`, so Dynamic Type scales them), a Kotlin `DsColors` per theme with a `DsTheme` and `DsTypography` in sp, one `DS<C>Tokens.swift` and `Ds<C>Tokens.kt` per bindings file (state x variant x size to a semantic accessor, never a literal), and resolved JSON out. Primitives never reach an output; test-only brands are never built. `--check` is the token drift gate |
| Token gates | `node scripts/check-tokens.mjs <dir>` | `naming.md`, `token-bindings.md` N1-N3, plus alias, orphan-primitive and contrast checks in every context |
| Binding gates | `node scripts/check-bindings.mjs <dir>` | `token-bindings.md` B1, B2, B3, B5 |
| Second-brand gate | `node scripts/check-brands.mjs <dir>` | `rebrand.md` second-brand test: a test-only brand exists (SB1), brand files match their params (SB2), every visual binding moves when the brand does (SB3). The token and binding gates already run in every brand and theme |
| Accessibility checks | `node a11y/check-a11y.mjs <dir>` | `accessibility.md` layers 2 and 3: axe-core with the WCAG 2.0 to 2.2 A and AA rules, then each `specs/<id>.keyboard.json` (the APG keyboard model as data: focus order, Enter and Space, visible focus), in every shipped theme |
| Skill generator | `node scripts/generate-skill.mjs <dir> [--check]` | `handoff.md` section 3, `agent-context.md`. Writes the system's own `SKILL.md`, `references/components-<platform>.md`, `references/tokens.md` and an `AGENTS.md` router from the registry and tokens, with the hard rules verbatim and the hand-written judgment from `skill/handwritten.md` copied in and marked. Every component and semantic token name inline, details in references. `--check` fails when the registry or tokens moved and the skill did not. `--repo` writes to the places agents look in a real repo, `.claude/skills/` included |
| Repo setup | `node scripts/init-system.mjs <repo> --name <name> --package <@scope/pkg>` | `projects.md`. Sets up a new system repo; see "Setting up a real repo" |
| Gate approvals | `node scripts/check-progress.mjs <dir> [--base <ref>] [--native <dir>]` | `preview.md`, `projects.md`. Reads the Gates table in `PROGRESS.md`: a passed gate has a date and a link (G2), gates pass in order (G3), and no component code exists before its gate (G4). With `--base`, approvals are read from that ref, so one change cannot approve a gate and use it |
| MCP server | `node mcp/server.mjs <dir>` | `agent-context.md` MCP surface: `list_components`, `get_component`, `find_tokens` (by intent, or by a hex an agent was about to hardcode), `validate` (the CI ESLint rules, not a copy) and `report_gap` (appends to `GAPS.md`). Reads the files on every call; logs every call, misses included, to stderr |
| Registry gate | `node scripts/check-registry.mjs <dir>` | `agent-context.md` registry entry, `accessibility.md` (a stable component needs recorded screen reader passes) |
| Registry schema | `schemas/registry-entry.schema.json` | JSON Schema 2020-12 for one registry entry |
| Layer audit | `node scripts/check-layers.mjs <registry.json> <src>` | `build-architecture.md` layer boundaries, read from the registry |
| ESLint plugin | `eslint-plugin/` | `ai-agents.md` enforcement: no raw values, registry-only imports, no raw element a component replaces |
| Codemod | `npx jscodeshift -t codemods/migrate.cjs --migration=<json> src/` | `maintenance.md` section 1: component moves, prop renames with value maps, token renames, all from data |
| Page coverage | `node coverage/measure.mjs <url> [--min 70]` | `governance.md`, Razorpay Blade's % Page Coverage. Components must render `data-ds-component` |
| Native verify (Mac) | `example/native/verify-mac.sh [ios\|android]` | `native-build.md` "The native verify command". iOS: a Swift package (`example/Package.swift`) with `DSButton` on the generated tokens, swift-snapshot-testing in light, dark, accessibility-XXXL and RTL, and SwiftLint custom rules with a fixture per rule. Android: a Gradle project (`example/native/android`) with `DsButton` on compose-foundation (no Material on the classpath), Roborazzi snapshots on Robolectric with accessibility checks, and a Konsist test that keeps product code to the system, fixture-tested. Needs Xcode, SwiftLint and the Android SDK; the cloud runs only the checks on the generated code (`test/native*.test.mjs`) |
| Pseudo-locale | `node scripts/pseudo-locale.mjs <messages.json> --locale en-XA\|ar-XB` | `i18n.md`. Only if localization is in scope |

## The example system

`example/` is the smallest system that passes every gate: two brands (the real one and a
throwaway second brand), light and dark, and two components, each with bindings, a keyboard
script, a test page and a registry entry: Button (interactive states) and Dialog (a modal
overlay: child parts, a scrim, focus moved in, kept in, and returned on Escape). Copy its shape:

```
tokens/design-system.resolver.json  DTCG Resolver Module 2025.10: sets, the brand and theme modifiers, resolution order
tokens/primitives.json              primitives a rebrand does not move: status hues, spacing, sizes, focus width
tokens/brands/<name>.params.json    the brand inputs; the only place a rebrand is authored
tokens/brands/<name>.json           generated from the params; never edited
tokens/semantic.json                every semantic token, with a $description, aliasing primitives
tokens/dark.json                    overrides for the dark context, same names
specs/<id>.bindings.json            one per component
specs/<id>.keyboard.json            the component's APG keyboard script
preview/<id>.html                   the page the accessibility checks open; generated CSS only
registry/registry.json              the allowlist, plus "system": name, skill name, source of truth
skill/handwritten.md                philosophy, judgment calls, traps: the part no generator writes
agents/                             generated AGENTS.md and skill; committed; checked by skill:check
build/                              generated; committed; checked by tokens:check
```

**The resolver.** Sets and modifiers follow the
[Resolver Module 2025.10](https://www.w3.org/community/reports/design-tokens/CG-FINAL-resolver-20251028/) and its [JSON schema](https://www.designtokens.org/schemas/2025.10/resolver.json), so
any tool that reads Resolver files reads this one. The playbook's own facts ride in
`$extensions["org.design-systems-playbook"]`, which other tools ignore: `"tier": "primitive"` on
the sets and modifiers whose tokens are primitives, and `"testOnly": ["second"]` on the brand
modifier, so the gates check the second brand in every theme and the build never ships it.

**Rebranding the example.** Change `tokens/brands/default.params.json`, then
`npm run tokens:build && npm run verify && npm run a11y`. No semantic token, binding or
component changes. A semantic token that must not move with the brand (the focus width here)
says so with `"brand": "fixed"` and a reason, or the second-brand gate fails it.

## Setting up a real repo

```
node <path-to>/starter/scripts/init-system.mjs <repo> --name "Acme" --package @acme/ui --platforms web
cd <repo> && npm install && npm run verify
```

One command writes a repo that passes its own checks from the first commit: the tools at the
root, the example system to replace, npm scripts pointing at the root, `PROGRESS.md`,
`CLAUDE.md`, `AGENTS.md`, the generated skill in `.agents/skills/` and `.claude/skills/`,
`eslint.config.js` and `.github/workflows/verify.yml`. If any of those files exists it lists them
and writes nothing. Commit `package-lock.json`; the workflow installs from it. Button and Dialog
arrive as `beta` with no accessibility passes on record: add a record only for a pass someone ran.
To take a newer playbook later, see `projects.md`, "Updating the playbook later".

`--platforms` picks which token files are generated: `web`, `ios`, `android`, comma-separated, all
three if left out. Pass `--android-package com.acme.ds.tokens` with Android. To change either
later, edit `system.platforms` or `system.androidPackage` in `registry/registry.json` and run
`npm run tokens:build`; it also deletes the output of a platform you drop.

Then:

1. Make the `verify` job a required check on the main branch. On a private repo this needs a
   paid GitHub plan (`projects.md`, "Setup, once").
2. Components go in `src/components/<id>/`, one folder per registry id. For native, add
   `--native <dir>` to the `progress:check` script.
3. Add types and tests to `verify` when the first component lands (`build-architecture.md`).
4. Point the agent hooks (`agent-hooks.md`) at the same commands.
5. Every breaking change adds a `migrations/<version>.json` for the codemod and a lint rule
   (`maintenance.md`).

## Limits, stated

- The native outputs cover colors, dimensions, type roles and per-component bindings.
  Elevation is not emitted on native yet; each generated binding file names what it skipped.
  Only Button has a native component; Dialog has generated bindings and no native view.
- `verify-mac.sh` needs a Mac with Xcode and the Android SDK. Record snapshot references once
  with `RECORD=1`, review the images and commit them; later runs fail on any pixel change.
- The ramp generator is a starting point, not Radix: lightness per step is a fixed table,
  steps 9 and 10 are solved from the seed until text on them passes 4.5:1. Tune the tables
  in `generate-foundations.mjs` at the Foundations gate, then lock them.
- The accessibility checks are layers 2 and 3 of 4. A clean run never makes a component
  `stable`; the recorded screen reader passes do (`accessibility.md`).
- The coverage meter and the accessibility checks need a browser (Playwright).
- The MCP server has no `get_recipe` or `get_golden` yet, because the example has no recipes
  or golden renders; add them with the first recipe (`agent-context.md`).
- Dialog uses the native `<dialog>` element: `showModal()` makes the page behind inert,
  Escape closes it and focus returns to the opener. The HTML spec lets focus pass to the
  browser's own UI from a modal dialog, so the keyboard script's `trapped` step accepts that
  and fails only focus that reaches page content behind it. Static usage counts per component and prop
  come from [react-scanner](https://www.npmjs.com/package/react-scanner).
- The vocabulary in `check-tokens.mjs` is `naming.md`'s starting set. Extend it in
  `tokens/vocabulary.json`, never by loosening the rule.
