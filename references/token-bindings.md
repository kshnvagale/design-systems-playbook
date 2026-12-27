# Token bindings: how tokens attach to components

Names are `naming.md`. Tiers, modes and the pipeline are `tokens.md`. This file is the
layer between tokens and components: which token each part of each component uses, in
each variant and state, on every platform, and how that is generated and checked.

**The default in one line: no named component tokens. One bindings file per component
maps component × part × property × variant × state → semantic token, and the binding code
on web, iOS and Android is generated from it.** The starter generates all three: one
stylesheet per component with every value a `var(--ds-…)`, and one Swift and one Kotlin file per
component that maps options and state to a token accessor (`starter/README.md`).

---

## Component tokens or bindings?

Add a named component token only when (a) a component's value permanently diverges from
every semantic token **and** (b) consumers or theme authors must override that one value
independently. Otherwise components bind semantic tokens through a bindings file. This
refines `tokens.md`'s "the component tier starts empty": **the component tier stays empty;
the binding data is not.**

| System | Choice |
|---|---|
| Atlassian | Semantic only. About 640 tokens (642 in `@atlaskit/tokens` 20.17) and no component color tokens (motion is the exception) |
| Salesforce SLDS 2 | Global hooks kept; component hooks "not currently supported in SLDS 2" [single source] |
| Adobe Spectrum | Moved component data out of token names into Component/Token Relationship records in 2026; the component tier "is expected to be nearly or entirely empty" |
| Material 3 | A full component tier (`md.comp.*`), **generated into code** and never hand-consumed |
| GitHub Primer | Heavy component tokens (118 `button*` per theme), "only used in component CSS" |
| IBM Carbon | A small component tier: 78 of 312 tokens per theme |

**What component tokens cost.** Nate Baldwin's arithmetic: 3 variants × 3 sizes × 4 states
× 12 attributes = **432 tokens for one component**. Spectrum peaked at **210,180 tokens in
an 18MB file**, and renaming a variant became a breaking rename in every framework (2022,
single source). Primer and Material run large component tiers successfully, but both have
dedicated tooling teams, which is Baldwin's own precondition list.

**What binding records buy over named tokens:**

- No public name, so no breaking rename.
- Validation against the component contract: the part, variant and state must exist.
- The record is the codegen input for all three platforms.
- A theme author can still override one cell, by overriding the record instead of finding
  a token.

---

## The bindings file

One `{component}.bindings.json` next to the spec file. It is the single source for how the
component looks. Option names match Figma variant properties and code props verbatim
(`naming.md`).

```jsonc
// button.bindings.json
{
  "component": "button",
  "version": "3.2.0",
  "options": {
    "variant": { "values": ["primary", "secondary", "danger"], "default": "primary" },
    "size":    { "values": ["sm", "md", "lg"], "default": "md" }
  },
  "anatomy": ["container", "label", "icon", "focus-ring", "spinner"],
  "states": [
    { "name": "default" },
    { "name": "hover",    "trigger": "interaction", "precedence": 50, "platforms": ["web", "android"] },
    { "name": "focus",    "trigger": "interaction", "precedence": 60 },
    { "name": "pressed",  "trigger": "interaction", "precedence": 70 },
    { "name": "disabled", "trigger": "prop" },
    { "name": "loading",  "trigger": "prop" }
  ],
  "bindings": [
    { "part": "container", "property": "background", "when": {"variant":"primary"}, "state": "default",  "token": "color.background.accent" },
    { "part": "container", "property": "background", "when": {"variant":"primary"}, "state": "hover",    "token": "color.background.accent.hover" },
    { "part": "container", "property": "background", "when": {"variant":"primary"}, "state": "pressed",  "token": "color.background.accent.pressed" },
    { "part": "container", "property": "background",                                 "state": "disabled", "token": "color.background.disabled" },
    { "part": "label",     "property": "color",      "when": {"variant":"primary"}, "state": "default",  "token": "color.text.on-accent" },
    { "part": "label",     "property": "color",                                      "state": "disabled", "token": "color.text.disabled" },
    { "part": "container", "property": "radius",                                                          "token": "radius.control" },
    { "part": "container", "property": "border-width",                                                    "token": "border.width.control" },
    { "part": "container", "property": "border-color",   "when": {"variant":"primary"},                   "token": "color.border.accent" },
    { "part": "container", "property": "elevation",                                                       "token": "elevation.shadow.control" },
    { "part": "container", "property": "padding-inline", "when": {"size":"md"},                           "token": "space.inset.md" },
    { "part": "container", "property": "padding-block",  "when": {"size":"md"},                           "token": "space.inset.sm" },
    { "part": "container", "property": "motion",                                                          "token": "motion.control.fade" },
    { "part": "container", "property": "min-height",     "when": {"size":"md"},                           "token": "size.control.md" },
    { "part": "container", "property": "min-hit-area",                                                    "token": "size.target.min" },
    { "part": "label",     "property": "typography",     "when": {"size":"md"},                           "token": "type.label.md" },
    { "part": "focus-ring","property": "color",                                      "state": "focus",    "token": "color.border.focus" }
  ],
  "contrast": [
    { "foreground": "label.color", "background": "container.background", "min": 4.5 },
    { "foreground": "focus-ring.color", "background": "$parent", "min": 3.0 }
  ]
}
```

