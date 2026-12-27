# Naming conventions reference: tokens, components, variants

One canonical name per token, written by every platform in its own casing. This file owns
the token grammar, its vocabularies, how names become CSS, Swift, Kotlin and Figma names,
and the metadata agents need. How tokens attach to components is `token-bindings.md`.

---

## A token name is structured data, not a string

Adobe Spectrum's 2026 Design Data spec splits a name into three layers. The split is what
makes one name survive three platforms:

1. **Taxonomy:** which concepts the name carries (category, property, role, emphasis,
   state). Shared by every platform.
2. **Vocabulary:** which words fill each concept. Shared, but a platform may map words (the
   spec's own example is `hover` → `highlighted` on iOS).
3. **Formatting:** order, casing, delimiter, abbreviations, prefix. Per platform, and
   deterministic.

Store the segments in the source (you can still write dotted paths) and let each
platform's emitter format them. **A linter checks every segment against a closed
vocabulary.** That is the difference between a naming convention and a naming system.

Nathan Curtis's level groups ([Naming Tokens in Design Systems](https://medium.com/eightshapes-llc/naming-tokens-in-design-systems-9e86c7444676))
still describe the segments: **namespace** (system, theme, domain), **object** (component,
element), **base** (category, concept, property), **modifier** (variant, state, scale,
mode). His durable warnings: avoid homonyms (`type`, `text`), size is not space, **theme is
not mode**, and do not include every level dogmatically. Order runs general to specific,
left to right.

---

## The grammar, per tier

Segments in `[ ]` are optional.

```
PRIMITIVE   {category}.{family}.{step}
            color.blue.9    color.neutral.1          (12-step ramp; color.md)
            space.16  radius.8  size.44  font.size.17  font.weight.semibold
            motion.duration.200   opacity.38

SEMANTIC    {category}.{property}.{role}[.{emphasis}][.{state}]
            color.background.canvas
            color.background.surface        color.background.surface.raised
            color.background.accent         color.background.accent.pressed
            color.background.danger.subtle  color.background.danger.subtle.hover
            color.text.default  color.text.muted  color.text.on-accent  color.text.danger
            color.icon.muted    color.border.default  color.border.focus
            color.text.static-white                      (mode-invariant: "static")
            space.inset.md  space.gap.sm  radius.control  radius.container
            type.body.md  type.title.lg                  (composite typography)
            motion.popup.enter                           (intent-named composite)

COMPONENT   {component}[.{variant}].{part}.{property}[.{state}]
            button.primary.container.background.pressed   (rare: see token-bindings.md)
```

**Property first.** The property segment comes straight after the category, so a
background token in a text slot is wrong on sight, to a reader and to a lint rule.
Atlassian, Polaris and Razorpay Blade all name this way, and these names camelCase and
kebab cleanly with their order intact.

### Closed vocabularies

Start with these and extend deliberately. Unknown words fail lint.

| Segment | Vocabulary |
|---|---|
| `property` | `background`, `text`, `icon`, `border`, `ring`, `overlay`, `shadow` |
| `role` | `canvas`, `surface`, `accent`, `neutral`, `danger`, `warning`, `success`, `info`, `inverse`, `selected`, `disabled`, plus `default` and `muted` (text, icon, border) and `focus` (border, ring) |
| `emphasis` | `subtle`, (default, omitted), `strong` |
| `state` | `hover`, `pressed`, `focus`, `selected`, `disabled`, `dragged` |

### Rules that make the grammar enforceable

1. **Omit the default; never spell it out.** `color.text.default`, not
   `color.text.default.rest`. Where a group needs a value of its own as well as children,
   use DTCG 2025.10's `$root` token.
2. **On-colors are a role on a foreground property:** `color.text.on-accent`, not
   `color.on-accent`. It reads as "text on accent", keeps property-first order, and names
   the background it pairs with, which contrast validation needs (`token-bindings.md`).
   Prefer `on-` over `inverse` and over shadcn's `-foreground` suffix for that reason.
3. **One word per segment, lowercase, hyphen only inside a compound** (`on-accent`,
   `static-white`). **Never camelCase inside a segment**: Primer's `bgColor` becomes
   `bg-color` under a kebab transform and the round trip is lost.
4. **Depth cap:** at most 4 segments after the category for semantic names, 5 for
   component names. Longer usually means a missing role, or a binding pretending to be a
   token.
5. **Purpose at the semantic tier, value at the primitive tier.** `blue.9` is correct only
   as a primitive. `text-blue` is a primitive masquerading as semantic: when the brand
   changes, every consumer breaks although nothing about "this text is a link" changed.
6. **Modes, brands, density and platform never appear in a name.** They are resolver
   contexts and Figma modes (below).
7. **Avoid words that date** (`new`, `v2`, `alt`, `legacy`, `temp`). Versioning belongs in
   releases and `$deprecated`, not names.
8. **Keep `primary` / `secondary` / `tertiary` for emphasis hierarchy** (button
   prominence). Palette roles use `brand`, `accent`, `neutral`.

### Scale steps: a different style per tier

| Kind | Step naming | Why |
|---|---|---|
| Color primitives | Ordinal ramp step, `1`-`12` | The playbook's 12-step Radix ramps and purpose map (`color.md`) |
| Dimension primitives | **The value itself** (`space.16` = 16px) | A 100-based scale does not self-describe: Polaris `space-400` is 1rem while Atlassian `space.100` is 0.5rem, so the same name means different pixels in two systems |
| Semantic dimensions | T-shirt sizes within a role (`space.inset.md`) | Stable under retuning. Atlassian ships `space.gap.*` and `space.inset.*` over numeric primitives |
| Semantic emphasis | Words (`subtle`, `strong`) | Atlassian runs seven steps: six words (`subtlest`…`boldest`) plus the unmarked default; start with three |
| Type roles | `{role}.{size}` (`type.title.lg`) | An orthogonal grid lets an agent infer the set |

**No fractional or underscore steps** (`size.0_5`, `spacing.1.5`): they collide when
camelCased. **No digit-leading members** in nested native identifiers (`Space.2xl` is not
valid Swift or Kotlin); flatten after the category or prefix the step.

### One decision, four tiers

```
color.blue.9                         #0B5FFF          primitive (hidden from consumers)
color.background.accent              {color.blue.9}   semantic, light context
color.background.accent              {color.blue.8}   semantic, dark context (same name)
binding: button / container / background {variant: primary, state: default} → color.background.accent
```

---

## Non-color tokens

| Type | Primitive | Semantic (what components and agents use) | Notes |
|---|---|---|---|
| Typography | `font.family.*`, `font.weight.*`, `font.size.{px}`, `font.line-height.{px}` | Composite `type.{role}.{size}`: roles `display`, `headline`, `title`, `body`, `label`, `code`; sizes `lg`, `md`, `sm` | Never expose `font.size.*` to consumers. Platform text-style mapping in `native-design.md` |
| Spacing | `space.{px}` | `space.inset.{xs…xl}` (padding inside), `space.gap.{xs…xl}` (between siblings) | pt and dp are 1:1 with px |
| Radius | `radius.{px}` | Role-based: `radius.control`, `radius.container`, `radius.pill`, `radius.none` | Nested shapes need independently scaled rounding |
| Border width | `border.width.{px}` | `border.width.{default,strong,focus}`, plus role widths `border.width.{control,container}` | A role width may be `0` in one brand and `1px` in the next; components bind the role so a rebrand can add an outline (`rebrand.md`) |
| Elevation | `shadow.{n}` | `elevation.surface.{raised,overlay,sunken}` paired with `elevation.shadow.{raised,overlay}`, plus `elevation.shadow.control` for controls | Shadows do not port; emit per platform from one level name. `elevation.shadow.control` is usually no shadow; it exists so a brand can raise controls without a component change |
| Motion | `motion.duration.{step}` or `{ms}`, `motion.easing.*`, springs | Intent composites `motion.{pattern}.{enter,exit}`; spring roles `motion.spatial.*`, `motion.effects.*` | Spring roles in `native-design.md` |
| Haptics | none | `haptic.{success,error,warning,selection,threshold}` | Native only; mapping in `native-design.md` |
| Opacity | `opacity.{0-100}` | `opacity.scrim`, `opacity.loading` | Prefer explicit disabled colors (`token-bindings.md`) |
| Z-index | none | `layer.{base,sticky,dropdown,overlay,modal,toast,tooltip}` | **Web only**; declare `platforms: ["web"]` so native emitters skip it |
| Breakpoints | none | `breakpoint.{compact,medium,expanded,large,xlarge}` | Named after Android window size classes so three platforms share one vocabulary; values in `visual-language.md` |
| Sizes and targets | `size.{px}` | `size.target.min`, `size.control.{sm,md,lg}`, `size.icon.{sm,md,lg}` | One name, per-platform values: 44pt iOS, 48dp Android, web value in `mobile-web.md` |

Name durations by **step** when a control can speed the whole scale up or down
(`foundations-playground.md`): `motion.duration.3` stays true at any speed, `motion.duration.150`
does not. The starter uses steps.

**A gradient token needs an angle the standard does not have.** The DTCG
[gradient type](https://w3c.github.io/cg-reports/design-tokens/CG-FINAL-format-20251028/#gradient)
holds colors and stops, not a direction. The starter reads the direction from
`$extensions["org.design-systems-playbook"].gradient.angle`, in CSS degrees (180 is top to bottom),
and draws the same linear gradient on web, iOS and Android; other tools ignore the extension. Name
it by role, `gradient.control.fill`. Every stop aliases a color token, themes change only the
colors, and `[]` means no gradient. Radial and conic gradients are not covered: keep those in the
component, with color tokens for the stops.

Atlassian's motion naming is the model for intent tokens: `motion.popup.enter` names where
a value is used, so you retune the curve without touching component code. Expose the
intent tokens; keep the duration and easing scales hidden.

---

## Theming axes are modes, never name segments

**Light, dark, high contrast, brand and density are DTCG Resolver contexts and Figma modes.
The token name is identical in every context.** This is now practice, not theory:

- IBM Carbon ships a DTCG 2025.10 resolver whose `theme` contexts list the same files; its
  tests fail if `$type`, `$description` or `$extensions` differ between themes.
- GitHub Primer ships 14 theme files with identical variable names.
- Atlassian ships light, dark and increased-contrast themes over the same names.
- Razorpay Blade's 2021 naming RFC put the mode in the name; current Blade does not. A real
  system migrated from name to mode.

**The one exception: a token that must not change with mode says so.**
`color.text.static-white` (white text on a photo), matching Blade's `staticWhite`, Fluent's
`…Static` tokens and Spectrum's `modeBehavior: static`. Curtis's `on-dark` modifier survives
only in this role.

**Density** is a mode when it is a whole-surface setting, and a component option when it is
chosen per instance. **Platform is neither**: a token whose value differs by platform
(`size.target.min`) keeps one name and gets per-platform overrides at build time. In the starter
the override sits beside the value, and the token build applies it to that platform's output:

```json
"min": {
  "$type": "dimension",
  "$value": "{size.44}",
  "$extensions": { "org.design-systems-playbook": { "platforms": { "android": "{size.48}" } } }
}
```

---

## One canonical name, every platform's spelling

| Target | Rule | `color.background.surface.raised` | `color.text.on-accent` | `space.inset.md` | `type.body.md` |
|---|---|---|---|---|---|
| DTCG source | Dot path, lowercase segments | (same) | (same) | (same) | (same) |
| CSS | `--{prefix}-` + kebab | `--ds-color-background-surface-raised` | `--ds-color-text-on-accent` | `--ds-space-inset-md` | `--ds-type-body-md-font-size` (+ `-line-height`…) |
| Tailwind v4 | Namespace + rest of path | `bg-background-surface-raised` | `text-text-on-accent` | `p-inset-md` | `text-body-md` |
| SwiftUI | Drop category, camelCase, `ds` prefix, static members on the owning type | `.dsBackgroundSurfaceRaised` | `.dsTextOnAccent` | `DSSpace.insetMd` | `Font.dsBodyMd` |
| Compose | Theme object per category, camelCase | `DsTheme.colors.backgroundSurfaceRaised` | `DsTheme.colors.textOnAccent` | `DsTheme.spacing.insetMd` | `DsTheme.typography.bodyMd` |
| Figma | Collection per category or axis; `/` groups | `background/surface/raised` | `text/on-accent` | `inset/md` | text style `Body/md` |

**Flat after the category on native** (`dsBackgroundSurfaceRaised`) is Style Dictionary's
default and greppable; nested enums (`DS.Color.Background.surfaceRaised`) need custom
formats and reserved-word handling. **Keep the Tailwind stutter** (`text-text-muted`): it
lets lint require `text-` utilities to take only `color.text.*` tokens, which enforces
pairing for free, and stripping it collides as soon as `color.background.danger` and
`color.text.danger` both exist.

### Transform hazards

| Hazard | Example | What happens | Rule |
|---|---|---|---|
| camelCase inside a segment | `bgColor` | Kebab gives `bg-color`; round trip lost | One word per segment |
| Digit-leading member | `space.2xl` nested | `Space.2xl` is invalid Swift and Kotlin | Flatten or prefix |
| Fractional steps | `size.0_5` vs `size.05` | Both camelCase to `size05` | Use the value |
| Case-only difference | `tokenName` vs `tokenname` | DTCG is case-sensitive; file systems and readers are not | Lint fails on case-insensitive duplicates |
| Reserved words | `color.text.default` nested | `default` needs backticks in Swift; `object`, `in`, `is`, `as` are Kotlin keywords | Flatten, or a reserved-word list per emitter |
| Tailwind primitive collision | `--spacing-16: 16px` | Redefines `p-16` from 64px, the value every model expects | Never expose dimension primitives as utilities; `--spacing-*: initial` |

### The emitter config to write

Formatting is data the build reads, not code scattered across transforms (Spectrum's
`manifest.json` model):

```jsonc
// tokens/platforms.json
{
  "web":     { "casing": "kebab", "prefix": "--ds-", "keepCategory": true },
  "tailwind":{ "casing": "kebab", "namespaceFromCategory": { "color": "color", "space": "spacing",
               "radius": "radius", "type": "text" }, "exposeTiers": ["semantic"] },
  "ios":     { "casing": "camel", "prefix": "ds", "dropCategory": true,
               "owner": { "color": "ShapeStyle", "space": "DSSpace", "type": "Font" },
               "reserved": ["default", "internal", "static", "protocol", "extension", "repeat"] },
  "android": { "casing": "camel", "dropCategory": true,
               "owner": { "color": "DsTheme.colors", "space": "DsTheme.spacing", "type": "DsTheme.typography" },
               "reserved": ["object", "in", "is", "as", "fun", "val", "when"] },
  "figma":   { "delimiter": "/", "collectionFromCategory": true, "codeSyntax": ["web", "ios", "android"] }
}
```

Style Dictionary 5.x's predefined groups flatten the whole path into one identifier
(`name/kebab` for CSS, `name/camel` for Compose and Swift); nested native types need a
custom format. Figma's `setVariableCodeSyntax` takes one name each for `WEB`, `iOS` and
`ANDROID`, and Primer generates both code syntax and variable scopes from its token source.

### Mapping to platform vocabulary

Canonical names never adopt Apple's `label` or Material's `on-primary`, but the system
**ships the mapping**, because wrapping Material components needs it (`DsTheme` populates a
Material `ColorScheme` from semantic tokens; `native-build.md`). Store it in `$extensions`
and generate the adapter.

| Canonical | Apple (closest) | Material 3 `ColorScheme` (closest) |
|---|---|---|
| `color.background.canvas` | `systemBackground` | `surface` |
| `color.background.surface.raised` | `secondarySystemBackground` | `surfaceContainerLow` |
| `color.text.default` | `label` | `onSurface` |
| `color.text.muted` | `secondaryLabel` | `onSurfaceVariant` |
| `color.border.subtle` | `separator` | `outlineVariant` |
| `color.background.accent` | `tintColor` | `primary` |
| `color.text.on-accent` | (none) | `onPrimary` |
| `color.background.danger` | `systemRed` (not semantic) | `error` |

---

## Real systems side by side

Read from published packages and repos in December 2026. Copy **Atlassian's grammar**
(property-first, word emphasis, no component color tokens), **Spectrum's mechanics**
(structured names, per-platform formatting, binding records), **Primer's metadata** (usage
and rules for agents, deprecation maps) and **Carbon's file discipline** (DTCG 2025.10, a
resolver, `$description` required).

