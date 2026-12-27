---
name: "design-systems-playbook"
description: "Use when starting, planning, auditing, or reviewing a design system: token architecture, light/dark theming, color palettes, naming conventions, which components to build, governance, and how to make the system consumable and enforceable for AI coding agents. Web (React and TypeScript) by default; native iOS (SwiftUI) and Android (Jetpack Compose) through the native references. Built for products at 10,000+ users spanning B2B, B2C, and internal tools. Read before proposing any design-system structure, and before advising a designer of any level."
---

# Design Systems Playbook

## Work in three phases. Do not skip phase 1.

**Answering one bounded question** ("how should I structure dark-mode tokens?")? Read the
one relevant reference, answer it, state your assumptions, and stop. Do not run discovery
and do not propose a build. The routing table below is the index.

**Auditing an existing system rather than building one?** Go straight to
`references/audit.md`. It has its own intake, a reduced discovery scope, and a report
template. An audit is a valid terminal deliverable, not a prelude to a rebuild.

**Marketing sites and landing pages are out of scope.** This playbook covers product UI.
If a team later builds a marketing site on the system, it imports the same tokens and
components and adds its own scale steps on top; it never redefines a token the product uses.

```
1. DISCOVER  ->  establish context you cannot observe      references/discovery.md
2. DECIDE    ->  make the calls, using the tables below    references/*.md
3. VERIFY    ->  test that it works and is sufficient      references/evaluation.md
```

**The most common failure of an agent using this skill is jumping straight to phase 2.**
A token architecture proposed before you know whether the product is multi-brand,
cross-platform, or regulated is a guess wearing the costume of expertise.

If the user has not given you that context, ask. One batch of questions, with your
proposed defaults attached so they can reply "defaults are fine." `discovery.md` has the
eight architecture questions, a languages question (3a) and a design-tool question (7a) plus a
visual-direction set, roughly 20 in one batch (ten more when iOS or Android is in scope), the defaults to assume
when you get no answer, and the things you should decide yourself rather than ask about. **Taste questions get 2 to 4
options with a default and "something else"; facts get open questions.** Visual direction is then settled on a
commentable style board, not in chat (`style-board.md`).

---

## What you actually deliver

**A working design system in code, not a document about one.** Documentation is a
byproduct, generated from the source where possible. If the output is a slide deck, a PDF,
or a design file nobody imports, you have produced a design system that does not exist.

The artifact set, in build order:

