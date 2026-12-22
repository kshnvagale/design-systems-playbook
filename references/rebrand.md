# Rebrand: change the look without rebuilding the components

A system built with this playbook should survive a rebrand: new colours, a new typeface, a
new type scale, new corners, new depth and new motion, with no component code edited. This
file says what that promise covers, what it does not, the four rules that keep it true, the
test that proves it before launch, and how to ship a rebrand once the system is live.

The other files already carry most of it: semantic tokens between primitives and
components (`tokens.md`), brand as a mode and never a name segment (`naming.md`), one token
source generating web, iOS and Android (`native-build.md`), bindings that allow only
semantic tokens (`token-bindings.md`), and `foundations.params.json` as the small set of
inputs the tokens are generated from (`foundations-playground.md`).

---

## Two depths of rebrand

| Depth | What changes | Carried by tokens? | Real example |
|---|---|---|---|
| **Re-skin** | Colour, typeface, type scale, radius, spacing, border and shadow style, motion, the icon set | Yes, if every visual property of every component is bound to a semantic token | Atlassian 2024-2025, Salesforce SLDS 2 Cosmos |
| **New visual language** | Component geometry and behaviour: flat to 3D, cards to sheets, a new signature interaction | No. The components' insides change | CRED's Copper (neumorphic) to NeoPOP (3D edges) |