| System | Grammar | Semantic background | On-color | State words | Emphasis words |
|---|---|---|---|---|---|
| Material 3 | `md.sys.color.{role}`; comp `md.comp.{component}.{state}.{part}.{property}` | `surface-container-high` | `on-primary`, `on-primary-container` | `hover`, `focus`, `pressed`, `dragged`, `disabled` | `container`, `variant`, `fixed`, `dim` |
| Apple | `{ordinal}{role}` | `secondarySystemBackground` | none ("label" colors are safe on system backgrounds) | none; the system resolves states | `secondary`…`quaternary` |
| Atlassian | `color.{property}.{role}[.{hue}][.{emphasis}][.{state}]` | `color.background.neutral.subtle` | **`inverse`** (`color.text.inverse`); no `on-` tokens | `hovered`, `pressed` | `subtlest`…`boldest` (six words) |
| GitHub Primer | `{property}-{role}-{emphasis}`, camelCase properties | `bgColor-muted` | `fgColor-onEmphasis` | `rest`, `hover`, `active`, `disabled` | `default`, `muted`, `emphasis` |
| Shopify Polaris | `color-{property}-{role}-{emphasis}-{state}` | `color-bg-surface-secondary` | `color-text-brand-on-bg-fill` (on- *after* the role) | `hover`, `active`, `selected`, `disabled` | `secondary`, `tertiary` (no `subdued` in the current package) |
| Salesforce SLDS 2 | Global styling hooks `--slds-g-*` | not re-verified | not re-verified | n/a | n/a |
| IBM Carbon | `{role}[-{modifier}][-{state}][-{layer}]`, flat | `layer-01`, `layer-hover-01` | `text-on-color` [unverified] | `hover`, `active`, `selected`, `disabled` | layer `01`-`03` |
| Razorpay Blade | `colors.{concept}.{property}.{role}.{emphasis or state}` | `colors.surface.background.gray.subtle` | `onPrimary` | `default`, `highlighted`, `disabled`, `faded` | `subtle`, `moderate`, `intense` |
| Fluent 2 | `color{Role}{Property}{ordinal}{State}` | `colorNeutralBackground2` | `colorNeutralForegroundOnBrand` | `Hover`, `Pressed`, `Selected` (no hover on iOS) | ordinal `1`-`6` |
| shadcn/ui | `{role}[-foreground]` | `--card` | `-foreground` suffix | none | none |

