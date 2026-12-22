# Agent-ready: screens in your look, on web, iOS and Android

`ai-agents.md` covers why agents need structured context, enforcement over prose, and the
always-on / on-demand split. This file goes one level down, for any system that wants
agents to **build new screens that look like this brand, not like default shadcn, default
Material or default SwiftUI**, on all three platforms. It covers the context package, the
recipe layer, golden screens, the MCP surface, the render-and-compare loop, and how native
code steers agents away from system defaults.

Researched December 2026. Vendor numbers are labelled (vendor); single studies are labelled
(single source); reasoning without a study is labelled (inference).

---

## Why agent output looks generic

**Treat generic output as missing context, not model weakness.** Anthropic names the
mechanism **distributional convergence**: models sample from the high-probability centre of
their training data, where safe design choices dominate (Nov 2025). A 2026 benchmark
measured it: model UIs scored 0.592 for originality against 0.764 for humans, and 0.581 for
creative range against 0.902 (Design Creativity Bench, single source, preprint).
Builder.io's framing is the same: without an index of your system the agent "falls back on
training data: common open-source libraries, default Tailwind or Shadcn styles."

**On native the centre of gravity is different, so the playbook's Tailwind argument does
not transfer.** What agents write by reflex:

- **SwiftUI:** `.buttonStyle(.borderedProminent)`, `.tint(.blue)`, `List` with
  `.insetGrouped`, `.font(.headline)`, `.padding()` with no argument,
  `RoundedRectangle(cornerRadius: 12)`.
- **Compose:** `androidx.compose.material3.Button`, `MaterialTheme.colorScheme.primary`,
  `Card(elevation = …)`, `16.dp` everywhere, `TopAppBar`, Roboto from the default
  `Typography()`.

Do not align native names with `MaterialTheme` the way web aligns with Tailwind. Use
prefixed design-system symbols exposed through the platform's own extension points (below),
then block the defaults.

**Components alone do not produce brand feel.** Indeed found its MCP "solves component
retrieval. It doesn't solve for quality." Two 2026 benchmarks show visual fidelity and
correct implementation separating: in TaoD2C-Bench, prop correctness averaged 37% F1
across eight models (best single model 44%); in MobileForge, models re-implemented
navigation chrome inline on every page, so color and sizing drifted across pages (both single-source preprints). Brand feel lives in
**composition**: recipes, golden screens, and rhythm built into layout components.

### The levers, ranked

No published ablation ranks these, so the order is (inference) from the evidence under
each row. Higher rows fix more of the generic look per unit of effort.

| # | Lever | What it fixes | Evidence |
|---|---|---|---|
| 1 | Real components, discoverable and mapped (registry, Code Connect, snippets) | Invented components, hand-built look-alikes | Strongest. Figma/Coinbase (in `ai-agents.md`); Atlassian +4.9% accurate code, -11% errors, -34% time; Storybook MCP +12.8% code usage, 2.76x faster, -27% tokens (one library, Reshaped). All vendor, all web |
| 2 | Enforcement in the loop (compile, lint, `validate`) | Raw values, system and Material leakage | Strong mechanism |
| 3 | Always-on foundations (token names with intent, scales, type roles) | Rhythm and color misuse | Indeed case study |
| 4 | Composition recipes plus golden screens | Layout, hierarchy, density, "feels like us" | Qualitative (Indeed, Primer, Salesforce), and the benchmark gaps above |
| 5 | Render-and-compare verification | Compiles but looks wrong | Vendor (Android CLI); analogous to self-reflection loops |
| 6 | Written principles | Taste the rows above leave open | Qualitative only |
| 7 | Reference screenshots as *input* | Layout fidelity | Mixed: helps decomposition, but invites pixel-matching with invented components (the Coinbase "stepper out of progress bars" case) |

**Use screenshots as verification targets, not primary input.** Give the agent the recipe
and components first, then let it compare its rendered preview with the golden. **Ablate
your own context layers** (protocol in `evaluation.md`) to get this ranking for your system,
because Salesforce's rule holds: "A skill that doesn't change results doesn't stay in
context."