Format rules:

- **The property vocabulary is platform-neutral and closed:** `background`, `gradient`, `color`,
  `border-color`, `border-width`, `radius`, `padding-inline`, `padding-block`, `gap`,
  `min-height`, `min-width`, `min-hit-area`, `typography`, `elevation`, `opacity`,
  `icon-size`, `motion`, `motion-once`. Each emitter maps it: `padding-inline` becomes CSS
  `padding-inline`, SwiftUI `.padding(.horizontal)`, Compose
  `PaddingValues(horizontal = …)`.
- **Bind padding on both axes.** `min-height` alone holds a one-line label; with a wrapped label
  or larger text, the words touch the edge unless `padding-block` keeps them off it.
- **`state` takes a list when a look needs several states at once:** `["invalid", "focus"]` binds
  only when both hold, and beats a binding for either one. Do not invent a merged state name.
- **`platforms` limits a binding or a state to some platforms:** `"platforms": ["android"]`. Use it
  where the platforms really differ, such as Android's ripple or a hover that iPhone lacks. A
  *value* that differs belongs on the token instead (`naming.md`).
- **"Nothing here" is written down too,** so the gate can tell a decision from an omission. Bind a
  token that is empty today (a `0` width, an empty shadow or gradient) when a rebrand may fill it.
  Write `"token": "none"` when the part has none by design; it works for `background`, `gradient`,
  `border-color`, `border-width`, `elevation` and both motions. Contrast on a see-through fill is
  measured against what is behind it: the canvas and the surface.
- **`gradient` is drawn over `background`,** which stays a solid color underneath. A gloss is a
  gradient with see-through stops over that color. A change of gradient does not fade; the color
  under it does.
- **`motion` binds a transition token** (duration, easing) and eases only the properties that the
  part's own states change. On a part whose states change nothing, such as a spinner, the web
  output is the private `--_motion`, for the component's own keyframes. Say in the token's description what happens under reduced motion.
- **`motion-once` plays one time when its state begins, and rests on its last frame.** On web the
  component owns the keyframes and writes `animation: shine var(--_motion-once)`; under reduced
  motion it starts on the last frame. On native it is the same transition value as `motion`: play it
  once, or skip to the end.
- **Bind the full visual set on every visible part,** even where the current brand shows
  nothing: background, color, border-color, border-width, radius, elevation, padding and
  typography as they apply to the part. The value can be `0` or no shadow today; the binding
  is what lets a rebrand add an outline or a shadow without editing the component. Material
  binds its filled button's container elevation to `level0` for the same reason
  (`rebrand.md`).
- **Missing cells inherit.** A binding with no `state` applies in every state; one with no
  `when` applies to every option value.
- **Only semantic tokens, or declared component tokens, may appear in `token`.** A
  primitive is an error.
- **Generated, never hand-copied, into:** the Tokens section of the spec file
  (`build-architecture.md`), the Storybook and catalog docs tables, the Figma
  bound-variables audit, and the agent's `get_component` answer (`agent-context.md`).
- **On an existing library, extract it from Figma deterministically** (Nathan Curtis's
  Specs plugin and CLI output token references per anatomy element), then make the bindings
  file the reviewed source and audit Figma against it.