| Phase | Artifacts | Done when |
|---|---|---|
| **Discovery** | Written context summary, corrected by the user. Stated assumptions. Which reference sources the style board will use. | The user has confirmed or corrected it, explicitly |
| **Direction** (`style-board.md`) | A style board: one commentable artifact canvas of references and options, real app screens first, in up to six rounds (screens, actions and inputs, content, overlays and navigation, feedback and data, expressive moments), with live sketches after each approved round. Visual philosophy in 3-5 falsifiable sentences and a decisions table in `design/direction.md`. | **Direction gate** passed |
| **Foundations** | `tokens.json` (DTCG). A **deterministic build script** compiling it to CSS custom properties and any platform outputs. Color ramps, type roles, spacing, radius, motion, elevation. Contrast audit across every token pairing in every theme. Rendered as the first section of the preview. | Contrast audit passes; **Foundations gate** passed |
| **Core** | The key components from the style board, built on the tokens in the preview, every variant and state. On native, the first batch and the catalog app. | **Core gate** passed; first **Device check** on native |
| **Preview** (`preview.md`) | **One self-contained HTML file that grows to the COMPLETE inventory**, published as a commentable artifact, sectioned by atomic layer, fully interactive, motion running, every variant and state, theme toggle, real content, the company logo, plus one composed screen as a sanity check. | Every component that will exist is visible and judgeable |
| **Approval** | **System gate**: an explicit yes on look, feel, motion, and completeness. | Recorded. **Full component build does not start before this.** |
| **Components** | React components on headless primitives, uniform file shape per component, every interaction state, `registry.json` allowlist. | A screen can be built from them without inventing anything |
| **Storybook** (`handoff.md`) | A story file per component: CSF3, `autodocs`, `argTypes` with controls on every prop, one story per variant and per state, `play` functions for interactions, theme switcher, a11y passing. Published to a URL. | Every component is explorable and interactive by someone who did not build it |
| **Native catalog** (native only, `native-build.md`) | Previews per variant and state, an installable catalog app per platform from the Core gate on, a CI snapshot gallery, a parity matrix. A **Device check** on the catalog app after every native batch. | Every native component is explorable on a device by someone who did not build it |
| **Designer library** (`designer-library.md`) | The system in the design tool the user chose, **Elyx or Figma**, generated from the code: tokens after the Foundations gate, then each component once its code merges. | A designer who did not build it makes a screen from it, and a hand-edited value fails the drift check |
| **Bindings** (`token-bindings.md`) | One bindings file per component (part × property × variant × state → semantic token); CSS, Swift and Kotlin binding code generated from it. | Every component resolves on every platform; contrast passes through the mapping |
| **Enforcement** | Lint rules (no raw values, registry-only imports). Off-scale utilities that fail to compile. CI wiring. A fixture test per rule. Automated a11y checks and a keyboard test per interactive component (`accessibility.md`). Agent hooks and a git pre-commit that run the same checks at edit time (`agent-hooks.md`). Start from the runnable gates, lint rules and codemod in `starter/`. | CI fails on a raw hex, and every rule and hook has been observed to fire |
| **Docs** | A page per component: anatomy, live example, props table, all states, a11y notes, content guidance, do/don't. | A new engineer can use a component without asking anyone |
| **Recipes** (`agent-context.md`) | Screen and section recipes as data (slots, rhythm, states, variations) plus golden renders per platform and theme, from the approved templates. | A cold agent builds a held-out screen by picking a recipe |
| **Generated skill file** (`handoff.md`) | A `SKILL.md` entry plus generated `references/`, part generated from the registry (allowlist, tokens, scales, so it cannot drift) and part hand-written (philosophy, judgment calls). States the source of truth and the never-invent rules. A thin `AGENTS.md` router points at it. | Regenerating is one command, and a cold agent builds a compliant screen from it |
| **Verification** | Held-out test result with an objective score. A gap inventory. Coverage baseline instrumented. | You know what your system is missing, in writing |
| **Maintain** (post-launch, `maintenance.md`) | Not a v1 gate. A migration (lint rule plus codemod) with every breaking change, a versioning policy that covers visual change, lifecycle statuses with entry criteria, drift checks at the PR, on a schedule and in design files, a support rotation. | Adopters upgrade without breaking, and drift is seen within a week |
| **Throughout** | **`PROGRESS.md`**, created once the inventory is settled and updated at every batch and gate. Orchestrator writes it; subagents report and it ticks after verifying. Rendered for people as a **live progress map** artifact, regenerated at every tick, never hand-edited. | A fresh session can resume from one file; anyone can see where the build is |

**Definition of done for v1:** someone who was not involved in building it can produce a
new screen entirely from the system, CI blocks a raw hex, the held-out test scores above
90% component reuse with zero invented components, and **coverage instrumentation is wired
and returning a number on a test page.**

Coverage *in production* is a post-launch milestone, not a v1 gate. A greenfield system has
no production consumers on day one, so requiring it would make v1 unreachable. What you can
require at v1 is that the measurement works.

**Scope honestly.** If the user asked for a plan, deliver phases 1-2 plus a roadmap and
say so. If they asked for a design system, the default is the full set. Never let the
engagement end at Discovery and call it a design system, and never produce documentation
for components that do not exist.

---

## Routing