**Plan for convergence inside your own system.** Once agents use the system, every screen
converges on its most common recipe. Give each recipe a few named variations
(`summary-header: compact | hero | media`) so variety is chosen, not improvised.

---

## The package: one source, many agent formats

**One structured source generates every agent-facing format.** This is Atlassian's
architecture (June 2026): schemas next to the code generate the MCP server, a skill and
`DESIGN.md`. It also dissolves `ai-agents.md`'s "live MCP vs compiled spec" contest: do both
from one source. For a three-platform system the source is a `registry/` folder of JSON,
and from it you generate:

- the skill (`SKILL.md` plus `references/`, Agent Skills format; Claude Code, Codex, Xcode
  27 and Android Studio read it),
- `AGENTS.md` routers at the root and per platform package (Android Studio's agent reads
  the `AGENTS.md` in the current directory and every parent, and loads skills from
  `.agents/skills/`; Coinbase's CDS ships one `AGENTS.md` per package),
- the MCP server's data,
- Figma library guidelines,
- optionally a `DESIGN.md` export for tools that want one (never as the source).

### File tree

```
<brand>-design-system/
├── AGENTS.md                         # router, ≤150 lines
├── CLAUDE.md                         # imports it: a line reading @AGENTS.md
├── registry/                         # THE SOURCE for every agent-facing format
│   ├── components/button.json        # one file per component, all platforms
│   ├── recipes/settings-screen.json  # slots, rhythm, density, states, variations
│   ├── tokens/agent-index.json       # generated: name, per-platform symbol, intent, pairs
│   └── rules.json                    # stable IDs, statement, check type, linter rule, fixture
├── specs/button.spec.md              # judgment JSON cannot hold
├── specs/button.bindings.json        # token-bindings.md
├── .claude/skills/<brand>-ui/        # generated copy of the next folder, for Claude Code
├── .agents/skills/<brand>-ui/
│   ├── SKILL.md                      # <5,000 tokens: hard rules, the loop, philosophy,
│   │                                 #   component NAMES per platform, token names, scales
│   ├── references/
│   │   ├── components-ios.md         # generated: name | import | variants | replaces
│   │   ├── components-android.md
│   │   ├── components-web.md
│   │   ├── tokens.md                 # generated from the agent token index
│   │   ├── recipes.md                # generated index, when to use each
│   │   ├── judgment.md               # decision trees, voice, brand moves (hand-written)
│   │   └── verify-{ios,android,web}.md
│   ├── scripts/verify.sh             # one command per platform, same as CI
│   └── assets/golden/settings-screen.{ios,android,web}.{light,dark}.png
├── mcp/                              # local server reading registry/; validate runs the real linters
├── ios/  android/  web/              # components, recipes with previews, lint
```

### What loads when

| Layer | Loads | Format | Contents |
|---|---|---|---|
| Router | Always (`AGENTS.md`) | Markdown, ≤150 lines | Commands, the hard rules, "load skill X" |
| Foundations | On skill activation | `SKILL.md` body | Names of every component per platform, token names with one-line intent, scales, type roles, the 3-5 philosophy sentences, the loop |
| Component contract | On demand | Registry JSON | Per-platform symbol, import, signature, valid variant combinations, states, slots, bindings, a11y, `when` / `whenNot` / `never`, `replaces`, examples |
| Recipes | On demand | JSON plus a golden per platform | Screen and section templates |
| Judgment | On demand | Markdown | Decision trees for look-alikes (Badge vs Chip), voice, brand moves |
| Golden references | On demand, for verification | PNG per recipe × platform × theme, plus source path | What right looks like |
| Rules | Enforced, not read | Lint config plus `rules.json` | Every rule with a checker and a fixture |

**Load by platform.** An agent editing SwiftUI should not spend context on React props: put
platform-neutral judgment in `SKILL.md` and one generated component table per platform in
`references/`. Size budgets follow the Agent Skills specification and live in
`handoff.md`.

### A registry entry, one component, three platforms

```json
{
  "id": "button",
  "layer": "atom",
  "status": "stable",
  "purpose": "Triggers an action that changes state. Not for navigation.",
  "when": ["Submitting, confirming or applying a change", "The single primary action of a screen"],
  "whenNot": [
    { "case": "Navigating to another screen", "use": "link-row" },
    { "case": "Toggling a setting", "use": "switch" }
  ],
  "never": [
    { "rule": "DS-ACTION-001", "text": "Do not place more than one primary Button per screen." },
    { "rule": "DS-STYLE-001",  "text": "Do not override color, radius or padding on an instance." }
  ],
  "variants": { "variant": ["primary", "secondary", "tertiary", "destructive"], "size": ["md", "lg"] },
  "validCombinations": [
    { "variant": "primary", "size": ["md", "lg"] },
    { "variant": "tertiary", "size": ["md"] }
  ],
  "slots": { "leadingIcon": { "type": "icon", "optional": true },
             "label": { "type": "text", "maxWords": 3, "case": "sentence" } },
  "states": ["default", "pressed", "focus", "disabled", "loading"],
  "bindings": "specs/button.bindings.json",
  "a11y": { "role": { "web": "button", "ios": ".isButton (system Button)", "android": "Role.Button" },
            "loading": "Announce 'Loading'; keep focus; block repeat activation" },
  "platforms": {
    "web":     { "symbol": "Button", "import": "import { Button } from '@brand/ui/button'",
                 "replaces": ["<button>", "shadcn Button"],
                 "snippet": "<Button variant=\"primary\" size=\"lg\" onClick={pay}>Pay now</Button>" },
    "ios":     { "mode": "style", "symbol": "DSButtonStyle", "import": "import DSKit",
                 "replaces": ["SwiftUI.Button with .borderedProminent or .bordered", ".tint(...)"],
                 "snippet": "Button(\"Pay now\", action: pay)\n  .buttonStyle(.ds(.primary, size: .lg))",
                 "preview": "DSKit/Button_primary_light" },
    "android": { "mode": "wrapper", "symbol": "DsButton", "import": "import com.brand.ds.components.DsButton",
                 "replaces": ["androidx.compose.material3.Button", "OutlinedButton"],
                 "snippet": "DsButton(text = \"Pay now\", onClick = ::pay, variant = DsButtonVariant.Primary)",
                 "preview": "com.brand.ds.components.ButtonPreviews.Primary_Light" }
  }
}
```

The fields that change agent choices:

- **`when` / `whenNot` as imperatives.** "Do not use small text for anything except
  captions" beats "use small text sparingly" (Figma's guidance).
- **`never`, each mapped to a rule ID** that lint enforces.
- **`validCombinations`.** Valid variant combinations are exactly what agents get wrong, and
  what Figma's MCP did not return as of Nov 2026.
- **`replaces`** (the system API this component replaces), so an agent that thinks
  "Toggle" finds the design-system type. Put it in the DocC / KDoc summary line too.
- **Stable rule IDs** (Salesforce: "A rule an agent can't source is a rule an agent will
  eventually break"). Agents cite them in PRs; evals count which fire.

### `AGENTS.md` outline

```
# <Brand> app: agent instructions
## Before you write UI
- Load skill `<brand>-ui`. It lists every component and token.
- Platform files: ios/AGENTS.md, android/AGENTS.md, web/AGENTS.md (stricter local rules win).
## Hard rules
1. If it is not in the registry, it does not exist. Never build a look-alike from shapes or modifiers.
2. No raw colors, sizes, spacing, radius, fonts or durations. The build fails on them.
3. No Material 3 or default SwiftUI control styling in feature code. Use the component listed under "replaces".
4. Build screens from a recipe. Pick the recipe first, then fill its slots.
5. Missing something? Call report_gap (or append to GAPS.md) and STOP. Do not improvise.
## Workflow, every UI change
pick recipe → compose from the system → build → render preview → compare with golden
→ verify <platform> → fix (at most 3 loops) → report remaining differences with rule IDs
## Commands
- iOS: ./scripts/verify.sh ios. Render: Xcode MCP RenderPreview.
- Android: ./gradlew lintFix && ./scripts/verify.sh android. Render: android preview render --fqn <Preview>.
- Web: pnpm verify. Render: Storybook or Playwright.
## Do not
- Edit generated files or snapshot baselines.
```

---

## Recipes: the layer where brand feel lives

**Add a recipe layer between components and screens, as data plus a compiled preview.** A
recipe is a named screen or section template with:

- slots, with the allowed components per slot and their cardinality;
- rhythm: which spacing token sits between which slots;
- density;
- hierarchy: which type roles, and how many;
- required states (`loading`, `empty`, `error`, `partial` for any list);
- named variations;
- a golden preview per platform, and a skeleton implementation.

Primer (`list_patterns` / `get_pattern`), Razorpay Blade (pattern docs), Salesforce (85
blueprints), Figma Make kits (`composition/`) and Indeed (four global recipes) all converged
on this layer. **The playbook's Templates gate produces the visuals for it, and the style board's expressive round its moments; recipes are what make
those approved templates reach agents** (`preview.md`).

```json
{
  "id": "settings-screen",
  "platforms": ["web", "ios", "android"],
  "slots": [
    { "name": "header",   "allow": ["screen-header"], "count": 1 },
    { "name": "sections", "allow": ["settings-section"], "count": "1..8",
      "children": { "allow": ["toggle-row", "link-row", "value-row"], "count": "1..12" } },
    { "name": "footer",   "allow": ["text-caption"], "count": "0..1" }
  ],
  "rhythm": { "between": "sections", "token": "space.gap.lg" },
  "density": "comfortable",
  "hierarchy": { "maxTypeRoles": 4, "titleRole": "type.headline.md" },
  "states": ["loading", "error"],
  "variations": ["default", "grouped-with-hero"],
  "golden": "assets/golden/settings-screen.{platform}.{theme}.png"
}
```

**Encode rhythm in layout primitives, not in rules about spacing.** If screens are built
from `Screen` → `Section` → `Stack` and the primitive owns the gap, the agent never chooses
a spacing value, so it cannot choose a wrong one (inference, consistent with Indeed
reducing 6,147 spacing-token occurrences to 6 tokens plus 4 recipes). Then lint for raw
spacing *and* for spacing tokens used outside layout primitives. Density works the same
way: `Screen(density: .compact)` sets an environment value (SwiftUI `EnvironmentValues`,
Compose `CompositionLocal`, a CSS data attribute) that every component reads.

**Golden screens are rendered from code, so they cannot drift.** Recipe previews
(`#Preview` / `@Preview` / Storybook stories) in a recipes target, snapshot-tested, exported
as PNGs per platform and theme into the skill's `assets/golden/`. They are the agent's
verification target and the human's L2 reference.

**Compile the visual philosophy into checkable rules.** `visual-language.md` owns the
procedure; every philosophy sentence becomes `rules.json` entries with a named checker, or
is marked `check: human` for L2 review.

---

## The MCP surface

**One local server, one registry, `platform` as an argument.** No public design-system MCP
documents SwiftUI or Compose output as of Dec 2026 (Primer, Atlassian, Salesforce, Carbon,
Blade, shadcn and Storybook are web), so a native team builds its own. Six to eight tools:

| Tool | Returns | Why |
|---|---|---|
| `list_components(platform)` | Names, one-line purpose, import | Cheap discovery |
| `get_component(name, platform)` | The registry contract for that platform only, including valid combinations and bindings | The contract |
| `search(query, platform, kind)` | Ranked components, recipes, tokens, icons by intent | Agents ask by intent ("settings toggle row"), not by name |
| `get_recipe(name, platform)` | Slots, rhythm, skeleton code, golden path, variations | The brand-feel layer |
| `find_tokens(intent or value, platform)` | Token, platform symbol, intent, pairs | Stops value-to-hex reasoning |
| `validate(code or path, platform)` | Violations with rule ID, message, fix | **Runs the same linters as CI**, never a re-implementation |
| `get_golden(recipe, platform, theme)` | PNG plus source path | Verification target |
| `report_gap(description, screen)` | A ticket or a `GAPS.md` entry | Turns "stop and report" into an action |

- **Local beats remote for native**, because `validate` needs the toolchain (SwiftLint, the
  SwiftSyntax checker, Android Lint, detekt).
- **Return snippets in platform idiom.** Figma's MCP describes designs in React-like form
  "because AI models know web code well"; your server returns the real SwiftUI or Compose
  call site.
- **Log every call.** The query log shows what agents look for and do not find: the
  cheapest gap data you will get, and an adoption signal.
- **MCP is never the only path.** The same data is generated into files, so CI agents and
  agents without MCP configured behave the same.
- **Runnable in `starter/`:** `mcp/server.mjs` implements the five tools the example can
  support (no recipes or goldens yet), with `validate` calling the CI ESLint rules and
  every call logged. Copy it and add the recipe tools with your first recipe.
- **Instructions marked mandatory are still optional.** Salesforce documents agents
  skipping a "mandatory" linter. Only CI or a hook makes a step mandatory; `agent-hooks.md`
  shows how to make `validate` run after every agent edit.

---

## The render-and-compare loop

Native agents can now see their own output. Xcode 26.3 (Feb 2026) let hosted agents capture
previews; Xcode's MCP exposes `RenderPreview` (secondary sources only for its output
format). Android's CLI renders a Compose preview to PNG with no emulator
(`android preview render --fqn`, Dec 2026; Google reports agents finishing UI tasks "up to
77% faster", vendor, no method published). Compose Multiplatform 1.12 ships an experimental
hot-reload MCP with screenshots and the semantics tree, but Compose Hot Reload runs only on
the desktop target, so it previews shared UI, not the Android app.

**The loop, stated in the skill for every platform:** build → render → compare with the
recipe's golden → `validate` → fix → repeat, **at most three times** → report remaining
differences with rule IDs, never "looks good". More iterations raise pass rates but drift
from the design, because the agent "fixes" by simplifying.

| Platform | Render | Compare | Rule check |
|---|---|---|---|
| iOS | Xcode MCP `RenderPreview`; in CI, snapshot tests (Linux CI cannot render SwiftUI) | Rendered vs golden; CI pixel diff on components | SwiftLint + SwiftSyntax checker via `validate` |
| Android | `android preview render`; for Compose Multiplatform, the hot-reload MCP on the desktop target | Same; Roborazzi in CI | Android Lint (run `lintFix` first) + detekt |
| Web | Playwright or Storybook | Visual baselines | ESLint; Storybook tests incl. a11y |

- **Pixel diff for components, checklist for screens.** Components have approved baselines.
  A new screen has none, so compare it against the recipe's golden with a fixed checklist
  (hierarchy, rhythm, primary action, states present, theme), not "does it look on-brand?".
- **Write every lint message as the fix** ("Replace `Color(0xFF1A73E8)` with
  `DsTheme.colors.backgroundAccent`. See DS-COLOR-002.") and ship auto-fixes where the
  mapping is mechanical, so the agent runs the fixer first and reasons only about the rest.
- **Never accept the agent's rationale as evidence.** About 25% of stated design rationales
  were not implemented across five tools (Design Theater, preprint). Score the artifact.
- **An LLM judge for brand fidelity is triage, not a gate.** Multimodal-judge agreement with
  humans is moderate (Pearson about 0.7) and weakest on aesthetic pleasure and
  "interesting", the dimensions that define brand (measured with 2024-25 models; re-verify).
  Use it pairwise against the golden with a checklist, calibrate it on about 20
  human-labelled pairs first, and route disagreements to people.

---

## Native: steering the idiom

### Android: make it a classpath fact, then lint

1. **Material 3 is not on feature modules' classpath.** `:ds-components` takes `material3`
   as `implementation`; features cannot import it, so an agent writing
   `import androidx.compose.material3.Button` gets a compile error, the strongest possible
   signal (`native-build.md`).
2. **Populate `MaterialTheme` from design-system tokens anyway**, inside `DsTheme`, so any
   Material component that slips through renders near-brand. This hides leakage in
   screenshots, so track leakage as a metric too.
3. **Lint detectors with agent-facing explanations and `LintFix`** (`native-build.md`), so
   `./gradlew lintFix` fixes the mechanical cases.
4. **`@RequiresOptIn` for the system's own escape hatches** (`@OptIn(DsRawColorApi::class)`):
   an agent must write it explicitly, so it shows in the diff.
5. **`@Deprecated(level = ERROR, replaceWith = ReplaceWith("DsButton(...)"))`** on legacy
   APIs gives IDE agents a machine-applicable migration.

### iOS: system APIs cannot be removed, so steer the idiom

6. **Express the system through SwiftUI's extension points, so the reflexive idiom is
   correct.** Static style members (`.buttonStyle(.ds(.primary))`, `.toggleStyle(.ds)`),
   `ShapeStyle` extensions (`.foregroundStyle(.dsTextMuted)`), `Font` members built on
   Dynamic Type (`.font(.dsBodyMd)`), a `.dsPadding(.md)` modifier, an environment theme.
   Agents already write `.buttonStyle(...)`; this lands it on the system and keeps system
   accessibility semantics.
7. **Shadow the worst defaults in feature modules** with
   `@available(*, unavailable, message: "Use DSToggle or .toggleStyle(.ds); see DS-CTRL-004") typealias Toggle = SwiftUI.Toggle`,
   generated into each feature module by a build-tool plugin. The escape hatch is the
   module-qualified `SwiftUI.Toggle`, which is greppable. **(inference, untested: pilot it
   with a fixture that proves the message appears.)** Do not shadow member functions such
   as `padding(_:)`; that produces ambiguity, not clean errors. Leave those to lint.
8. **Keep primitive colors out of feature-visible asset catalogs.** Xcode generates symbols
   for asset colors and agents will find them.
9. **Prefix every public symbol** so "type DS and autocomplete" lists the whole system.

### Both platforms

10. **Every component and recipe ships previews that compile standalone with sample data**,
    named `<Name>_<variant>_<theme>`. Agents copy previews as examples and render tools
    address them by name. Apple's WWDC26 agent-prototyping session uses one named preview
    per variation as the unit of iteration.
11. **Tell design-to-code tools the target stack.** Figma's MCP returns web-shaped structure
    for every target; say "generate this in SwiftUI using DSKit" and point at the registry.
    Code Connect templates put your real `DsButton(...)` in the response, and per-component
    "instructions for MCP" can carry each component's one or two `never` rules (generate
    that text from the registry). Name Figma recipe frames identically to
    `registry/recipes/*` so "build the Settings recipe" means the same thing in both.

---

## Contested

- **Many small MCP tools vs few broad ones.** Primer exposes about 20; Atlassian reports
  26% fewer tool calls as a win. Start with six to eight and add tools only with an eval
  showing gain.
- **Skill files vs MCP as the primary channel.** Files work offline, in CI and in every
  IDE; MCP can validate and stays current. Generate both from one source.
- **Recipe rigidity.** Strict recipes produce sameness, loose ones drift. Named variations
  plus `report_gap` is the middle.
- **Wrap or style SwiftUI controls.** Styling fits the agent's prior and keeps platform
  behavior; wrapping gives a closed API that is easier to lint. Most mature systems do
  both; record the choice per component (`ios.mode`).
- **Shadowing system names on iOS** surprises engineers. The custom message mitigates it;
  some teams will reject it, and lint is the fallback.
- **Can "feel" be checked at all?** Partly. Counting rules are proxies; some of it stays
  human (L2).

## Items to re-verify

- Xcode `RenderPreview` output format, and whether Xcode itself reads `AGENTS.md`.
- The "77% faster" Android CLI claim (vendor, no method; Google blog, 15 Dec 2026).
- The Swift `@available(*, unavailable)` shadowing technique, with a fixture on Xcode 27.
- Atlassian and Storybook MCP numbers (vendor, no published method).
- The 2026 benchmark preprints (Design Creativity Bench, TaoD2C-Bench, MobileForge, Design
  Theater): check the arXiv versions before quoting numbers.
- Multimodal-judge reliability with 2026 models.
- Whether Design Theater (arXiv 2607.22928) has a peer-reviewed version; an AIES listing
  exists but could not be read.