**Promise the first, and say plainly that the second is a major version of the components.**
Most corporate rebrands are re-skins. Brad Frost lists "multiple generations of a design
language" as one of seven kinds of theme, and notes that brands share "the same bones"
(markup, API, behaviour) while only the look changes
([The many faces of themeable design systems](https://bradfrost.com/blog/post/the-many-faces-of-themeable-design-systems/), 2022).

## What real rebrands cost, and why

| System | Rebrand | What tokens carried | What still cost a migration |
|---|---|---|---|
| Atlassian, Oct 2024 to Mar 2025 | New colours, type scale, bolder headings, new icons | Colour through existing tokens: "no additional work needed" for apps on tokens ([announcement](https://community.developer.atlassian.com/t/a-visual-refresh-of-our-ui-foundations-is-coming/84949)) | Typography needed new tokens; icons needed a migration and redrawn custom icons |
| Atlassian typography, 2025 | System fonts to Atlassian Sans | First "built tokens to mimic our old typography system so there were no visual changes", then the font change was "a relatively simple switch" ([Implementing typography at scale](https://www.atlassian.com/blog/how-we-build/implementing-typography-at-scale-the-journey-behind-the-screens)) | Line heights and weights retuned in iteration |
| Salesforce SLDS 2, Feb 2025 | New default theme, Cosmos | CSS "decoupled from Salesforce's default visual style" through global styling hooks; "an upgrade, not a full rebuild" ([What is SLDS 2](https://www.salesforce.com/blog/what-is-slds-2/)) | Customisations that bypassed the hooks; the SLDS Validator finds them |
| Shopify Polaris 12.0.0, Oct 2023 | The Summer Editions 2023 design language | Shipped behind a flag first, then made default | A major release with about 30 breaking entries: token migrations, a new radius semantic layer, prop renames such as `color` to `tone` ([release notes](https://newreleases.io/project/github/Shopify/polaris-react-archive/release/@shopify%2Fpolaris@12.0.0)) |
| Razorpay Blade 11.0.0, Jan 2024 | "Brand Refresh" | Every component reads one theme object; today `createTheme({ brandColor })` rebrands all components from one colour ([white labelling](https://unpkg.com/@razorpay/blade-mcp@1.0.0/knowledgebase/general/WhiteLabelling.md)) | Two brand themes merged into one, colour tokens restructured, new type scale and fonts, and **18 components with breaking prop changes**, shipped as a side-by-side install with a codemod ([upgrade guide](https://github.com/razorpay/blade/blob/master/packages/blade/docs/migration-docs/upgrade-v11.md)) |
| CRED, 2018 to 2023 | Five design generations: Topaz, Fabrik, Copper, NeoPOP, Charcoal ([cred.club/design](https://cred.club/design)) | Little: each generation's look lives in component geometry | Copper shipped a new library (Synth); NeoPOP shipped another ([neopop-web](https://github.com/CRED-CLUB/neopop-web), [synth-android](https://github.com/CRED-CLUB/synth-android)) |

**The pattern.** Values swapped cheaply everywhere. The cost came from three places:
names and props that had encoded the old look (Blade's `contrast="high"`,
`variant="blue"`, `surfaceLevel={2}`), assets that were never tokens (Atlassian's icons),
and geometry that lived inside components (CRED). The four rules below close the first
three. The fourth is a choice, not a defect.

Release dates above are from the npm registry: `@razorpay/blade` 11.0.0 on 24 January
2024, `@shopify/polaris` 12.0.0 on 9 October 2023.

---

## Four rules that keep a re-skin a token change

### 1. Bind every visual property, even when its value is "none" today

A Button that binds no `border-width` cannot gain an outline from tokens later, and one
that binds no `elevation` cannot gain a shadow. Each part's bindings cover the full visual
set in `token-bindings.md`: background, color, border-color, border-width, radius,
elevation, padding and typography, with a `none` or `0` semantic value where the current
brand has nothing. Material does this: its filled button binds a container elevation token
whose default value is `level0`, no shadow, so a theme can raise it without touching the
component ([material-web tokens](https://github.com/material-components/material-web/blob/main/tokens/versions/latest/sass/_md-comp-filled-button.scss)).

### 2. Props name intent, never a look

`emphasis="subtle"`, `tone="critical"`, `variant="primary"` survive a rebrand.
`variant="blue"`, `contrast="high"`, `fontWeight="bold"`, `surfaceLevel={2}` and
`rounded` do not: the new brand's primary is not blue, and its subtle emphasis may not be
low contrast. These are the props Blade had to rename across 18 components in its brand
refresh. Rule and lint check in `naming.md`.

### 3. Name type by role, never by font

`type.title.lg`, not `CirkaHeadingBold36` (the style name in CRED's open-source NeoPOP
web library, which every new typeface would make wrong). `naming.md` already requires
`type.{role}.{size}` composites with `font.family.*` hidden as a primitive. A new typeface
changes the family primitive and, where its metrics differ, the size and line height
inside each composite. No consumer changes.

### 4. Derive, do not hand-pick, from a few brand inputs

The rebrand surface is `foundations.params.json`: brand colour seeds, neutral
temperature and tint, typeface, base size and ratio, radius, depth style, motion speed
and easing (`foundations-playground.md`). Everything else is generated from it, including:

- the full brand ramp, in a perceptual space (`color.md`);
- the text colour on a brand fill, picked by a contrast check rather than by hand. Blade's
  `createTheme` does this with a WCAG check, so a pale new brand colour cannot ship
  unreadable buttons. The starter's generator goes one step further: it moves the fill's
  lightness until the pair passes 4.5:1, and its tests try seven seeds from yellow to navy;
- effects built from a colour, such as edges, glows or tints. NeoPOP derives its 3D edge
  colours from the face colour (`PopHelper.verticalEdgeColor(for:)` on iOS), so one input
  drives the whole effect.

Add the icon set, illustration style and logo lockups to the brand inputs list in the
registry even though they are assets, not tokens. They are what Atlassian had to migrate.

---

## The second-brand test: prove it before launch

Before the System gate, generate a **throwaway second brand** from a deliberately different
`foundations.params.json`: another hue family, another typeface (a serif if the real one
is sans), square corners if the real ones are round, shadows if the real system uses
borders. Render the whole catalog in it, light and dark, on every platform in scope.

- **Anything that does not change is hardcoded.** That is the bug list.
- **Anything that breaks** (a label wraps, a pairing fails contrast, an outline cannot
  appear) shows an unbound property or a look-word prop.
- Keep the throwaway brand in CI as a snapshot theme. It costs one more theme in the
  snapshot matrix and keeps the promise true after launch.

**Runnable in `starter/`.** The example ships two brands as a `brand` modifier in a DTCG
2025.10 Resolver file, each generated from its own params file by
`scripts/generate-foundations.mjs` (one `foundations.params.json` per brand, kept as
`tokens/brands/<name>.params.json`). The second is marked test-only, so every token and binding
gate (contrast included) runs in both brands and both themes while the build never ships it.
`scripts/check-brands.mjs` then fails any visual binding that resolves the same in both brands,
which is "anything that does not change is hardcoded" as a gate. A value that must not move
with the brand, such as the focus ring width, opts out by name with a stated reason. Copy it
(`starter/README.md`).

This is the cheapest proof the system survives a rebrand, and the same check `evaluation.md`
runs at L0.

---

## Shipping a rebrand on a live system

1. **Tokenize to the old look first, if anything is still hardcoded.** Atlassian built
   tokens that reproduced the old typography with no visible change, then switched. Two
   releases, each easy to review.
2. **Add the new brand as a brand mode**, generated from a new params file, over the same
   token names (`tokens.md`). Do not rename tokens in the same release.
3. **Run the second-brand checks on the real new brand:** the contrast audit on every
   pairing, snapshots, text reflow, and the native catalog apps on a device.
4. **Ship behind a flag**, product by product. Atlassian ran early access from October 2024
   to general availability in March 2025; Polaris shipped Summer Editions behind
   `polarisSummerEditions2023` before making it default.
5. **Version it honestly.** A new brand changes contrast and text metrics for adopters, so
   it is a major release under the visual versioning policy (`maintenance.md`), even with no
   API change. Ship the changelog with before-and-after renders.
6. **Switch the default, then retire the old brand mode** after the deprecation window.
7. **On native**, the same build regenerates asset catalogs, Swift and Kotlin
   (`native-build.md`). The app icon, launch screen and store assets are separate and go
   through app review on the release train.

If the rebrand is a new visual language rather than a re-skin, treat it as a new major
version of the affected components: keep their names, anatomy, props and states where the
behaviour is the same (`components.md`), rebuild their insides, and ship them side by side
with a codemod, as Blade did.

---

## Items to re-verify

- Blade's current theme API (`createTheme`, the `ThemeTokens` axes) before citing it.
- CRED's internal app may differ from its open-source libraries; the NeoPOP observations
  are from the public `neopop-web`, `neopop-ios` and `neopop-android` code.