| Read this | When you are deciding |
|---|---|
| `references/discovery.md` | What to ask before anything else. Start here. |
| `references/mobile-web.md` | Mobile-first defaults, container queries, viewport units, touch, input quirks |
| `references/tokens.md` | Tiers, dark mode mechanics, theme axes, pipeline, non-color tokens |
| `references/color.md` | Ramp construction, OKLCH, WCAG/APCA, palette composition |
| `references/visual-language.md` | Typography, grid and responsive, iconography, motion, state design, content and voice |
| `references/naming.md` | Token taxonomy, component names vs ARIA, variant and prop naming |
| `references/components.md` | Canonical inventory, interface inventory method, build order, API design |
| `references/build-architecture.md` | Uniform component file shape, layer dependency rules, the verify pipeline, shipping the web package to many teams |
| `references/governance.md` | Team models, making the case and staffing, what to report to leadership, contribution, adoption, why systems die |
| `references/maintenance.md` | **After launch:** migrations shipped with breaking changes, visual versioning policy, lifecycle criteria, drift detection, support rotation |
| `references/rebrand.md` | **Surviving a rebrand:** what tokens carry and what they cannot, the four rules (bind every visual property, intent-named props, role-named type, derived brand inputs), the second-brand test, shipping a new brand mode |
| `references/ai-agents.md` | Agent-consumable delivery, enforcement, specs-as-data, Figma's real position |
| `references/orchestration.md` | Running the build with subagents: what to parallelize, ownership, verification |
| `references/projects.md` | **Running the build in a Claude Code Project** or across several cloud sessions: setup, thread split, gates closed by a merge, why repo hooks do not run there |
| `references/style-board.md` | **The Direction gate:** the commentable style board, reference sources (Mobbin MCP, Pinterest), the six rounds, live sketches, expressive moments |
| `references/foundations-playground.md` | **The Foundations gate's playground:** bounded live controls that re-run the token generator in the page, live contrast, presets, locking settings into `foundations.params.json` |
| `references/preview.md` | The staged gates (Direction, Foundations, Core, System, Templates, Device check), the growing preview, and each gate's questions |
| `references/handoff.md` | Storybook definition of done, `PROGRESS.md` and its live progress map, the generated skill file |
| `references/naming.md` (tokens) | Token grammar and vocabularies, per-platform spellings, agent metadata |
| `references/token-bindings.md` | How tokens attach to components: bindings files, states, generated binding code, binding gates |
| `references/native-design.md` | **Native iOS/Android design:** what the OS enforces, native chrome vs brand, type roles to text styles, targets, insets, adaptive layout, native inventory, haptics |
| `references/native-build.md` | **Native iOS/Android build:** tokens to Swift/Kotlin, component APIs, catalog app and the Device check, snapshot tests, compiler-level enforcement, parity |
| `references/designer-library.md` | **Elyx or Figma for designers:** how to choose, when each part is built, and generating the library from the code on either path |
| `references/agent-hooks.md` | Agent hooks: running the verify checks before and after each agent edit and before it finishes, starter scripts, shipping hooks for several agents |
| `references/agent-context.md` | Agent-ready on every platform: the context package, recipes and golden screens, the MCP surface, the render-and-compare loop, steering native agents off system defaults |
| `references/accessibility.md` | **Testing accessibility beyond automation:** the APG pattern per component, keyboard tests, the screen reader matrix, what `stable` requires, recording passes in the registry |
| `references/i18n.md` | **Only if discovery opted in** to several languages, RTL or non-Latin scripts: logical properties, what flips, text expansion, type per script, pseudo-locales |
| `starter/README.md` | **Runnable tools:** one command that sets up a new repo, token build and drift check, token, binding and registry gates, layer audit, ESLint rules, codemod, page coverage, pseudo-locale. Copy, do not rewrite |
| `references/audit.md` | **Auditing an existing system.** Intake (ask for the repo), procedure, report template, migration |
| `references/evaluation.md` | Whether the system works, and whether it is sufficient |

Read the file for the decision in front of you. Do not preload all of them.

---

## Seven rules that override everything below

**1. A design system is downstream of the product.** Never start from another system's
component list. Start with an inventory of real screens. Copy architecture, not catalogs.
The one fixed list is the **base set** of 21 components in `components.md`, drawn from
prevalence across published systems and required everywhere so systems do not drift.

**2. A design system is a product, not a project.** Vision, roadmap, release process,
support channel, success metric. Without those it stalls the moment its founding team
gets reassigned.

**3. Ship a small real slice before architecting the whole thing.** Almost every failure
mode traces back to building the complete taxonomy before anyone outside the core team
used any of it.