What the table shows:

1. **Property-first, word-segmented names survive cross-platform best.**
2. **Ordinal names** (Fluent's `background1…6`, Apple's `secondary…quaternary`) port well
   but carry no meaning; an agent cannot tell when to use `background4` without a
   description. Ordinals work only where the number *is* the meaning (layered surfaces).
3. **Role-only names** (shadcn) are the most agent-familiar and the least scalable: fine at
   about 30 tokens, ambiguous beyond that.
4. **State vocabulary has not converged.** `hovered`, `active`, `highlighted` and `down`
   all ship at scale. The canonical name keeps one word per state (`token-bindings.md`
   holds the state table) and platform vocabularies are a mapping.

---

## Naming for agents

There is still **no controlled study** comparing purpose-named and value-named tokens for
agent code generation. What exists:

- **Descriptions measurably matter in small tests.** Romina Kavcic (June 2026) read the
  token files of 50 systems: about 15 carry descriptions, about 10 a machine-readable
  deprecation, one (Primer) explicit do-not-use rules. In a planted two-reds trap, a bare
  file led an agent to put the brand red on a delete button in 2 of 3 runs; a file with
  `$description` was right in 2 of 2 [single source, n = 5; not a benchmark].
- **Large systems now ship agent-targeted token metadata**: Primer
  (`$extensions["org.primer.llm"]` with `usage` and `rules`, compiled into a token guide in
  the npm package), Atlassian (a description on every token, plus state and replacement
  maps), Carbon (`$description` required, plus the CSS properties each token is meant
  for), Spectrum (an MCP with `suggest_token`, "natural-language intent → ranked candidate
  tokens").

Defaults:

1. **`$description` is required on every semantic token, and CI fails without one.** Use a
   parseable template: `"Use for … Do not use for … Pair with …"`.
2. **Add an agent extension:**
   ```json
   "$extensions": { "com.ds.agent": {
       "properties": ["background"], "pairsWith": ["color.text.on-accent"],
       "usage": ["primary-button", "selected-tab-indicator"],
       "rules": "Only for the single primary action per view. Do NOT use for large areas.",
       "platforms": ["web", "ios", "android"] } }
   ```
3. **Generate one agent token index** from the source: name, CSS variable, Swift member,
   Kotlin property, resolved values per mode, description, pairs, deprecation. One file
   serves agents on all three platforms (`agent-context.md`).
4. **Make the grid complete, or make the holes fail to compile.** If `type.title.{sm,md,lg}`
   exists an agent will write `type.body.lg`. Either it exists, or the TypeScript union,
   Swift member or Kotlin property does not, so the guess fails at build time.
   Predictability is the naming property with the most practical leverage.
5. **State the grammar inside the token file**, in the root group's `$description`. One
   background color is named eight ways across public systems; a model trained on all of
   them blends them.
6. **Keep the agent-facing token surface small.** Agents mostly compose components, and the
   look travels through component bindings, not through the agent choosing tokens. Every
   primitive an agent can reach is a way to look generic.

---

## Validation

The name gates (grammar, descriptions, deprecation) run in the verify command alongside the
binding gates; the table lives in `token-bindings.md`. Fixture-test each: a camelCase
segment, an unknown vocabulary word and a missing description must each be observed to
fail. For a new system start strict; when migrating an existing one, warn first (Spectrum
keeps semantic vocabulary at warning level until its tooling matures).

---

## Contested: tokens

- **Ramp steps `1`-`12` vs Tailwind's `50`-`950`.** `color.md` mandates 12-step ramps;
  Tailwind has 11 stops, so aligning primitive names to Tailwind and keeping 12 steps cannot
  both hold. **Resolve:** if consumers and agents can never reference primitives (lint plus
  `--color-*: initial`, so `bg-blue-500` compiles to nothing), primitive names are invisible
  and the Tailwind argument mostly evaporates: keep `1`-`12`. Align to Tailwind's stops only
  if primitives are deliberately exposed as utilities. (`ai-agents.md` covers the agent side.)
- **Full words vs abbreviations** (`background` vs `bg` / `bgColor`). Full words in the
  canonical name; an abbreviation map in the formatter only if it applies on every platform.
- **`inverse` vs `on-*` vs `-foreground`.** All ship at scale. `on-` is the only one that
  names its pair.
- **Ordinal vs word emphasis.** Words for agents and for adding a step later; ordinals for
  layered surfaces.
- **Nested vs flat native identifiers.** Flat by default.
- **High contrast as a third mode or a layer over light and dark.** DTCG's example layers
  it (four contexts); Primer adds theme files. Both keep names stable.

---

## Component naming: the classic collisions, and the tie-breaker

These names are genuinely contested across the industry, with different systems making different (defensible) choices:

| Ambiguous pair/group | What the WAI-ARIA Authoring Practices Guide (APG) actually calls it |
|---|---|
| Modal vs Dialog vs Sheet | **Dialog (Modal)** - APG's own pattern name is literally "Dialog (Modal)". "Sheet" is a platform-specific (usually mobile) visual variant of the same underlying pattern, not a distinct ARIA role. |
| Dropdown vs Select vs Menu vs Combobox | APG has three **distinct, non-interchangeable** patterns: **Listbox** (a list of options, no free text entry), **Menu and Menubar** (a list of actions/commands, not selectable data), **Combobox** (an input with an associated popup, supports free text + filtering). "Dropdown" is not an ARIA pattern name at all - it's a visual description that gets misapplied to all three. Pick the APG pattern that matches the actual interaction (selecting a value = Listbox/Select; triggering an action = Menu; typing to filter = Combobox), then name your component after that, not after "Dropdown." |
| Toast vs Snackbar vs Banner vs Alert | APG has **Alert** (brief, important, non-interrupting message) and **Alert and Message Dialogs** (interrupting, modal, requires a response). "Toast," "Snackbar," and "Banner" are all product-vocabulary variants of the *non-modal* Alert pattern, differentiated by placement/persistence/dismissal behavior, not by ARIA role. Recommendation: name the component after its actual behavior (does it self-dismiss? is it modal? is it page-level and persistent, or transient and floating?), and document which one is which rather than inventing new ARIA-adjacent vocabulary. |
| Chip vs Tag vs Pill vs Badge | Not an APG pattern at all - purely a design-system-vocabulary decision. The distinguishing test that resolves it cleanly: **if the user can click it and it has a selected/toggled state, it's a Chip (interactive filter/category); if it's passive metadata the user cannot act on, it's a Badge.** "Pill" and "Tag" are usually just shape/visual synonyms layered on top of one of those two behavioral categories - avoid having both a Chip and a Tag and a Pill as three separate components; that's the classic naming-smell of accidental duplication. |
| Tooltip vs Popover | APG has both as **distinct** patterns: **Tooltip** triggers on focus/hover only, is non-interactive, purely informational. **Popover isn't in the current APG pattern list directly** but is universally understood as a richer, often-interactive, click-triggered overlay. If content inside needs to be clicked/focused, it cannot be a Tooltip (a11y-wise) - it must be a Popover-pattern component. |
| Drawer vs Sidebar vs Sheet | Not an APG pattern; distinguish by permanence (Sidebar = persistent layout region) vs transience (Drawer/Sheet = temporarily overlays content, dismissible). |

**General rule: align component naming to ARIA role/pattern vocabulary wherever a matching APG pattern exists, and only invent new vocabulary for genuinely non-standard widgets.** This matters more than it sounds like it should, because (a) it keeps your accessibility implementation honest - naming something "Dropdown" invites someone to build a plain `<div>` with a click handler instead of a real Listbox/Combobox, and (b) it's what makes your component names predictable to any new engineer who already knows web platform vocabulary. Full APG pattern list: [w3.org/WAI/ARIA/apg/patterns](https://www.w3.org/WAI/ARIA/apg/patterns).

**On native, the same name means one component across three platforms.** Keep the
platform-neutral name (`Dialog`, `Sheet`, `Switch`, `Menu`) in the registry and the spec,
and let each platform's symbol carry the system prefix (`DSSwitch` / `.toggleStyle(.ds)` on
iOS, `DsSwitch` on Android; `native-build.md` covers why native symbols are prefixed).
Record the system API each component replaces (`SwiftUI.Toggle`,
`androidx.compose.material3.Switch`) in the registry, so an agent that thinks "Toggle"
finds the design-system type. `Sheet` *is* a distinct native component (detents, drag
handle), not just a visual variant of Dialog, so on native it gets its own entry.

