# Handoff: Storybook, progress tracking, and the generated skill file

What happens after the previews are approved and component building starts. For the
preview and approval sequence, see `preview.md`.

## 1. Storybook implementation

Every component ships with a story file. A component without one is not done. This section
is web (and React Native, whose Storybook v10 runs on device). SwiftUI and Compose use a
catalog app and a snapshot gallery instead; their definition of done is at the end of
section 3.

### Per-component definition of done

- **CSF3 format**, typed: `Meta<typeof Component>` and `StoryObj<typeof meta>`.
- **`tags: ['autodocs']`** so a docs page is generated rather than hand-maintained.
- **`argTypes` for every prop**, with an explicit control type (`select`, `boolean`,
  `radio`, `text`, `number`, `color`) and a `description`. Group related props with
  `table.category`. A prop with no control is a prop nobody can explore.
- **One story per variant.** If `Button` has primary, secondary, and tertiary, that is
  three named stories, not one story with a control the reviewer has to discover.
- **One story per state**: default, hover, focus, pressed, disabled, loading, error,
  selected, empty. Where a state cannot be forced by props, use a `play` function.
- **A `play` function for anything interactive**, using `canvas` and `userEvent` from
  `storybook/test`. Always `await` userEvent calls or the Interactions panel cannot log
  them.
- **Actions wired** with `fn()` so events appear in the Actions panel.
- **Real content in args.** Same rule as the preview.
- **Accessibility addon passing**, with any deliberate exception documented in the story.
- **A keyboard test file** for anything interactive, driving the spec's keyboard table with
  the keyboard only (`accessibility.md`, layer 3). Manual screen reader passes come before
  `stable`, not before the story is done.
- **Works in both themes**, via `@storybook/addon-themes` (`withThemeByClassName` or
  `withThemeByDataAttribute`, matching how your tokens are applied) plus a `globalTypes`
  toolbar entry.

### The designer library entry

If the user chose Elyx or Figma, a merged component on any platform is not finished until its
version is in that tool, with the same name, options and tokens. Track it on the component's line
in `PROGRESS.md`: `design: no` when the code merges, `design: yes` once its version is in the
library. When the registry names a tool (`system.designTool`), `check-progress.mjs` fails a ticked
component that says neither and lists the ones still waiting. When it is made and who writes it
are in `designer-library.md`.

### Global configuration

- Theme switcher in the toolbar, applying real theme tokens.
- Viewport addon configured with your actual breakpoints, not the defaults, plus a real
  phone preset. See `mobile-web.md` for what emulation cannot catch.
- A docs landing page covering foundations: color, type, spacing, motion, and the visual
  philosophy.
- Motion enabled. Do not globally disable transitions for snapshot stability; handle that
  in the visual-regression config.

### Publish it

A local Storybook helps nobody outside the team. Publish it and treat that URL as the
system's address. Storybook emits an `index.json` listing every story and generates prop
metadata from your types, which is what makes it machine-readable downstream.

---

## 2. PROGRESS.md: the build's own state file

A full build is roughly 73 components across several phases, fanned out to subagents,
spanning multiple sessions. Nothing about that survives a context window. **Create a
`PROGRESS.md` at the start and keep it current.**

It does three jobs:

1. **Resumability.** A new session, or the same session after compaction, reads one file
   and knows exactly what exists and what does not.
2. **Coordination.** Parallel agents work against one shared picture of scope.
3. **Verification surface.** A ticked box that does not match the codebase is a drift
   signal, and a cheap one to check.

### Create it right after the inventory is settled

Every item from the canonical inventory becomes a checkbox, grouped by phase and layer:

```markdown
# ShiftCart Design System - Build Progress

Updated: 2026-08-27 | Phase: components

## Gates

| Gate | Status | Approved | Preview |
|---|---|---|---|
| Direction | passed | 2026-08-19 | https://claude.ai/artifact/... (style board) |
| Foundations | passed | 2026-08-21 | https://claude.ai/artifact/... |
| Core | passed | 2026-08-22 | https://claude.ai/artifact/... |
| System | passed | 2026-08-26 | https://claude.ai/artifact/... |
| Templates | passed | 2026-08-27 | https://claude.ai/artifact/... |

Core components: button, icon-button, text-input, select, checkbox, card

## Component groups

| Group | Components | Status | Approved | Preview |
|---|---|---|---|---|
| First | tabs, toast, dialog, table | passed | 2026-08-26 | https://claude.ai/artifact/... |
| Dates | calendar, date-picker | in review | | https://claude.ai/artifact/... |

## Decisions

| Date | Gate | Decision |
|---|---|---|
| 2026-08-19 | Direction | Pill buttons, filled primary; borderless inputs on a tinted surface |
| 2026-08-21 | Foundations | Neutral ramp moved warmer; base size stays 16 |

## Phase 1: Direction
- [x] Discovery summary approved
- [x] Style board: 5 rounds, 1 skipped (reason in design/direction.md), decisions note confirmed
- [x] Visual philosophy written (5 statements), design/direction.md
- [x] DIRECTION GATE APPROVED 2026-08-19

## Phase 2: Foundations
- [x] Color: 72 primitives, 62 semantic
- [x] Type: 11 roles
- [x] Spacing, radius, elevation, motion
- [x] Contrast audit: 0 failures across both themes
- [x] Shell: tokens, theme toggle, base classes
- [x] Foundations section
- [x] FOUNDATIONS GATE APPROVED 2026-08-21

## Phase 3: Core and System previews
- [x] 3 real screens mapped to the inventory: 4 gaps, all settled
- [x] Core components (13/13), reference section for the fan-out
- [x] The 3 screens rebuilt with them: 1 gap, settled
- [x] Compared with the board, light, dark and motion: 3 differences, 2 fixed, 1 approved
- [x] CORE GATE APPROVED 2026-08-22
- [x] Atoms (24/24)
- [x] Molecules (27/27)
- [x] Organisms (16/16)
- [x] Layout primitives (6/6)
- [x] SYSTEM GATE APPROVED 2026-08-26
- [x] TEMPLATES GATE APPROVED 2026-08-27

## Build
### Atoms (18/24)
- [x] Button          variants: 4  states: 6  story: yes  a11y: pass  design: yes
- [x] Icon Button     variants: 3  states: 6  story: yes  a11y: pass  design: no
- [ ] Slider          BLOCKED: needs range token decision
- [ ] Kbd
...

## Open gaps
- Slider: no range-fill token exists. Decide before building.
- Toast: stacking behavior undefined beyond 3 concurrent.
```

**The Gates table, the preview links and the decisions are what a fresh session needs most.** An
approval that lives only in chat is lost at the next session, and a preview with no recorded
link gets published twice. `starter/templates/PROGRESS.md` is the empty version, and
`starter/scripts/check-progress.mjs` reads it: a passed gate needs a date and a link, gates pass
in order, and component code may not exist before its gate or outside an approved group. It reads the `design:` field from the
component lines under a `## Build` heading, which is where the template puts them.

Carry per-component detail (variants, states, story, a11y) rather than a bare tick. A
ticked box that only means "a file exists" is worth very little.

### Who writes it

**The orchestrator writes it. Subagents do not.**

This follows the single-writer rule in `orchestration.md`, and it matters more here than
anywhere else: `PROGRESS.md` is one file that every agent in a batch would touch at the
same time. Concurrent read-modify-write on a markdown file produces lost updates silently,
with no error and no indication whose version won. That is the same failure mode as two
agents writing the same component file.

The protocol:

1. Each subagent **returns a structured completion list**: which items it finished, with
   the per-item detail, plus any gap it hit.
2. The orchestrator **verifies** against the actual files.
3. The orchestrator **ticks the boxes**.

The verification step is not ceremony. Agents have been observed reporting success on work
that did not match the artifacts, so ticking only what you confirmed is what keeps the file
trustworthy. An unreliable progress file is worse than none, because it gets believed.

**If you want agents writing directly**, the safe variant is one status file per agent
(`.progress/atoms-a-l.md`) that the orchestrator merges into `PROGRESS.md`. No shared
write, agents still self-report. Slightly more moving parts, same guarantee.