**4. Enforcement beats documentation, and it is not optional once agents write code.** An
agent inventing a component does not throw an error. It produces working, type-checking,
correctly-rendering code that quietly is not your design system. If a rule exists only in
prose, it does not exist. On native, prefer making the violation unresolvable (access
control, module classpath) over linting for it. `ai-agents.md`, `native-build.md`

**5. Gates prove discipline, never sufficiency.** Every automated check asks "did you use
the system correctly." None asks "was the system enough." Only building a real screen and
comparing it side by side answers that. `evaluation.md`

**6. Delegate by default. This is not optional.** For any build past roughly 6 components
or 8 files, **you MUST run as an orchestrator and fan work out to subagents.** Doing it
serially in one session is a failure mode: it is slower, it burns your context on
implementation detail, and quality degrades on the later components because the context is
full by then. Announce the plan before dispatching. The orchestrator keeps the user
conversation, the token source, the registry, naming, and every decision. Subagents get
**exclusive file ownership, the spec inline, and an explicit return format.** Verify the
artifacts on return, never the self-report.

**The one thing this rule does not license: spending the user's money without asking.**
Covering the whole canonical inventory runs roughly 60-75 dispatches, and a lean included
set far fewer, but either way it is a real cost. If subagents are unavailable or the user
has not opted in, say so and build serially in checkpointed batches of 3-5 instead of
silently burning budget. Delegation is the default execution mode, not a standing
authorisation. `orchestration.md`

**7. Lead with design, land in code.** A system built only from architecture and
enforcement will be correct and generic. Decide the visual language deliberately
(`visual-language.md`), then express every decision as a token, prop, or documented
constraint. The test for any craft guidance: **could a developer or an agent implement
this without a follow-up question?** "Generous whitespace" fails. "24px between form
fields" passes.

---

## Order of operations

1. **Discovery.** In the first batch, ask **which platforms: web, iOS, Android, or all.**
   The answer decides which references apply and whether tokens need a platform-neutral
   source (`discovery.md`). Then context, constraints, who maintains it, who writes the code,
   and which reference sources they have (Mobbin, Pinterest, their own screens). Taste
   questions come with options; facts are asked openly.
2. **Interface inventory** of the live product, cross-disciplinary, time-boxed. Before the
   component list is final, **map two or three real screens to it** and list the gaps.
   `components.md`
3. **Direction gate: the style board.** One commentable artifact canvas, up to six
   rounds (two for a small scope) of real screens, references and options, live sketches of
   each approved round, and an expressive-moments round. Ends in the visual philosophy and a decisions table. `style-board.md`
4. **Visual language.** Type roles and scale, grid and breakpoints, density per surface,
   icon grid and stroke, motion intent, voice, all from the approved direction. Do this
   *with* tokens, not after. `visual-language.md`
5. **Semantic tokens first, then generate only the primitives they point at.** Light mode
   first. **Read `color.md` before generating any ramp.** It is the single source for
   palette sizing: 60-85 *colour* primitives, plus non-colour scales budgeted separately in
   `tokens.md`. Count hues, not total primitives. **Dark mode as a second authored value
   set**, never an inversion. **Lock naming**: renaming after adoption is a breaking change.
6. **Foundations gate.** The foundations rendered as the first section of the preview,
   as a **playground**: bounded live controls that re-run the token generator, so the
   user tunes instead of describing, then locks the settings. `foundations-playground.md`.
   From here on, every new round opens with **what changed**. `preview.md`
7. **Core gate.** The key components from the style board, their specs and bindings written
   first, then built properly on the tokens, every variant and state. **Rebuild the mapped
   screens with them** before asking for the gate. **If iOS or Android is in scope**, build them as the first
   native batch, ship the catalog app, and hold the first **Device check** on a phone;
   repeat the check after every native batch. `preview.md`, `native-build.md`
7a. **System gate.** The preview grows to the complete base system (foundations, atoms,
   molecules, organisms, layout primitives, one composed screen). **No page templates.**
   This is where completeness is proven. If a component is not in the preview, it will be
   forgotten. `preview.md`
