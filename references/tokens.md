# Token architecture, dark mode, and multi-theme reference

## The three tiers, and what each one is actually for

**Every mature system converges on the same three-tier model**, even though the names
differ.

| Tier | Material 3 | Salesforce / EightShapes | What it is |
|---|---|---|---|
| 1 | Reference tokens (`md.ref.*`) | Global / primitive tokens | Raw values. `blue.90`, `space.400`, `#E8DEF8`. No meaning, just a scale. |
| 2 | System tokens (`md.sys.*`) | Alias / semantic tokens | Meaning. `color.background.primary`, `surface.raised`. Points to tier 1. Swaps per theme/mode. |
| 3 | Component tokens (`md.comp.*`) | Component-specific tokens | `button.container.color`. Points to tier 2 (ideally). Exists so one component can change without touching the semantic layer. |

**The chain resolves downward.** Material's own diagram: a button's container color is
stored in a component token, which points to a system token, which points to a reference
token, which resolves to a hex value. Tokens can be tagged with a **context** (dark theme,
dense layout, RTL), and the same system token resolves differently per context.
Source: [m3.material.io/foundations/design-tokens](https://m3.material.io/foundations/design-tokens).

**Rule of thumb on tier 3:** most teams do not need it until they have more than one
platform, or a component whose visual identity diverges from the semantic layer often
enough to cause churn.

Adding it too early is the single most common over-engineering mistake (see Contested
below). **Three tiers in the schema. The component tier starts empty and stays empty until
two components must permanently diverge from the same semantic value. Components consume
their own component tokens if any exist, otherwise semantic, never primitives. Designers
pick from semantic only.** Promote a semantic token to a
component token only when two different components need to diverge from the same semantic
value.

## How many tokens should you actually have

There is real disagreement here, captured directly from practitioners on r/DesignSystems
([reddit.com/r/DesignSystems/comments/1ihf57j](https://www.reddit.com/r/DesignSystems/comments/1ihf57j/am_i_missing_something_or_are_we_overengineering/)):

- **The case for fewer.** One practitioner: "You don't need more than 100-200 tokens in a
  system, and even that might be overkill... I worked with one client that had ~1500
  tokens for the text field alone. That's way way way too many."
- **The counter.** "laughs in white-label multi-device" - multi-brand and multi-platform
  genuinely need more.
- **The consensus that emerged: the complexity is fine if it is hidden.** If every
  component token is linked to a semantic token, and every semantic token is linked to a
  primitive, "there's no room for error, you use the right tools, it's simple overrides
  nothing more." The failure mode is not the tier count, it is exposing all tiers to
  designers at once in Figma, which "leads to errors and slows down workflows."
- **Reference points from real shipped systems.** Instacart's live site exposes 64 CSS
  custom properties, already semantic. Blinkit exposes 222-282, mostly raw primitives with
  an internal ramp scheme and no semantic layer. That contrast is the evidence: skipping
  the semantic tier is what makes token counts balloon, because every consumer then
  references primitives directly and nothing can be themed cleanly.

**Practical target for a single-brand, single-platform system at 10k+ users:** roughly
60-85 **colour** primitives (see `color.md`, the single source) plus roughly 40-60
non-colour primitives from the scales below, and 60-120 semantic tokens. Component tokens
added only as needed. A full system total near 110-150 primitives is normal and is not a
signal to truncate ramps.

See `color.md` for how the primitive count is derived. It is the single source for palette
sizing, and any number here defers to it.

**If you are building multi-brand or multi-platform from day one**, budget more, but keep
the growth in the primitive layer (more brand palettes) rather than the semantic layer.
Semantic names should stay stable across brands. `color.md` covers how much headroom
multi-brand actually needs.

## When a component token earns its place

Three cases, because the rule is easy to state and easy to over-apply.

**No component token needed (the common case, ~90% of components).**

```
primitive   color.green.9            = #16A34A
semantic    color.background.accent = {color.green.9}

Button binds container.background → color.background.accent
Chip binds   container.background → color.background.accent
```

Both consume the semantic token. The component tier stays empty.

**A component token earns its place.** Design decides the Chip's selected fill should be
permanently one step darker than the Button's. A standing decision, not a one-off.

```
(a)  color.background.accent.chip    = {color.green.10}   wrong: pollutes the semantic layer
(b)  chip.container.background.selected = {color.green.10} acceptable: named component token
(c)  chip.bindings.json: container / background / selected → color.background.accent.strong
                                                         default: a binding record
```

(a) is wrong because it is not a new *meaning*, it is the same meaning with a different
value for one component. Do that ten times and the semantic layer has 200 tokens nobody can
navigate. Prefer (c) when a semantic token with the right meaning exists: the divergence
lives in the component's bindings file with no public name to rename later. Reach for (b)
only when theme authors must override that one cell independently. `token-bindings.md`
has the full argument and the format.

**Not a component token.** Button needs different padding on mobile. That is a variant or a
responsive value. Component tokens exist only to diverge from the semantic layer, not to
name every property a component has.

**Why the tier exists from day one even while empty:** adding a tier later means
restructuring the token file and every reference into it. Its emptiness is the signal you
are doing it right, not evidence it should be deleted. **The component tier stays empty;
the binding data does not.** Every component still gets a bindings file.

## Dark mode: do not invert, build a second value set

**The single most-repeated failure mode across every source** is treating dark mode as
"invert the light palette." It does not work, for seven reasons.

**1. Pure black is wrong.** Material's own guidance: use `#121212` (dark grey), not
`#000000`. Dark grey surfaces "can express a wider range of color, elevation, and depth,
because it's easier to see shadows on grey (instead of black)," and light text on dark grey
has lower contrast than on pure black, reducing eye strain
([m2.material.io/design/color/dark-theme.html](https://m2.material.io/design/color/dark-theme.html)).

Exception: OLED battery-constrained contexts such as wearables can justify true black, but
accept the tradeoff of motion blur when pixels switch, per multiple sources including
[atmos.style/blog/dark-mode-ui-best-practices](https://atmos.style/blog/dark-mode-ui-best-practices).

**2. Saturated colors vibrate on dark backgrounds.** Desaturate brand and accent colors for
dark mode. Roughly 20 points of saturation lower than the light-mode equivalent is the
commonly cited rule of thumb ([atmos.style](https://atmos.style/blog/dark-mode-ui-best-practices)).
Material's own dark theme properties state colors must be "desaturated so they pass WCAG AA
(4.5:1)... at all elevation levels."

**3. Elevation flips from shadow to lightness.** In light mode, higher elevation means a
bigger shadow. In dark mode shadows barely register against a dark background, so Material's
answer is **higher elevation means a lighter surface**, via a semi-transparent white overlay
whose opacity increases with elevation:

| Elevation | White overlay opacity |
|---|---|
| 0dp | 0% |
| 1dp | 5% |
| 2dp | 7% |
| 3dp | 8% |
| 4dp | 9% |
| 6dp | 11% |
| 8dp | 12% |
| 12dp | 14% |
| 16dp | 15% |
| 24dp | 16% |

**Important version note:** the overlay table above is Material *2*. Material *3* replaced
the semi-transparent-overlay mechanic with **tonal elevation**: a set of discrete named
surface tones (`surface`, `surface-container-lowest`, `surface-container-low`,
`surface-container`, `surface-container-high`, `surface-container-highest`) that you pick
directly rather than computing an overlay.

If you inherited an `md-sys-color-surface-tint` token from an older Material Theme Builder
export, that is a legacy artifact of the M2 overlay model, not current M3 practice. The M2
opacity table is still the clearest published explanation of *why* lightness encodes
elevation on dark, which is why it is reproduced here. Implement it as discrete surface
tokens rather than runtime overlays.

Source: [m2.material.io/design/color/dark-theme.html](https://m2.material.io/design/color/dark-theme.html).
Overlays are **not** applied to surfaces already using a primary or secondary brand color,
only to neutral surface containers. Do not use light glows instead of shadows; they do not
read as elevation.

**4. On-brand dark backgrounds.** To make a dark surface feel branded instead of generic
slate, blend a low-opacity version of your primary color into the dark base: `#121212` plus
8% primary gives a branded dark base, per Material.

A practitioner case study reproduced this exactly for a fintech ("Tenet UI"): base dark
background `#09111A`, which puts pure white text at roughly 19:1
([fourzerothree.in/p/scalable-accessible-dark-mode](https://www.fourzerothree.in/p/scalable-accessible-dark-mode)).

**5. The 15.8:1 figure.** Material states this as a requirement for dark surfaces carrying
100% white body text. **Treat it as Material's stated floor, not as a derived one.** The
tempting derivation - that you need 15.8:1 at the base so the most elevated surface still
clears 4.5:1 - does not hold arithmetically: `#121212` with the 16% white overlay at 24dp
gives `#383838`, which is 11.73:1 against white, far above 4.5. The real reasons to start
dark are elevation headroom and reduced eye strain. Work backward from your highest
elevation surface anyway, but do not justify it with that number.

**6. "On" colors carry hierarchy via opacity, not new hues.** Material's dark theme text
hierarchy: high-emphasis text at 87% white opacity, medium and hint at 60%, disabled at
38%. High-priority text is deliberately not pure `#FFFFFF`, because a fully bright color
visually vibrates against a dark background
([codelabs.developers.google.com/codelabs/design-material-darktheme](https://codelabs.developers.google.com/codelabs/design-material-darktheme)).

**7. Shadows need their own dark-mode values.** A shadow authored for a white background is
often invisible or wrong on a dark one. If your token pipeline handles color modes but not
shadow tokens per mode, you will ship dark cards with no visible separation
([zeroheight.com/learn, Figma modes guide](https://zeroheight.com/learn/figma-variable-modes-in-depth-theming-dark-mode-and-brand-switching/)).

**Practical build sequence for dark mode:** author the semantic layer first (surface,
content, border, action families), design light mode fully, then author a **second value
set for the same semantic names**, not a mechanical inversion.

Test the darkest and lightest elevation extremes for contrast before filling in the middle
steps. Treat dark mode as equally first-class from day one if you can; retrofitting it
later means re-touching every component's hover, pressed, and disabled states, which is
where most of the real bugs hide.

**A specific trap to expect:** lightening hover and pressed states is the intuitive
dark-mode move, and it routinely destroys contrast against light labels. A dark theme can
introduce accessibility failures the light theme never had.

## Theme axes beyond light/dark

**Real systems stack more than one axis.** Each is independent, and each multiplies the
others if you let it.

| Axis | Values | Notes |
|---|---|---|
| **Mode** | light / dark | The one everyone plans for |
| **Density** | comfortable / compact | Common in enterprise and data-heavy UI |
| **Brand** | multi-tenant / white-label | The most expensive to retrofit |
| **Platform** | web / iOS / Android / RN | **Not a context.** Platform is a build output: one source, one name, per-platform values where needed (`size.target.min`; syntax in `naming.md`). Forces a platform-neutral source. `native-build.md` |
| **Contrast** | standard / high-contrast | **Genuinely distinct from dark mode.** Do not collapse the two. |

**Keep theme and mode as separate, composable dimensions.** Nathan Curtis draws this
distinction explicitly: a theme (a brand or product line) is orthogonal to a mode, and a
single theme can have its own light *and* dark variant.

**Neither theme nor mode goes in the token name.** Both are DTCG Resolver contexts (and
Figma modes) over identical names; Curtis's older naming shape with `on-mode` at the end is
superseded by that. The one exception is a token that must not change with mode, which
says `static` (`naming.md`). Collapsing brand and mode into one axis is what makes token
counts explode combinatorially.

**Only the semantic layer branches per axis; the primitive layer is shared.** This is the
way to avoid combinatorial explosion, per zeroheight's token guide and confirmed by Blade's
own architecture. A brand-mode swap should only ever remap which primitives the semantic
aliases point to, never invent new semantic names per brand.

**A rebrand is the same move over time.** The new brand is a new value set for the brand
context, generated from a new `foundations.params.json`, shipped beside the old one and
switched by flag, never a rename of the semantic layer. What tokens can and cannot carry,
and the rollout, are in `rebrand.md`.

Razorpay's Blade did exactly this for its Payment and Banking brand themes across light and
dark, then collapsed onto **Figma Variables specifically to kill combinatorial mode
explosion**. Before variables, multiple modes times multiple themes times every component
caused "massive memory consumption" and slow files. After variables, "we have been able to
streamline Blade into a single theme which massively boosts designer productivity"
([figma.com/customers/razorpay](https://www.figma.com/customers/razorpay-boosting-design-system-adoption-and-collaboration/)).

## Tooling and pipeline

**W3C Design Tokens Community Group (DTCG) format** reached its first stable version,
**2025.10**, in October 2025 ([designtokens.org](https://www.designtokens.org/),
[w3.org/community/design-tokens](https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/)).

Tokens are JSON with `$type`, `$value`, and `$description` keys, and a token can alias
another with `{token.path}` syntax. This is now the interchange format Figma Variables,
Style Dictionary, and Tokens Studio all converge on. Author in this format if you want tool
portability.

**Style Dictionary v4+** has first-class DTCG support and is the dominant build pipeline:
JSON tokens in, platform-specific outputs out (CSS custom properties, iOS, Android, SCSS).
See [styledictionary.com](https://styledictionary.com/) and
[github.com/style-dictionary/style-dictionary](https://github.com/style-dictionary/style-dictionary).
Style Dictionary 5.x reads DTCG 2025.10 structured colors and dimensions, but as of 5.8 has
**no Resolver support and no iOS asset-catalog format**; run one build per resolver context
and write a custom `.colorset` format if you ship iOS. The starter's build reads a Resolver
file directly (`starter/README.md`), so its example is the file shape to copy even if your
pipeline is Style Dictionary. `native-build.md` covers native
outputs (asset catalogs plus Swift, a Kotlin `DsTheme`) and Terrazzo as the alternative.

**If the user chose Elyx**, the design-tool side is generated `.elyx` token files with `appearance`
and `brand` contexts, and the plan limits below do not apply (`designer-library.md`).

**Figma Variables** are the design-tool-side equivalent of tokens, organized into
**collections** with **modes** (Light/Dark, Brand A/B). **Mode limits are per plan and were
raised on 28 October 2025:**

| Plan | Variable modes per collection |
|---|---|
| Starter | Not available |
| Professional | Up to 10 |
| Organization | Up to 20 |
| Enterprise | Unlimited (via extended collections) |

Source: [help.figma.com, Figma plans and features](https://help.figma.com/hc/en-us/articles/360040328273-Figma-plans-and-features).
**Verify these before architecting around them.** Figma has changed them at least once, and
older articles still quote the previous 4-per-collection and 40-on-Enterprise limits.

If you genuinely exceed your plan's mode count, the escapes are group-based organization
within one mode, separate semantic collections per brand, or Tokens Studio.

**Note the design implication:** on Professional, 10 modes means roughly 5 brands across
light and dark before you run out. That is a real architectural ceiling for a white-label
product, and a reason to keep brand and mode as separate collections rather than one
multiplied matrix.

**Common mistake in Figma:** applying a mode override on a deeply nested component instead
of at the page or frame level. The mode then does not cascade to siblings. Apply mode
switches at the highest relevant container.

**Single source of truth:** the practical answer most systems converge on is **code is the
source of truth for values, and Figma variables mirror it**, not the reverse, because code
is what ships and what CI can lint. Figma-first works only if you have a reliable export
pipeline (native DTCG export, or Tokens Studio) feeding Style Dictionary. Otherwise design
and code silently drift.

## Units: px or rem, decided per token type

**This file is the single source for unit decisions.** Other files point here rather than
restating the table.

It is not one decision. Josh Comeau's test resolves most of the disagreement
([joshwcomeau.com](https://www.joshwcomeau.com/css/surprising-truth-about-pixels-and-accessibility/)):

> **Should this value scale up when the user increases their browser's default font size?**
> If yes, `rem`. If no, `px`.

### Two mechanisms, and conflating them causes most bad advice

- **Browser zoom** (Cmd/Ctrl +) scales *everything*, `px` included, in every major browser.
- **The default font-size setting**, set once in browser preferences, only rescales `rem`,
  `em`, and `%`. `px` ignores it. This is the gap `rem` closes: a user who sets a larger
  default once, rather than zooming every site, gets nothing from `px` text.

### What WCAG actually requires

- **SC 1.4.4 Resize Text (AA):** text resizable to 200% without loss of content or
  function. Zoom scales `px`, so **`px` typography is not by itself a 1.4.4 failure.**
- **SC 1.4.10 Reflow (AA):** content usable without two-directional scrolling at a
  **320 CSS px wide viewport**, the equivalent of 400% zoom on a 1280px screen. That is a
  layout requirement, satisfied by responsive design, not by unit choice.

So the case for `rem` is not "px fails WCAG." It is narrower and still real: `px` typography
disables an assistive setting some users rely on everywhere.

### The per-token-type table

| Token type | Unit | Reason |
|---|---|---|
| Font size | `rem` | Must respond to the default font-size setting, not only zoom |
| Line height | Unitless (`1.5`) | Scales with its font size; a unit compounds or fails to scale |
| Spacing around and between text | `rem` | Larger text needs proportionally more room, or lines start crowding |
| Spacing that defines a fixed shape | `px`, as a deliberate exception | An icon grid gap or fixed-width control should hold its shape and let text wrap |
| Border width | `px` | A 1px hairline should stay 1px |
| Border radius | `px` | A shape decision, not a reading-comfort one |
| Icon size | `px`, or `rem` when paired 1:1 with a type role | Decide per icon role; if it sits in a line of text it should track that text |
| Shadow offset and blur | `px` | Purely visual |
| Media and container query breakpoints | `rem` | See below |
| Max width of text containers | `ch` | Ties directly to line length in characters, which is the actual goal |

**Default spacing to `rem`.** The `px` row is an exception to reach for on purpose, per
case, not a second default.

### Breakpoints in rem, the counterintuitive one

A `px` breakpoint does not move when the user raises their default font size. A `rem`
breakpoint does, so a user with larger text drops into the narrower layout at a wider
physical screen. That is correct: breakpoints should track **available space for content**,
and doubling the font size halves that space exactly like a narrower screen would. Tailwind
v4 defines its default breakpoints in `rem` for this reason (`--breakpoint-sm: 40rem`).

Old Safari bugs with relative units inside media queries are not a practical concern in
current evergreen browsers.

### Never use the 62.5% trick

`html { font-size: 62.5% }` makes `1rem = 10px` for easier arithmetic, and breaks every
third-party component, embed, and extension that assumes `1rem` is readable, rendering them
37.5% too small. There is no clean incremental way back out, because every `rem` value in the
codebase changes meaning. If the arithmetic is the friction, fix it at build time instead.

### Author in px, compile to rem

Design tools work in `px`, so let the token source say `space.16 = 16px` and convert at
build time with Style Dictionary's `size/pxToRem` transform at base 16. Designers read
familiar numbers, the browser gets the accessible unit, and nobody hand-types `1.0625rem`.
Same principle as the rest of the pipeline: generate deterministically, do not hand-author.

### Fluid type: anchor clamp() in rem, never bare vw

Browsers do not scale viewport units on zoom, so `font-size: 5vw` can fail to reach 200%
when the user zooms to 200%, a real SC 1.4.4 risk. Use a `rem` floor and ceiling with `vw`
only interpolating between them, for example `clamp(1.75rem, 1rem + 3vw, 3rem)`, and check
that it actually doubles at 200% zoom across your breakpoints. Which roles should be fluid
at all is covered in `mobile-web.md`.

### Mobile: 16px is a hard floor, and it is a resolved-pixel rule

iOS Safari zooms into any input whose **computed** font size is under 16px, regardless of
the source unit. `1rem` at the default root is 16px and safe; `0.875rem` is 14px and
triggers zoom. See `mobile-web.md`.

### What real systems ship, verified

| System | Approach |
|---|---|
| Tailwind v4 | `rem`. A single `--spacing: 0.25rem` multiplier, so `p-4` is `1rem`. Breakpoints in `rem`. |
| Radix Themes | **`px` times a scaling variable**, for example `--space-1: calc(4px * var(--scaling))`. Deliberately independent of the default font-size setting. |

Only verified entries are listed. Check any other system's actual source before citing it.

### Native: the same test, different units

The question carries over unchanged: *should this scale when the user raises their text
size?* Yes becomes a text style on iOS (`relativeTo:`, so Dynamic Type scales it) and `sp`
on Android, **including line height**. No becomes `pt` on iOS and `dp` on Android. Author
in `px` in the source (DTCG allows only `px` and `rem`) and convert at build time at
1px = 1pt = 1dp. Never put padding in `sp`. Role mapping and the test extremes (AX5, 200%)
are in `native-design.md`; the emitters are in `native-build.md`.

### Agent implications, stated as inference

There is no direct evidence on whether `rem` or `px` changes how reliably an agent produces
on-scale values. What is documented (`ai-agents.md`) is that models are heavily trained on
Tailwind defaults, which are `rem`. Aligning to `rem` is therefore at worst neutral and
plausibly reduces friction. Treat that as reasoning, not a finding.

### Contested

- **Radix Themes' px-with-scaling approach is a legitimate dissent**, not a mistake. It
  trades respecting the default font-size setting for predictable layout and a single
  product-controlled scaling knob. If you adopt Radix Themes you inherit that choice.
- **How much spacing should be `rem`.** Everything-`rem` is simpler and scales uniformly;
  selective `px` for fixed shapes is more precise and more work to keep consistent.

## Non-color token types

**Color gets the attention; these are where systems quietly rot.** Same tiering discipline
applies to all of them.

| Type | Guidance | Watch out for |
|---|---|---|
| **Spacing** | Two camps: a 4pt grid (`4, 8, 12, 16, 20, 24...`) for fine component control, and an 8pt grid (`8, 16, 24, 32...`) for page rhythm. Most production systems use a hybrid: a 4px base unit, exposing only the even multiples as the default scale. | Keep it coarse, 8-10 steps. A scale with 20+ spacing steps means designers are eyeballing values instead of composing from the scale. Reserve the 4px step for icon-to-label gaps and similar micro-adjustments. |
| **Typography** | Use **composite tokens**: one token bundles family, size, weight, line height, letter spacing, and case. Material 3 does this, with each of its ~30 type-scale styles as "a single token" ([m3 type-scale-tokens](https://m3.material.io/styles/typography/type-scale-tokens)). | Four separate atomic tokens that a designer must remember to combine consistently. DTCG recommends composites for "closely related style properties that are always applied together" ([designtokens.org/tr/drafts/format](https://www.designtokens.org/tr/drafts/format/)). |
| **Motion** | Name by **intent**, not by raw value. Atlassian's `motion.popup.enter` bundles duration, easing curve, and property into one semantic decision, so teams "choose motion by intent rather than raw values" ([atlassian.design/foundations/motion](https://atlassian.design/foundations/motion)). | Shipping raw duration numbers, which means retuning requires touching every consumer. Always pair with a reduced-motion fallback; Atlassian treats this as a principle, not an afterthought. |
| **Radius** | A scale, same discipline as spacing. A small number of named steps. | Arbitrary values. Make off-scale utilities fail to compile rather than merely lint. |
| **Border width** | A scale. Usually 3-4 steps is plenty. | Same as radius. |
| **Elevation / shadow** | A scale, with **per-mode values**. See the dark mode section above. | A light-mode shadow is often invisible on dark. |
| **Z-index** | A named scale, not raw integers scattered in components. | The `z-index: 9999` arms race. |
| **Breakpoints** | A scale, derived from where content breaks rather than device names. | Naming them after devices, which dates immediately. |
| **Opacity** | A scale. | Ad hoc decimals inline. |

**Material 3's duration buckets** are a useful default for the motion scale: short
(50-200ms) for hover and press feedback, medium (250-400ms) for on-screen transitions, long
(450-600ms) for large expressive transitions, and extra-long (700-1000ms), which is rare and
ambient
([m3.material.io/styles/motion/easing-and-duration](https://m3.material.io/styles/motion/easing-and-duration/tokens-specs)).

**Enforcement note:** for radius, border width, z-index, breakpoints, and opacity, the rule
is the same as spacing. A small number of named steps, and no arbitrary values allowed to
compile. Enforce with a Tailwind arbitrary-value lint, or better, make off-scale utilities
generate no CSS at all.

## Governance: changing tokens safely at scale

**Treat token changes like an API.** A renamed or removed *semantic* token is a breaking
change and needs a deprecation window, not a silent rename.

Keep the old token as an alias to the new one for at least one release, and instrument
which teams still reference it. Prop and token usage instrumentation via `react-scanner` or
equivalent is the concrete mechanism, see `evaluation.md`.

**Primitive-layer changes are lower risk**, such as adjusting a hex value inside a ramp,
but only if every consumer touches the semantic layer exclusively. That is the entire
argument for the semantic tier existing.

**Version tokens alongside the component library, not separately.** A token package one
major version behind the component package is a very common real-world source of visual
drift.

## Contested / where experts disagree

- **2-tier vs 3-tier tokens.** Material, Salesforce, and Adobe all publish 3-tier models as
  the ideal. Working practitioners on Reddit push back hard that 3-4 tiers exposed directly
  to designers in Figma is what actually causes error-proneness, rather than it being an
  inherent property of having tiers. The fix is tooling and UI discipline (hide primitives
  from the component-authoring surface), not fewer tiers. **Resolve for your team:** adopt
  3 tiers, but only ever expose semantic and component tokens in files designers touch day
  to day.
- **True black vs dark grey for OLED.** Material recommends dark grey (`#121212`) as the
  default and explicitly permits true black only for battery-constrained OLED cases.
  Apple's own dark mode instead defaults to pure black (`#000000`), a real platform-level
  disagreement. If you are building web or cross-platform rather than native iOS, default
  to Material's grey-based reasoning; it is the more broadly defensible choice for
  text-heavy UI.
- **Figma-first vs code-first as source of truth.** No fully resolved consensus. The safest
  default for a 10k+ user product company is code-as-truth with a synced Figma mirror,
  because code is what CI can enforce and what ships.

## Common failure modes (cross-checked across sources)

1. **Inverting a light palette mechanically** to "make" dark mode. Breaks contrast and
   elevation every time.
2. **Pure black or pure white as base surfaces**, causing vibration and glare.
3. **Forgetting shadow tokens need dark-mode-specific values.** A light-mode shadow is
   often invisible on dark.
4. **Exposing every token tier to every designer**, causing decision paralysis. This is the
   "1500 tokens for one text field" story.
5. **Skipping the semantic tier entirely** and consuming primitives directly in components.
   This is what makes token counts balloon into the hundreds with no way to theme cleanly
   (Blinkit's 222-282 raw tokens versus Instacart's 64 semantic ones).
6. **Applying a Figma mode override at the wrong, too-nested layer**, so it does not
   cascade.
7. **Treating token architecture as a one-time decision** instead of something instrumented
   and monitored.