## Variant and prop naming

- **`variant` vs `kind` vs `appearance` vs `intent`**: all four are used across real systems (Polaris tends toward `tone`, Primer toward `variant`, Spectrum toward `variant`, Material toward baked-in component-specific names rather than one universal prop). There's no single winner; the actual rule that matters is **internal consistency** - pick one word and use it for the same kind of decision (visual style choice) across every component, and reserve a different word (`size`, `state`) for orthogonal axes.
- **Props name intent, never a look.** Values describe the job (`emphasis="subtle"`, `tone="critical"`, `variant="primary"`), never a colour, a surface number, a weight, a contrast level or a shape (`variant="blue"`, `surfaceLevel={2}`, `fontWeight="bold"`, `contrast="high"`, `rounded`). A look-word is true for one brand only. Razorpay's Blade had to rename exactly these props across 18 components in its v11 brand refresh: `contrast="low"` became `emphasis="subtle"`, `Badge variant="blue"` became `color="primary"`, `Card surfaceLevel={2}` became a background token ([upgrade guide](https://github.com/razorpay/blade/blob/master/packages/blade/docs/migration-docs/upgrade-v11.md)). Lint it: prop values must come from the closed vocabularies above or the component's declared options, and a hue name, a number standing for a surface level, or a weight word fails (`rebrand.md`).
- **Size naming**: t-shirt sizing (`sm`/`md`/`lg`) is more common in component libraries because it's stable under redesign (a numeric scale like `100/200/300` implies precision the design doesn't actually have and forces awkward insertions like `150` later). Numeric steps belong at the primitive token tier, and only when the number is the value itself (`space.16`); a 100-based scale does not mean the same pixels in two systems (see Scale steps above).
- **Boolean props**: `isDisabled` / `isSelected` (explicit `is*` prefix) vs bare `disabled` / `selected`. React/HTML native attribute convention favors the bare form (`disabled` matches the native `<button disabled>` attribute); the `is*` prefix is more common in systems that want boolean props to be visually unambiguous at a glance in JSX. Match whichever your component's underlying platform primitive already uses, to reduce prop-translation friction. Swift and Kotlin conventions differ again (`isEnabled` in SwiftUI's environment, `enabled` in Compose), so share the *meaning* of a prop across platforms, not its spelling.
- **Keep Figma variant property names identical to code prop names, verbatim, including casing.** This is the specific practice Razorpay's Blade calls its core philosophy - "what you see in design is what you get in code," with "all component properties on Figma hav[ing] a 1:1 mapping to React props for ease of translation, there is no exception to this philosophy" ([engineering.razorpay.com/cutting-deep-through-blade](https://engineering.razorpay.com/cutting-deep-through-blade-23a72bcc3bcc)). This isn't just a developer-experience nicety anymore - it's the exact property that makes a design system usable by AI codegen/Figma-MCP tooling, since the agent can map a Figma variant string directly to a prop value with zero translation layer.