7b. **Ask whether they want page templates, and collect input.** Page list, screenshots,
   references, real content. The answer may be no. Then the templates preview and the
   **Templates gate**. A template may never introduce a new component. `preview.md`
8. **Build the components from scratch**, for each platform in scope, only after the
   System gate. No component library underneath. On web, unstyled accessibility
   primitives (React Aria or Radix) may supply behavior only; every line of styling and
   API is yours. `preview.md`, `components.md`, `build-architecture.md`
8a. **Designer library, component by component**, in the tool the user chose: Elyx or Figma.
   Its tokens go in once the Foundations gate passes (ask then if discovery left the choice
   open); each component follows when its code merges. `designer-library.md`
9. **Enforcement layer before generated screens.** Registry, lint, layer boundaries,
   off-scale values that fail to compile, binding gates. On native, access control and
   module boundaries first. Generation before enforcement amplifies drift.
10. **Storybook** (web), one story file per component, published to a URL. **Catalog app
    and snapshot gallery** (native).
11. **Generate the system's own skill file** so designers and agents can use it without
    rediscovering it. `handoff.md`
12. **Ship, instrument coverage, iterate.**
13. **Held-out test.** Fresh agent, screenshot from a *different* product, existing
    components only, once per platform. The deliverable is the inventory of what your
    system lacks.

Dark mode is authored in step 5 and judged at the Foundations gate; the semantic layer must
assume it exists from the start. Retrofitting onto
components that consumed primitives means re-touching every state.

---

## Fast decision table

**A rule this table must follow, because breaking it has caused five real failures.**
`SKILL.md` is the only file guaranteed to load. Every row here that *abbreviates* a rule
living in a reference file can silently override that reference, because the reference may
never open. So:

> **Can this row ever disagree with its reference file? If yes, point at the file instead of
> restating it. If no, state it.**

Self-contained decisions (Dialog not Modal, no hand-rolled Combobox) are safe to state:
nothing elsewhere can contradict them. Counts, inventories, budgets, and anything with a
derivation belong to their reference file and appear here as a pointer only. When you edit
this table, apply that test to the row you touched.

