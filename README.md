# Design Systems Playbook

An agent skill for designing and building design systems from scratch, for products at
10,000+ users spanning B2B, B2C, and internal tools. Web (React and TypeScript) by default,
with dedicated guidance for native iOS (SwiftUI) and Android (Jetpack Compose) apps.

Built for 2026 and beyond: AI agents write a meaningful share of UI code, designers work
increasingly in code, and the design tool is a view onto the system rather than its
database.

## Install

- **claude.ai, the desktop app and Cowork:** run `node tools/package-skill.mjs`, then upload
  `dist/design-systems-playbook.skill` under Customize > Skills. If the picker accepts only
  `.zip`, rename the file; it is a zip.
- **Claude Code:** clone this repository to `~/.claude/skills/design-systems-playbook`, and
  `git pull` there to update. To use it in one project only, clone it into that project's
  `.claude/skills/` instead.

An uploaded copy does not update itself: package and upload again after a change.

## How it loads

`SKILL.md` is the entry point. It routes to `references/` on demand rather than preloading,
so cost scales with what you actually use:

| Level | Loads | Cost |
|---|---|---|
| Metadata (name, description) | Always, in the system prompt | ~120 tokens |
| `SKILL.md` | When the request matches | ~9,300 tokens |
| A reference file | Only when routed to and read | 0 until opened |

A typical task lands around 10-15k tokens. All the files at once is ~149k, which only
happens on a full end-to-end build across every platform.

## Map

```
1. DISCOVER   discovery.md            what to ask before deciding anything, including
                                      brand color, component style refs, logo, motion

2. DECIDE     tokens.md               tiers, dark mode, theming, pipeline
              color.md                hue count, ramp depth, the three-palette model
              visual-language.md      type, grid, icons, motion, delight, content
              naming.md               token grammar, per-platform spellings, agent metadata,
                                      ARIA-aligned component names
              token-bindings.md       how tokens attach to components, states, binding gates
              components.md           canonical inventory, build order, API design
              mobile-web.md           scaling across viewports, touch, viewport units, inputs
              native-design.md        iOS and Android: what the OS enforces, native chrome vs
                                      brand, Dynamic Type, insets, adaptive layout, haptics
              i18n.md                 only if discovery opts in: RTL, logical properties,
                                      text expansion, type per script, pseudo-locales

3. BUILD      orchestration.md        fan out to subagents, verify on return
              projects.md             running the build in a Claude Code Project: setup,
                                      thread split, gates closed by a merge
              build-architecture.md   file shape, layer boundaries, the verify gate,
                                      packaging the web library for many teams
              native-build.md         tokens to Swift/Kotlin, component APIs, catalog app,
                                      snapshot tests, compiler-level enforcement, parity
              ai-agents.md            agent-consumable delivery and enforcement
              agent-context.md        screens in your look on every platform: registry,
                                      recipes, golden screens, MCP, render-and-compare loop
              agent-hooks.md          agent hooks: the verify checks at edit time, starter
                                      scripts, shipping hooks for several agents
              ../starter/             runnable tools: new-repo setup, foundations
                                      generator, token build, gate-approval check,
                                      gates, second-brand test, a11y checks, skill
                                      generator, MCP server, lint rules, codemod, page
                                      coverage, pseudo-locale, with tests

4. DELIVER    style-board.md          the Direction gate: a commentable style board
              foundations-playground.md  live controls that tune the tokens
              preview.md              staged gates: Foundations, Core, System, Templates,
                                      and "what changed" on every new round
              designer-library.md     Elyx or Figma: the user chooses, and the library grows
                                      from the code, component by component
              handoff.md              Storybook, PROGRESS.md and its live progress map,
                                      generated skill file

5. GOVERN     governance.md           team models, the case and staffing, reporting up,
                                      adoption, why systems die

6. VERIFY     evaluation.md           does it work, and is it sufficient
              accessibility.md        keyboard tests, the screen reader matrix, what
                                      "stable" requires
              audit.md                auditing an existing system: intake, procedure,
                                      report, migration

7. MAINTAIN   maintenance.md          after launch: migrations with every breaking change,
                                      visual versioning, lifecycle, drift, support rotation
              rebrand.md              change the brand without rebuilding components:
                                      the four rules, the second-brand test, rollout
```

## The order that matters

Discovery is not optional and comes first. Then the user approves the system in small
steps, each gate named for what it judges, so a wrong colour is caught before anything is
built on it. The preview comes **before** production code and grows to the **complete**
component inventory, because that is where completeness is proven. The system is approved
before page templates are even discussed.

```
discover (platforms: web / iOS / Android / all; options for taste questions) -> inventory
         -> style board: references and options, commented on  -> DIRECTION GATE
         -> visual language -> tokens -> naming
         -> preview, foundations section                       -> FOUNDATIONS GATE
         -> key components live (native: catalog app starts)   -> CORE GATE + DEVICE CHECK
         -> preview grows to the complete base system          -> SYSTEM GATE
         -> ask about templates, collect page list and real content
         -> templates preview                                  -> TEMPLATES GATE
         -> build from scratch: React / SwiftUI / Compose -> enforcement -> Storybook or catalog app
            (each merged component also goes into the designer library: Elyx or Figma)
         -> recipes and golden screens -> generated skill
         -> ship -> held-out test
```