Material publishes the same data as per-component token tables and JSON
(`md.comp.filled-button.container.color: primary`). Fluent iOS hard-codes it as a Swift
`switch` in `ButtonTokenSet`: correct, but not readable by lint or agents. That is the
failure the bindings file exists to prevent.

---

## States across touch and pointer

**Canonical states**, adapted from Spectrum's normative state model:

| State | Trigger | Precedence | Web | iOS | Android |
|---|---|---|---|---|---|
| `default` | | 0 | rest | normal | enabled |
| `hover` | interaction | 50 | `:hover` inside `@media (hover: hover)` | **none on iPhone**; iPadOS pointer uses the system `hoverEffect`, so do not token it | `HoverInteraction` (mouse, stylus, desktop windowing) |
| `focus` (keyboard) | interaction | 60 | `:focus-visible` | `@FocusState` (hardware keyboard, Full Keyboard Access) | `FocusInteraction` |
| `pressed` | interaction | 70 | `:active` | `configuration.isPressed`; UIKit calls it highlighted | `PressInteraction` |
| `dragged` | interaction | 80 | drag | drag | M3 dragged |
| `selected` | prop | | `aria-selected` / `aria-pressed` | `isSelected` trait | `selected` |
| `disabled` | prop | disables interactions | `disabled` | `@Environment(\.isEnabled)` | `enabled = false` |
| `invalid`, `read-only`, `loading`, `indeterminate` | prop | | | | |

