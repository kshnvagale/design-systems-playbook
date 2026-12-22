# Foundations playground: tune the tokens by hand, live

The Foundations gate's main surface. Instead of judging a fixed set of ramps and scales and
describing what is off ("a bit warmer", "less round", "tighter"), the user moves a small
number of controls and watches every foundation, and later every component, update at once.
The settings they land on become the tokens.

```
Direction gate -> FOUNDATIONS GATE (playground) -> Core gate -> System gate -> Templates gate
```

**Why it matters.** Foundations are where taste is hardest to put into words and most
expensive to get wrong: every component inherits them. "Warmer" can mean a hue shift, more
chroma in the neutrals, or a yellower surface, and an agent guessing which costs a round
trip each time. A control removes the guess. It is the same principle as options for taste
questions (`discovery.md`): people react far better than they describe.

---

## The rule that makes it safe: one generator, two callers

The playground must not be a toy that produces values the build cannot reproduce. **The
controls set generator parameters, not token values.** The same generator that the build
script runs (`color.md` for ramps, `tokens.md` for scales) turns the parameters into tokens.

```
foundations.params.json  ->  generator  ->  tokens.json  ->  build  ->  CSS / Swift / Kotlin
        ^                       ^
   playground sets it     playground runs the same code in the browser
```

- Write the generator once, in JavaScript or TypeScript, so the build script and the
  playground page both call it. A second implementation in the page will drift.
- **The starter has it:** `starter/scripts/lib/foundations.mjs` holds the whole generator and
  imports nothing from Node, so a browser can run it. Bundle it for the page with
  `npx esbuild scripts/lib/foundations.mjs --bundle --format=esm` and call `generateBrand` with
  the parameters and the names that `ownedAliases` finds in the token files.
- The parameters file is small and human-readable, lives in the repo next to
  `tokens.json`, and is the thing the user approves. `tokens.json` is regenerated from it.
- Anything the generator cannot produce, the playground cannot offer. That is the point.

## The controls

Few controls, each bounded to the range the playbook already allows, each snapping to a
valid step. Start every control at the values from the Direction gate's decisions note
(`style-board.md`), so the user begins from what they approved, not from zero.

| Group | Control | Range and step | What it drives |
|---|---|---|---|
| Colour | Neutral temperature | cool to warm, a hue shift for the neutral ramp | Every surface, border and text grey |
| Colour | Neutral tint | true grey to tinted, a small chroma range | How much brand hue the neutrals carry (true grey if multi-brand) |
| Colour | Interactive step | only the brand ramp steps that pass 4.5:1 | Links, primary actions, focus |
| Colour | Surface contrast | the lightness gap between background levels | Separation without borders |
| Type | Typeface | the approved candidates only (licensed, `discovery.md` question 18) | Every type role |
| Type | Base size | 14 to 17px for product UI, whole pixels; mobile inputs never below 16px (`tokens.md`) | Body and every role derived from it. On native it picks the text-style mapping, never a fixed size (`native-design.md`) |
| Type | Scale ratio | 1.125 to 1.2 (`visual-language.md`) | Heading sizes |
| Type | Heading weight | the weights the face ships | Emphasis |
| Space | Base unit | 4 or 8 | The spacing scale |
| Space | Density | compact, default, roomy, or one value if density is one mode | Control height and padding |
| Shape | Action radius | square to pill, on the radius scale | Buttons, chips, inputs |
| Shape | Container radius | square to round, on the radius scale | Cards, dialogs, sheets |
| Depth | Separation | border only to shadow only | Elevation axis and border weight |
| Motion | Speed | a multiplier on the duration scale, within 50-600ms | Every duration token |
| Motion | Easing | standard to expressive | Every easing token |

**Which parameter each control sets in the starter** (`tokens/brands/<name>.params.json`):

| Control | Parameter |
|---|---|
| Neutral temperature, tint | `neutral.hue`, `neutral.chroma` |
| Surface contrast | `neutral.contrast` |
| Typeface | `type.family`, and `type.display` for headings in another face |
| Base size, scale ratio, heading weight | `type.base`, `type.ratio`, `type.headingWeight` |
| Density | `density.controlHeight`, `density.controlInset` |
| Action and container radius | `radius`: one number, or `{ "control": …, "container": … }`; a pill is `9999` |
| Separation | `depth.border`, `depth.shadow`, and `depth.darkShadow` for the dark theme |
| Speed, easing | `motion.speed`, `motion.easing` |

Extra hues, such as status colours, are seeds in `hues`. The generator writes a primitive only
when a semantic token points at it, so a new control also needs that token. Two controls have no
parameter: **interactive step**, because the generator solves the step from the brand seed until
text on it passes 4.5:1, and **base unit**, because the spacing scale is hand-written in
`tokens/primitives.json`. Leave both out, or add the parameter to the generator first.

Twelve to fifteen controls is the ceiling. A control that does not change a visible
decision does not belong; a raw colour picker never does.

## What updates as a control moves

- **Every foundation**: ramps, semantic swatches in both themes, type roles set in real
  content, spacing and radius scales, elevation, motion samples running.
- **One sample surface**: a small realistic screen fragment built only from foundations, so
  a change is judged in use, not as a chart.
- **Every built component, from the Core gate on.** The playground stays in the preview
  after Foundations passes. Nudging radius or density at the Core or System gate shows the
  effect on real buttons, cards and lists, then goes back through the same approval.
- **Light and dark side by side**, because a warmer neutral that works in light can turn
  muddy in dark.

## Guardrails, visible in place

- **Contrast is live.** Every text and interactive pairing shows its ratio as the controls
  move. A setting that fails WCAG 2.x AA turns its pairing red and cannot be locked.
- **Reduced motion is shown next to every motion sample**, so the speed and easing choice
  is made with its reduced variant in view.
- **Steps, not free values.** Sizes snap to whole pixels and to the scale; radii snap to
  the radius scale. Off-scale values cannot be produced.
- **Locked inputs stay locked.** A brand colour fixed in discovery shows as fixed; only
  the steps derived from it move.

## Compare, then lock

- **Save up to three presets** and view them side by side on the sample surface. Comparing
  two settings beats remembering the last one.
- **Keep a throwaway "second brand" preset** that sits far from the real one: another hue
  family, another typeface, square corners if the real ones are round, shadows if the real
  system uses borders. Switching to it on the built components is the quickest way to spot
  anything hardcoded (`rebrand.md`). It is never locked as the real brand.
- **Show the current parameters** as a small JSON block with a Copy button, always visible.
- **Lock.** When the user is happy, "Lock these settings" sends the parameters to the
  agent: as a comment on the artifact where the page can post one, otherwise by pasting the
  copied block into the conversation. The agent writes `foundations.params.json`,
  regenerates `tokens.json` with the build script, re-runs the contrast audit, and
  republishes the preview with the "what changed" view (`preview.md`).
- **The gate passes on the regenerated tokens**, not on the playground's in-page values.
  That is the check that the two callers agree.

Keep the user's in-progress settings in the page between visits where the runtime allows,
so closing the tab does not lose them, and restore them after a republish.

## Failure modes

- Controls that set token values directly. The build cannot reproduce them and the
  playground becomes a second source of truth.
- A free colour picker. It invites off-palette colour and contrast failures; offer the
  bounded controls above instead.
- Too many controls. Past about fifteen the playground becomes a settings screen and people
  stop judging the whole.
- Removing the playground after Foundations passes. It is most useful at the Core and
  System gates, when the effect on real components is visible.
- Locking from the page's values without regenerating. The tokens the user approved must
  be the ones the build produced.