| Question | Default |
|---|---|
| How many token tiers? | Three in the data model. Expose only two to designers. |
| How many tokens? | See `color.md`, the single source for palette sizing. Multi-brand grows the primitive layer, not the semantic one. |
| Dark mode now or later? | Semantic layer designed for it now. Author values whenever. |
| Dark base color? | Dark grey (`#121212` class), not pure black. True black only for a stated OLED need. |
| How many hues? | **Decide hues, then take the whole ramp for each.** Brand, neutral, 3-4 status. Counts live in `color.md`; do not restate them here. |
| Ramp depth? | **Full 12 steps** for any hue that earns a ramp. Truncating means a missing state gets improvised. Radix's step map says what each is for. |
| Color space? | OKLCH/LCH/HCT. Never build a ramp by eye in HSL. |
| How many type roles? | 8-12 composite tokens, each bundling family, size, weight, line height. Not separate atomic tokens. |
| Type scale ratio? | 1.125-1.2 for dense product UI. Larger ratios waste vertical space. Round to whole pixels. |
| Emphasis via weight or color? | Weight. Color expresses hierarchy, not importance. Pick one and document it. |
| Breakpoints? | Content-driven, not device-named, written in `rem`. Default values in `visual-language.md`. |
| Density? | Per surface, not global. Scanning many things = tight. Reading about one thing = roomy. |
| Icon grid? | 24x24 default, 16x16 for dense dashboards. One stroke weight, squared terminals, optical not mathematical sizing. |
| Icon without a label? | Only if universally understood. Decorative icons get `aria-hidden`, meaningful ones need an accessible name. |
| Motion personality? | Ask, do not assume. Productive/standard by default, with a named set of expressive moments. Never leave it silent. |
| Where can delight go? | Onboarding, empty states, success, micro-feedback. **Never** on an error, decline, or destructive confirm. |
| Adding a microinteraction? | Name the uncertainty it resolves for the user. If you cannot, it is decoration. Feedback weight matches stakes. |
| Ask for the logo? | **Always, explicitly.** SVG, all lockups, and a dark-background version. A one-color logo breaks in dark mode. |
| An answer is vague, clashes, or the user is unsure? | **Agent unsure**: probe with a short why, how or what, at most two levels, with a default. **User unsure** on taste: show options, the style board or the playground, then iterate. `discovery.md` |
| Judge foundations how? | **In a playground**: bounded controls on generator parameters, every foundation and component updating live, contrast checked live. Never a free colour picker. `foundations-playground.md` |
| Ready to ask for a gate's approval? | **Compare the approved board and the preview side by side first**, light, dark and motion, and list every difference. `preview.md` |
| Second round of feedback? | **Open with what changed**: a change list linked to the comments, markers in place, before and after, a token diff. `preview.md` |
| How many approval gates? | **Five, named for what they judge:** Direction, Foundations, Core, System, Templates. Plus a Device check on native after every batch. Never number them. `preview.md` |
| Optimise for iPhone Duo? | Ask in the native batch; yes if you ship on iOS. Side bars, reserved regions, two widths. `native-design.md` |
| Ask for component style refs? | **Yes, separately from moodboard.** "Send me buttons, inputs, cards you like." Illustration style is a different question. |
| Where does the system live? | Web only: the published Storybook URL. Multi-platform: the registry plus code; Storybook and the catalog apps are views of it. `handoff.md` |
| Elyx or Figma for designers? | **The user chooses.** Ask in discovery (7a). Tokens after the Foundations gate, then each component as its code merges. Trade-offs in `designer-library.md`. |
| Parallelize what? | Components, stories, research, audits, **and the HTML preview sections**. Never tokens, registry, or naming. |
| Fan out one big file? | Yes. Orchestrator writes the shell, agents return **fragments**, orchestrator stitches. Agents never write the file. |
| Generate a primitive with no semantic token pointing at it? | **Never.** For color, ask it per hue: a hue with a job keeps all twelve steps (`color.md`). For everything else, ask "which semantic token uses this?" of each primitive. No answer means it should not exist. |
| What goes in the HTML preview? | Everything you **decided to include** after reviewing the inventory. Deferring in the React build order never means omitting from the preview. `preview.md` |
| Which components are required? | **The base set: 21 components** (`components.md`), with the same name, anatomy, variants and states on web, iOS and Android. Never excluded, only "not applicable" where the table says so. |
| Which components must you review? | The rest of the canonical inventory in `components.md`, 73 items. It is a **review instrument**: include or exclude each with a reason. Not a build order. `components.md` |
| Building in a Claude Code Project? | Read `projects.md` before the first thread. Threads share only what is merged, and repo hooks do not run in cloud threads. |
| Two agents, one file? | Never. If two could write it, only the orchestrator writes it. |
| Deprecate or rename something after launch? | **Ship the migration with it:** a lint rule (warn, then error at removal), a codemod for mechanical changes, an alias, a changelog entry with before and after. `maintenance.md` |
| Is a visual change breaking? | If it can change an adopter's contrast or layout, yes: major. Contained inside the component's box: minor. `maintenance.md` |
| Will the system survive a rebrand? | **A re-skin, yes; a new component geometry is a major version.** The rules that keep it true and the second-brand test that proves it are in `rebrand.md`. |
| Write the token build, gates or lint rules from scratch? | **No.** Copy them from `starter/`, which has a failing fixture for each. Adapt the vocabulary, not the checks. |
| Accessibility tested how? | Automation, a keyboard test per interactive component, then manual screen reader passes recorded in the registry. `stable` needs them. `accessibility.md` |
| More than one language, or RTL? | **Ask in discovery (3a); default no.** Only a yes loads `i18n.md`. Say the retrofit cost when you ask. |
| Package the web library how? | ESM, one `exports` subpath per component, CSS marked as a side effect, `'use client'` on interactive modules, React as a peer, a size budget. `build-architecture.md` |
| Make the case for funding how? | One page: the inventory counts, the evidence, the risks removed, the ask, and four numbers reported quarterly. `governance.md` |
| Trust a subagent's report? | No. List the files, check `git status`, re-run the gates, spot-read one file in full. |
| Batch size? | 3-5. Expect partial failure and make every task independently retryable. |
| Depth: borders or shadows? | Ask. It decides whether elevation is a real token axis, and it interacts with dark mode. |
| Illustration style? | Ask. Decorative imagery gets `aria-hidden`, and no information may live only in an image. |
| Motion duration? | 50-200ms feedback, 250-400ms transitions, 450-600ms large. Every token needs a reduced-motion answer. |
| Skeleton or spinner? | Skeleton when you know the shape, spinner when you know only the wait. A mismatched skeleton is worse than none. |
| Define voice how? | Four or five traits phrased as tensions ("helpful but humble, not arrogant"), each with a Don't/Do table. Adjectives alone are useless. |
| WCAG or APCA? | Ship WCAG 2.x. APCA is directional, not normative. |
| Token separator? | Dot path is canonical; each platform's emitter owns casing. Rules and hazards in `naming.md`. |
| Token name grammar? | Property-first semantic names. Grammar and vocabularies live in `naming.md`; do not restate them here. |
| Mode, brand or density in a token name? | No. They are modes. Only a token that must not change with mode says `static`. |
| Component tokens? | Default to binding records, not named component tokens. `token-bindings.md` |
| State layers or per-state colors? | Concrete per-state colors in the source. Overlay opacities only as build-time inputs. `token-bindings.md` |
| Hover on touch? | Pointer-only and never the only feedback. Every interactive component has a visible pressed state. |
| Token descriptions? | Required on every semantic token; CI fails without one. Template in `naming.md`. |
| Modal or Dialog? | `Dialog`. Matches the ARIA role. Modal is a behavior. |
| Dropdown? | Not a pattern. Decide Listbox, Menu, or Combobox, then name it that. |
| Chip or Badge? | Interactive with selected state = Chip. Passive metadata = Badge. Never ship both plus Tag plus Pill. |
| Data Table on day one? | No. Top-3 time sink with Date Picker and Combobox. |
| Hand-roll an accessible Combobox? | No. Radix Primitives or React Aria. |
| Central or federated team? | **Central first, always.** Federated is an optional later addition, never a starting choice. |
| Measure adoption how? | Coverage (% of nodes from the system), not import counts. |
| Buy zeroheight/Supernova? | Not below ~20 people. Storybook plus MDX covers it. |
| Figma or code as source of truth? | Code, or a platform-neutral spec. The design tool is a view onto it. |
| Expose the system to an agent how? | Foundations always-on, components on-demand via registry/MCP. Never one alone. |
| JSON or Markdown for docs? | JSON for the API contract, Markdown for narrative judgment. |
| Custom token names or Tailwind-aligned? | Web only, and only if primitives are exposed as utilities; otherwise keep primitives unreachable and the 12-step names. Never align native names with `MaterialTheme`. `naming.md` |
| Is `llms.txt` enough? | No. Use a registry or MCP the agent can query and act on. |
| Stop agents shipping bad contrast? | Pair foreground/background tokens so an invalid combination cannot be expressed. |
| px or rem? | Per token type. Ask: *should this scale when the user raises their default font size?* Yes is rem, no is px. The table lives in `tokens.md`. |
| Full-height layout on mobile? | `svh` or `dvh`, never `100vh`. `mobile-web.md` |
| Component layout on mobile? | Container queries by default, viewport queries for page-level only. `mobile-web.md` |
| Does a component get bigger on desktop? | No. Layout changes across viewports; components mostly do not. `mobile-web.md` |
| Touch target size? | A token, and separate hit area from visual size. Values in `mobile-web.md` (web) and `native-design.md` (native). |
| Native bars, tab bars, sheets, alerts, pickers: custom or native? | **Native.** Brand goes in the content layer. A custom bar needs a written reason. `native-design.md` |
| Same look on iOS and Android? | Same product, not same pixels. Share content components, type roles, color semantics, icon meanings; let chrome differ. |
| Native type sizes? | Roles mapped to platform text styles, never fixed sizes. The map lives in `native-design.md`. |
| Cap Dynamic Type or font scale? | Never on body or content text. |
| Branch native layout on device type? | Never. Window size class on Android, size class and view size on iOS. |
| Android component foundation? | Material 3 wrapped inside design-system components; never exposed, never Material 2. `native-build.md` |
| Material 3 in feature modules? | Not on the classpath. The component module takes it as `implementation`. `native-build.md` |
| SwiftUI controls: wrap or style? | Style through `ButtonStyle` and `ShapeStyle` extensions by default; wrap only when the anatomy differs. Record per component. |
| Storybook for native? | No. Catalog app plus snapshot gallery; React Native keeps Storybook. `native-build.md` |
| Haptics? | Semantic tokens mapped per platform; never doubled on native controls. `native-design.md` |
| Generic-looking agent output? | Missing context, not model weakness. Components, recipes and golden screens before prose. `agent-context.md` |
| Reference screenshot to an agent when? | As a verification target after composing from a recipe, not as the primary input. |
| LLM judge for brand fidelity? | Triage only: pairwise against a golden, calibrated on human labels. `agent-context.md` |
| Brand philosophy for agents? | Every sentence compiles to a rule with a checker, or is marked for human review. `visual-language.md` |