## Output

A working design system in code, not a strategy document: DTCG tokens with a deterministic
build script, an interactive single-file HTML preview covering the full inventory,
components on headless primitives, a registry allowlist, CI enforcement (raw values, layer
boundaries, spec existence, token drift, semantic headings, anchor integrity), a published
Storybook with a story per variant and state, a `PROGRESS.md` tracking every item, and a
generated skill file so the system can be used without rediscovering it.

The tools the references describe ship as working code in `starter/`: a command that
sets up a new repo passing its own checks, a check on the approval gates, a foundations
generator that turns a few brand inputs into tokens, a token build that reads a DTCG 2025.10
Resolver file and writes CSS (tokens and per-component binding code), iOS and Android outputs
with a drift check, the token, binding, second-brand and registry gates, axe-core and
keyboard-script accessibility checks, a generator for the system's own agent skill and
`AGENTS.md`, a local MCP server, a layer audit, ESLint rules, a data-driven codemod, a
page coverage meter and a pseudo-locale generator, each with a test that makes it fail on
purpose. The example system carries a throwaway second brand through every gate, so the
rebrand promise is checked on every commit.

## Opinions worth knowing before you use it

- **Central capacity is non-optional.** Nathan Curtis publicly retracted his own influential
  framing that favored federated teams. Federated is a facet you add later, never a model
  you choose.
- **Delegate by default.** Past roughly 6 components, building serially is a failure mode.
- **Decide hues, then take the whole ramp.** Roughly 60-85 primitives. Truncating a ramp is
  worse than generating it, because a missing step gets improvised into existence.
- **Three palettes, one foundation.** UI, categorical, and illustration optimize for
  different things and must not be merged.
- **Platforms first, then build from scratch.** Discovery opens with web, iOS, Android or
  all; that picks the guides. Components are built from scratch on every platform, with
  no component library underneath.
- **A fixed base set of 21 components.** Drawn from prevalence across published systems,
  required on every platform with the same names, anatomy and states, so systems built with
  the playbook do not drift.
- **Gates prove discipline, never sufficiency.** Only building a real screen tells you the
  system is complete.
- **Native chrome, brand in content.** On iOS and Android the OS now enforces Liquid Glass,
  edge-to-edge and adaptive layout. Bars, sheets and pickers stay native; the brand lives
  in content components, type, illustration and copy.
- **One token name, every platform's spelling.** Property-first names stored as segments,
  modes never in the name, and one bindings file per component that generates the CSS,
  Swift and Kotlin styling code.
- **Agent-ready means recipes, not prose.** Components stop invented UI; recipes, golden
  screens and rhythm built into layout primitives are what make an agent's screen look
  like yours instead of default Material, SwiftUI or shadcn.

## Sources

Primary sources throughout: Nathan Curtis / EightShapes, Brad Frost, Radix, Material 3, IBM
Carbon, Shopify Polaris, Adobe Spectrum, GitHub Primer, Atlassian, Razorpay Blade,
Indeed, W3C DTCG, WAI-ARIA APG, Figma's Code Connect evals, Sparkbox survey data,
Apple's Human Interface Guidelines and WWDC sessions, Android Developers and Material 3
docs, AndroidX source, Uber Base, Coinbase CDS, Salesforce SLDS, and published
practitioner postmortems. Contested points are flagged where experts genuinely
disagree, and single-study findings are labeled as such.

## Maintenance

`references/ai-agents.md`, `agent-context.md` and the two native files are the most
time-sensitive. The OS enforcement table in `native-design.md` changes every June (WWDC)
and May (Google I/O); each native and agent file ends with an "Items to re-verify" list.
`references/ai-agents.md` is the most time-sensitive web file. Its tooling claims, survey data,
and product specifics should be re-verified periodically. The underlying principles
(structured context beats raw context, coverage predicts output quality, registries beat
prose) are more durable than any tool named in it.

**The playbook checks itself.** `tools/check-playbook.mjs` runs in CI with the starter's
tests: every file a doc names exists, every relative link resolves, every reference is
routed from `SKILL.md` and listed in the map above, and the sizes stated here are current.

**Known weakness:** numbers that appear in more than one file drift when one is corrected.
`color.md` is the single source for palette sizing and `components.md` for the inventory;
other files should defer rather than restate. This has already caused one real failure.

**`SKILL.md` is longer than the 5,000-token budget `handoff.md` sets for generated skills**
(about 9,300 tokens, 397 lines). That is a deliberate choice for this playbook: its fast
decision table is what stops an agent from skipping the references, and it stays under the
500-line guide. `tools/check-playbook.mjs` fails CI when the sizes stated here drift more
than 15% from the files.

**Native guidance is research, not yet field-tested.** It was assembled from primary
sources in December 2026 and has not been used on a real native build.

**Not yet validated end to end on a full build.** Discovery has been cold-tested several
times. The token-compilation and Storybook phases are where gaps are most likely to surface
next.