**Resolution, per property** (Spectrum's algorithm):

1. Normalize aliases (`active` and `pressed` are one id).
2. If `disabled`, drop hover, pressed and dragged, and let the disabled binding win. `loading`
   drops the same three on a control that ignores presses while busy. Focus stays: a control that
   is only `aria-disabled` can still be reached, and has to show it.
3. Keep the bindings whose state set is a subset of the active states.
4. The most specific match wins (`[selected, pressed]` beats `[pressed]`).
5. Ties break by precedence: **pressed > focus > hover > prop states**. A prop state has no
   precedence, so it never hides an interaction by accident: a read-only field still shows focus.
   To let a prop state win, give it a `precedence`, or bind the pair.

The starter's gates, stylesheet and native code all resolve through one function
(`starter/scripts/lib/bindings.mjs`), so they cannot disagree about this order.

"States that define no token for a property do not affect it": a focus state that binds only
a ring never changes the fill.

### Explicit per-state colors, not runtime state layers

Material 3 draws hover, focus, pressed and dragged as an overlay of the content color at
fixed opacities (hover 0.08, focus and pressed 0.10, dragged 0.16 in the current token
data [single source]), and disabled as opacity. Every other system read for this file
ships concrete per-state colors: Atlassian `.hovered` / `.pressed`, Polaris `-hover` /
`-active`, Primer `-rest` / `-hover` / `-active`, Fluent `Hover` / `Pressed`, Blade
`highlighted`, Radix steps 3/4/5. Do the same:

1. Contrast validation needs a concrete color per state and mode; an overlay on a
   translucent or image background has no fixed value.
2. SwiftUI and CSS have no state-layer primitive, so you would rebuild Material's overlay
   twice to get a value you could have authored.
3. Opacity-based disabled has unpredictable contrast in dark mode.

If you want the Material feel, **keep the overlay opacities as build-time inputs**: compute
`mix(background, content, 0.08)` and write the result as the `.hover` token.

### Touch rules

- **Pressed is mandatory on every component that acts on a press, on every platform**, visible
  within one frame. **Text entry is the exception:** pressing a field moves focus into it, and
  focus is the feedback. Mark it `"interaction": "text-entry"` in its bindings file and gate B2
  asks for focus and disabled only. **Hover is optional and never the only affordance.**
- **Never reuse the hover color as pressed on touch.** On web the states are sequential; on
  touch, press is the only feedback, so it must be the stronger step (Radix reserves step 5
  for it).
- **Android ripple or your pressed color, never both.** Either set `indication = null` in
  design-system components and draw the pressed token, or keep the ripple and bind pressed
  = default for Android only (`"platforms": ["android"]`). Material's ripple also tints on hover
  and focus, on top of your own hover and focus colors: `native-build.md` has the fix.
- **A design-system `ButtonStyle` replaces iOS's built-in dimming**, so it must render
  pressed from `configuration.isPressed`. Fluent iOS shows the right shape: background,
  pressed, focused and disabled colors, and no hover.
- System controls left native (`native-design.md`) keep their own pressed feedback.

---

## Generating the binding layer on each platform

**Generate the binding layer; hand-write behavior.** This is how Google ships Compose
Material 3 itself: `FilledButtonTokens.kt` starts `// GENERATED CODE - DO NOT MODIFY BY HAND`,
and the hand-written `ButtonDefaults` reads it. Flutter's Material defaults were generated
the same way.

**Web.** Per-component CSS custom properties resolved from bindings, with a cva variant map
generated from `options` so the TypeScript union and the bindings cannot disagree:

```css
/* generated: button.css, shortened */
.ds-button.ds-button { border-radius: var(--ds-radius-control); }
.ds-button.ds-button:where([data-variant="primary"]) {
  background-color: var(--ds-color-background-accent); color: var(--ds-color-text-on-accent); }
@media (hover: hover) {
  .ds-button.ds-button:where([data-variant="primary"]:hover:not(:disabled, [aria-disabled="true"])) {
    background-color: var(--ds-color-background-accent-hover); } }
.ds-button.ds-button:where(:focus-visible) { outline-color: var(--ds-color-border-focus); }
.ds-button.ds-button:where([data-variant="primary"]:active:not(:disabled, [aria-disabled="true"])) {
  background-color: var(--ds-color-background-accent-pressed); }
.ds-button.ds-button:where(:disabled) { background-color: var(--ds-color-background-disabled); }
```

Four things in it matter, whatever generator you write:

- **One weight for every rule.** Conditions sit in `:where()`, which
  [adds no specificity](https://developer.mozilla.org/docs/Web/CSS/:where),
  so source order alone decides and follows the resolution order above.
- **The root class twice.** An app's own `button { color: inherit }` or a page-wide
  `:focus-visible { outline: … }` must not replace a component's colors. With the class
  written once, the page-wide focus rule ties with it, and whichever stylesheet loads last wins.
- **Hover sits behind `(hover: hover)` and stops on a disabled or busy control,** or it sticks
  after a tap (`mobile-web.md`).
- **A filled control gets a 1px outline in `@media (forced-colors: active)`,** because high
  contrast mode removes the fill and the shadow that gave it a shape.

Private `--_` locals, if you use them, are the escape-hatch line in `components.md`. **Register each
one with `@property` and `inherits: false`,** as the starter does, or a component nested in another
takes its parent's look. Read them on the element they are set on: a `::after` needs its own part.
Never do this to the `--ds-` tokens. They sit on the root and reach components only by inheriting.

**SwiftUI.** A generated resolved-style table and a hand-written `ButtonStyle` that reads it:

```swift
// generated: DSButtonTokens.swift
struct DSButtonResolved { let background: Color; let foreground: Color; let radius: CGFloat; let minHeight: CGFloat }
enum DSButtonTokens {
  static func resolve(variant: DSButton.Variant, size: DSButton.Size,
                      isPressed: Bool, isEnabled: Bool, theme: DSTheme) -> DSButtonResolved { /* generated switch */ }
}
// hand-written
struct DSButtonStyle: ButtonStyle {
  var variant: DSButton.Variant; var size: DSButton.Size
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.dsTheme) private var theme
  func makeBody(configuration: Configuration) -> some View {
    let t = DSButtonTokens.resolve(variant: variant, size: size, isPressed: configuration.isPressed,
                                   isEnabled: isEnabled, theme: theme)
    configuration.label.foregroundStyle(t.foreground).frame(minHeight: t.minHeight)
      .background(t.background, in: .rect(cornerRadius: t.radius))
  }
}
```

**Compose.** Generated internal tokens, and a public `DsButtonDefaults` returning an
`@Immutable DsButtonColors` with explicit hover and pressed colors (Material's
`ButtonColors` has only enabled and disabled, because Material relies on ripple and state
layers):

```kotlin
// generated
internal object DsButtonPrimaryTokens {
  val ContainerColor = DsColorKey.BackgroundAccent
  val PressedContainerColor = DsColorKey.BackgroundAccentPressed
  val HoveredContainerColor = DsColorKey.BackgroundAccentHover
  val DisabledContainerColor = DsColorKey.BackgroundDisabled
  val LabelTextColor = DsColorKey.TextOnAccent
}
// hand-written
@Immutable class DsButtonColors(val container: Color, val containerHovered: Color,
  val containerPressed: Color, val containerDisabled: Color, val content: Color, val contentDisabled: Color)
object DsButtonDefaults {
  @Composable fun primaryColors(): DsButtonColors = /* built from DsButtonPrimaryTokens via DsTheme */
}
```

**Parity.** One bindings file drives three generators. CI runs each generator in check mode
(the token drift gate, extended to Swift and Kotlin). A parity test resolves each
component's variant × state matrix on all three platforms and compares the *resolved token
names per cell*, not pixels. Per-platform pixel snapshots stay as they are
(`native-build.md`).

Some teams generate only the resolved-token tables and hand-write the resolve logic. That
is fine; the rule is that **no hand-written file references a token that is not in a
bindings file**, and lint checks it.

---

## Validation gates

Add these to the ordered verify command (`build-architecture.md`), after token drift. Each
is cross-artifact, the category `build-architecture.md` says agents fail most.

| # | Gate | Checks |
|---|---|---|
| N1 | Name grammar | Every segment is in its vocabulary; tier matches grammar; no camelCase segments, digit-leading nested members, case-insensitive duplicates or reserved words; depth cap (`naming.md`) |
| N2 | Descriptions | Every semantic token has a `$description` matching the template |
| N3 | Deprecation | Every `$deprecated` token has a replacement; usages counted; removed names have a codemod map (Primer, Atlassian ship these) |
| B1 | Binding resolves | Every `token` exists, is semantic (or a declared component token, never a primitive), and its type matches the binding `property` |
| B2 | Binding coverage | Every part × property × variant × required state resolves, on every platform. `pressed`, `disabled` and `focus` required for interactive components, without `pressed` for text entry; `hover` only where declared |
| B3 | Contrast through the mapping | Every `contrast` pair, per variant × state × platform × resolver context, meets its minimum, with each interaction also crossed with each prop state. A gradient is measured at every stop and between them, and needs a pair when text can sit on it. Disabled pairs warn, not fail. Atlassian ships 4,055 generated contrast pairs from the same idea |
| B4 | No token outside its binding | Platform source references tokens only through generated component code; a component token used in another component fails |
| B5 | Full visual set | Every visible part binds the full visual set for its kind (container: background, border-color, border-width, radius, elevation, padding on both axes; text part: color, typography), even where the value is `0`. A missing property is a rebrand that needs code (`rebrand.md`) |
| B6 | No hidden style | A part bound to nothing (`none`, an empty shadow or gradient, a `0` border) has no hand-written style for the same property. The generated rule wins silently, so the look would never show |
| D1 | Generated drift | CSS, Swift, Kotlin and the Figma payload equal a clean rebuild |
| D2 | Design tool drift | Figma variables (names, modes, code syntax, scopes) equal the generated payload; component instances bind only allowed variables. On Elyx, the generated `.elyx` token files equal a clean rebuild and `elyx diagnostics` passes (`designer-library.md`) |

**Fixture-test every gate.** A primitive in `token`, a missing `pressed`, a failing pair and
a camelCase segment must each be observed to fail before the gate is trusted.

---

## Contested

- **Bindings file vs named component tokens as the override API.** Theme authors at Primer
  and Material override named tokens; with bindings they override records by
  `(component, part, property, when, state)`. Same expressiveness, no public names, but
  less discoverable in Figma, which binds variables, not records. If designers must override
  per component in Figma, create named component variables for those cells only.
- **Brand pressed color vs platform pressed feedback.** A dimming iOS button and a rippling
  Android button feel native; one pressed color everywhere feels branded. Default: the
  brand pressed color on design-system controls, system controls left alone.
- **Generating Swift and Kotlin code at all.** Generating the tables only is acceptable;
  the no-unbound-token lint is the part that matters.
- **Compose Styles API.** Aimed at exactly this layer (state blocks such as `pressed {}`),
  but experimental and being reshaped. Not in 2026.
- **Hard fail vs warn on vocabulary.** Strict for a new system; warnings while migrating.