## Figma layer and component naming

- **Slash-nested naming** (`Button/Primary/Large`) organizes component variants into Figma's component-set browser hierarchically; this predates and is now largely superseded by native Figma **variant properties** (a single component set with `Variant=Primary`, `Size=Large` as separate properties) - prefer real variant properties over slash-naming where your Figma version supports it, since it maps more directly to a props object in code.
- Keep page/frame organization conventions consistent with your token/component taxonomy (e.g. a "Foundations" page mirrors the primitive+semantic token tiers, a "Components" page mirrors the registry) so a new designer's mental model of the Figma file matches a new engineer's mental model of the codebase.

## Contested: components and variants

- **`variant` vs `intent` vs `tone` as the prop name for visual style.** No consensus; pick one, be consistent within your system.
- **Slash-naming vs native variant properties in Figma.** Native properties are technically superior once your team is on a Figma version/plan that supports them well; slash-naming persists mostly for legacy/historical reasons and simpler mental model for very small teams.
- **`is*`-prefixed booleans vs bare booleans.** Split by platform convention; no universal winner.

## Naming smells (fix these when you see them)

1. A `primary`/`secondary`/`tertiary` token or prop that's ambiguous between "brand palette position" and "visual emphasis hierarchy" in the same system.
2. Three near-duplicate components (Chip/Tag/Pill) that differ only by visual shape, not by behavior - collapse to one component with a shape variant.
3. A component literally named `Dropdown` - check which APG pattern (Listbox/Menu/Combobox) it should actually be and rename/re-implement.
4. Any token or component name containing `new`, `v2`, `old`, `legacy`, `temp` - these should be release/deprecation metadata, not permanent names.
5. Figma variant property names that don't match the code prop names/casing exactly - a drift source for both humans and AI codegen.
6. A prop value that names a look (`blue`, `bold`, `rounded`, `high-contrast`, `level2`) instead of an intent. It breaks at the next rebrand (`rebrand.md`).
7. A type style named after its typeface (`CirkaHeadingBold36`, `InterSemibold16`). Name it by role (`type.title.lg`); the typeface is a primitive.