### Keep it current at phase boundaries

Update after every batch returns and at every gate. A progress file updated once at the
start is a plan, not a progress file.

### Show it as a live progress map

`PROGRESS.md` is for agents. People need to see where the build is at a glance, so render
it as a **progress map**: one page, published as an artifact beside the style board and the
preview, that draws the whole flow and lights up as it moves.

- **Every gate is a node**: Direction, Foundations, Core, System, Templates, and a Device
  check per native batch. Each shows its state (not started, in review, changes requested,
  passed with the date), the number of open comments, and a link to the board or preview
  it judges.
- **The build phases follow**: components per layer with counts (built, in review,
  blocked), bindings, enforcement, Storybook or catalog app, the skill file, recipes, the
  held-out test.
- **"Waiting on you" at the top**: the gate in review, the comments that need an answer,
  the gaps that need a decision. That is what a stakeholder opening the page actually needs.
- **Open gaps and blocked items** from the "Open gaps" section, each linked to where it is
  discussed.
- **What changed since the last visit**: the gates passed and batches finished since then.

**Generate it from `PROGRESS.md`, never edit it by hand.** The orchestrator regenerates and
republishes it every time it ticks `PROGRESS.md`, under the same single-writer rule, so the
map can never disagree with the file. If the two drift, the map is wrong.

---

## 3. The generated skill file

When the system is built, generate **one skill** so a designer or an agent can use it
without rediscovering it: **one entry file (`SKILL.md`) plus a one-level `references/`
folder**, in the Agent Skills format that Claude Code, Codex, Xcode 27 and Android Studio
all read. The entry file carries the names; references carry per-platform detail. An
earlier version of this playbook said "one file, not a folder". That conflicted with the
Agent Skills specification and with Figma's own guidance ("multiple short guidelines files
are better than a few large files"), and it does not scale to three platforms, because an
agent editing SwiftUI should not load React props. The package layout, per-platform
reference files and the registry it is generated from are in `agent-context.md`.

### The generation rule that matters

**Split it into generated and hand-written parts, and mark the boundary in the file.**

- **Generated from the system**: token inventory, component allowlist with import paths and
  variants, the scales. Emitted by a script from the token source and the registry, so it
  physically cannot drift from what was built.
- **Hand-written**: visual philosophy, judgment calls a linter cannot make, known traps.
  The taste layer, which no generator produces.

Regenerating must be a single command, run whenever a component or token changes. The starter's
`scripts/generate-skill.mjs` is that command, with a `--check` for CI (`starter/README.md`).

### Required contents

1. **Where the system lives.** Web only: the published Storybook URL, stated as source of
   truth. Multi-platform: the registry plus code; Storybook, the iOS catalog and the
   Android catalog are views of it (`native-build.md`).
2. **The hard rules** (below).
3. **The component allowlist**: every component, import path, variants. Generated.
4. **The token inventory**: semantic tokens by group, plus spacing, radius, type scales.
   Generated.
5. **The visual philosophy**: the three to five falsifiable sentences from discovery.
6. **Judgment calls**: Badge vs Chip, when a surface gets a border, density by surface
   type, where delight is allowed and where it is banned.
7. **Known traps** specific to this codebase.
8. **How to add something**, so a genuine gap becomes a contribution rather than an
   improvisation (`report_gap`, or an entry in `GAPS.md`).
9. **The recipes index and golden screen paths**, so an agent picks a recipe before it
   composes (`agent-context.md`).
10. **The workflow loop and the verify command per platform**: build, render the preview,
    compare with the golden, verify, fix at most three times, report what remains.
11. **What each component replaces** (system and library equivalents), per platform.

### The hard rules, stated verbatim

Put these at the top, where a model reliably reads them:

```
- The design system is published at <STORYBOOK_URL> (web) / defined in registry/
  (multi-platform). That is the source of truth.
- Fetch component APIs, props, variants, and tokens FROM it. Do not infer them
  from screenshots, memory, or another project.
- Build every screen from a recipe. Render it and compare with the recipe's golden
  before you call it done.
- Never invent a component. If it is not in the allowlist below, it does not exist.
- Never invent a color, spacing value, radius, type size, or motion value. If it is not
  a token, it does not exist.
- Never override a component's visual props on an instance. If you need a different
  appearance, the component is missing a variant.
- If something you need is genuinely missing, STOP and report it as a system gap.
  Do not improvise a replacement.
```

State them as prohibitions with a named consequence. "Prefer using design tokens" is a
suggestion a model weighs against other considerations. "If it is not a token, it does not
exist" is not.

### How design tools and agents fetch from it

Same always-on plus on-demand split used everywhere else in this skill:

- **Always-on**: the generated skill file, carrying the allowlist and token inventory
  inline. Small, cheap, present before the model writes anything. Foundations cannot be
  fetched on demand because the model needs them before it knows it needs them.
- **On-demand**: Storybook for detail. Its `index.json` enumerates every story and autodocs
  metadata carries prop types. Point a Storybook MCP server or fetch tool at that.

### Size budget, and what "thin" actually means

`ai-agents.md` warns that a rules file which outgrows what a model reliably attends to is
worse than none. That is correct, and it is not in conflict with shipping the allowlist
inline, but the line between them has to be stated or the two rules read as contradictory.

**The split is names inline, detail fetched.**

| Inline in the always-on file | Fetched on demand |
|---|---|
| Component names and import paths | Full prop APIs and types |
| Variant names per component | Per-variant behavior and edge cases |
| Semantic token names by group | Token values and the primitive chain |
| The scales (spacing, radius, type roles) | Usage examples and compositions |
| Visual philosophy, judgment calls, traps | Anything a model can look up once it knows the name exists |

The reasoning: **a model cannot fetch what it does not know exists.** If the allowlist is
behind a tool call, the agent has to already suspect a component is there before it asks,
and when it does not suspect, it invents. Names are cheap and they are the thing that
prevents invention. APIs are expensive and only needed once a name is chosen.

**Budget: keep `SKILL.md` under 5,000 tokens and 500 lines**, the Agent Skills
specification's own limits (metadata about 100 tokens; references loaded on demand, one
level deep). Keep `AGENTS.md` as a router of about 150 lines (Codex caps combined
`AGENTS.md` content at 32 KiB). For a 73-component system
that is achievable: names and paths run about 1,500 tokens, semantic token names about 800,
scales about 300, philosophy and judgment about 1,000. If you are over budget, cut prose
and examples first, never the allowlist.

If your system is large enough that the names alone blow the budget, that is a signal to
split the registry by layer and load the relevant one, not to move names behind a fetch.

Push everything else behind the fetch.

### Also ship an `AGENTS.md` router

Generate a thin `AGENTS.md` at the repo root that coding agents pick up without
configuration, plus a `CLAUDE.md` that imports it with a line reading `@AGENTS.md`, because
Claude Code reads only `CLAUDE.md` when both exist. The router holds build and verify
commands, the hard rules, and "load skill X". **Not a copy of the skill.** On a multi-platform system add one per platform package (`ios/`,
`android/`, `web/`), with stricter local rules winning; Android Studio reads module-level
files and Coinbase's CDS uses this pattern. The outline is in `agent-context.md`.

### Ship the hooks with it

The skill and `AGENTS.md` tell an agent the rules; hooks make the checks run. Ship one
folder of hook scripts that call the verify command's checks, plus a thin manifest per agent
(`.claude/settings.json`, `.codex/hooks.json`, `.cursor/hooks.json`), and a git pre-commit
running the same checks. For Claude Code, a plugin can bundle the skill, hooks and MCP
server in one install. Details and starter scripts in `agent-hooks.md`.

### Native definition of done

A native component is done when it has a preview per variant and state (plus dark and the
largest text size), an entry in the catalog app, a snapshot in the gallery, accessibility
checks passing in its tests, a spec and a bindings file, and a registry entry with its
`platforms` block. The native equivalent of the Storybook DoD above; tools in
`native-build.md`.