---

## Failure modes

- Settling the visual direction from two screenshots in chat, then discovering at the
  last gate that the neutral is too warm and the radius is wrong. Use the style board and
  the staged gates.
- Building 60 components nobody adopts, copied from a library instead of derived from an
  inventory.
- Retrofitting dark mode onto components that hard-coded primitives.
- Exposing every token tier to every designer. One reported case: ~1,500 tokens for a
  single text field.
- Skipping the semantic tier, which is what makes token counts balloon with no clean way
  to theme.
- Picking a brand hue without checking it can serve as an accessible interactive color.
- **Generating the full color spectrum because the tool made it free.** Every unused ramp
  is an invitation, and surplus color becomes a license to improvise. Decide hues before
  steps, and ask which semantic token points at each primitive.
- **Building page templates before the base system is approved.** They get rebuilt every
  time a component changes, and nobody asked which pages they wanted.
- **Asking only for illustration references and calling that visual direction.** Component
  styling is a separate ask, and most of the system is components.
- Building the UI palette and the data-viz palette as one thing.
- Assuming light-mode contrast compliance transfers to dark.
- Zero escape hatches (teams fork silently) or unlimited ones (every screen reinvents the
  palette). The line: content composition free, visual overrides lint-blocked.
- Trusting a gate that has never failed. Fixture-test every rule before believing it.
- Trusting an adoption score without validating the scorer on a known answer.
- Believing a 100% reuse score means the system is complete. It measures discipline.
- Writing a rule the format cannot express, which generates noise and discredits the gate.

---

## Contested calls you are making whether you notice or not

Each reference file has a Contested section. The ones that come up most:

- **2-tier vs 3-tier tokens.** Resolve: 3 in the data model, 2 exposed.
- **WCAG 2 vs APCA.** Resolve: WCAG 2 is the compliance floor.
- **True black vs dark grey.** Resolve: dark grey. Apple defaults to pure black, so this
  is a real platform disagreement, not settled fact.
- **Props vs slots.** Mid-swing toward composition. Know which side you chose.
- **How permissive escape hatches should be.** Genuinely unresolved.
- **Whether contribution is worth pursuing.** Atlassian restricts it to fixes only;
  others invest heavily.
- **Whether the design tool remains the system's home.** Open. Build so your source of
  truth does not depend on the answer.
- **Live MCP fetch vs a compiled spec.** Generate both from one registry and most of the
  trade-off disappears. `agent-context.md`
- **Named component tokens vs binding records.** Material and Primer name them; Atlassian,
  Spectrum and SLDS 2 avoid them. Resolve: binding records unless designers must override
  per-component values in Figma.
- **How far brand goes into native chrome.** Apple says not at all; many consumer apps
  still draw custom tab bars. Resolve: native chrome, brand in content, exceptions written
  down.
