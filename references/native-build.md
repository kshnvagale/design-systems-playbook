# Native build: tokens, components, preview, enforcement for iOS and Android

Scope: how the playbook's web build (DTCG tokens, components on headless primitives, HTML
preview, Storybook, registry, lint, verify gate) carries over to **SwiftUI and Jetpack
Compose**. What the OS asks of the design is `native-design.md`; how tokens bind to
components is `token-bindings.md`; how agents consume the result is `agent-context.md`.

Researched December 2026. Tool versions move fast here; the **Items to re-verify** list at
the end is not optional reading before you commit to a tool.

---

## The mapping: every web practice and what replaces it

Use this table as the spine. The rest of the file justifies it.

| Web practice in the playbook | iOS | Android | Notes |
|---|---|---|---|
| `tokens.json` (DTCG) compiled to CSS | Same source → generated `.xcassets` color catalog + generated Swift | Same source → generated Kotlin theme (`DsTheme`) | One source, three outputs, one command |
| Light/dark via `[data-theme]` | Asset-catalog appearances (Any / Dark × High Contrast) | Generated color-scheme instances chosen in `DsTheme` | Brand and density go through the environment, not asset catalogs |
| Scratch-built components on Radix / React Aria (behavior only) | System controls styled through style protocols (`ButtonStyle`) | Material 3 wrapped internally, or `compose-foundation` | The "headless primitive" on native is the system control plus its style hook |
| Five-file component shape | `Button.swift`, `Button.spec.md`, `ButtonPreviews.swift`, `ButtonSnapshotTests.swift`, `button.bindings.json` | `DsButton.kt`, `Button.spec.md`, `DsButtonPreviews.kt`, `DsButtonScreenshotTest.kt`, `button.bindings.json` | The spec and bindings files are platform-neutral and shared |
| Staged HTML previews and gates | **Keep them** for look, feel and completeness. Add the **Device check**: an installable catalog app from the Core gate on | Same | Motion, haptics and touch can only be judged on a device |
| Storybook, published URL | Catalog app + CI snapshot gallery | Showkase or a catalog app + CI snapshot report | No single equivalent. The agent-facing source becomes the registry |
| Storybook `play` functions | XCUITest flows over the catalog app | Compose UI tests per component | |
| `registry.json` + ESLint import rule | **Access control**: primitives `internal`/`package`, only semantic API `public` | **Module boundaries**: Material on `implementation`, Kotlin `internal` | Native is *stronger*: the compiler can make an off-system import impossible |
| Lint: no raw hex | SwiftLint rules + a SwiftSyntax checker | Custom Android Lint detectors + Konsist | Fixture-test every rule, as on web |
| axe / Storybook a11y addon | `performAccessibilityAudit()` over the catalog app | Roborazzi's accessibility check in JVM tests; `enableAccessibilityChecks()` on a device | |
| Chromatic | swift-snapshot-testing or SnapshotPreviews | Roborazzi | |
| Coverage = % of DOM nodes | Debug-build view-tree walk (Uber pattern) | Lint counts per module; semantics-tree walk | |
| Ship continuously | Ship on the app release train | Same | Users lag by weeks; old versions stay in the wild |

---

## Tokens on native

1. **One DTCG source, three generated outputs, one command, one commit.** Web CSS, Swift
   and Kotlin come out of the same build and are versioned together. Commit the generated
   output and keep the token drift gate (`build-architecture.md`): a clean rebuild produces
   zero diff on all three.
2. **Theme axes are DTCG Resolver contexts, not per-platform file forks.** One `theme`
   modifier with four contexts, `light`, `dark`, `lightHighContrast`, `darkHighContrast`,
   which is the Resolver spec's own worked example and maps one-to-one onto the four iOS
   asset-catalog appearances. Brand and density are separate modifiers. **Platform is not a
   context**; it is an output (`naming.md`).
3. **Author dimensions in px and treat 1px = 1pt = 1dp.** DTCG 2025.10 allows only `px`
   and `rem`, and says translation tools should convert to pt on iOS and dp on Android. Do
   not invent `pt` or `dp` units in the source.
4. **Type scales with the user; spacing does not.** Android emits `sp` for font size and
   line height. iOS emits `Font.custom(_, size:, relativeTo:)` with the text style each role
   scales with, stored in `$extensions` (`"com.yourco.ios": { "relativeTo": "body" }`;
   tools must preserve unknown extensions). This is the native form of the px-or-rem rule
   in `tokens.md`. Role mapping lives in `native-design.md`.
5. **iOS colors: a generated `.xcassets` catalog plus a thin public Swift API.** Asset
   catalogs resolve light, dark and Increase Contrast with no runtime code, and work in
   UIKit, SwiftUI and widgets. Xcode's generated asset symbols are `internal` and do not
   resolve inside a Swift package, so the package re-exports:
   `public extension ShapeStyle where Self == Color { static var dsTextMuted: Color { Color("text-muted", bundle: .module) } }`.
   Then `.foregroundStyle(.dsTextMuted)` works with one `.ds` autocomplete prefix.
6. **iOS non-color tokens are generated Swift.** Spacing, radius, durations, type roles as
   `Font` factories. Semantic names `public`; primitives `internal`.
7. **Axes asset catalogs cannot express** (runtime brand switch, density): a `Theme` value
   injected through `EnvironmentValues` (`@Entry var dsTheme`). An Apple frameworks
   engineer recommends the environment as "the public configuration surface" [single
   source: Apple developer forums].
8. **Android: generated Kotlin, not XML resources.** `@Immutable data class DsColors`,
   `staticCompositionLocalOf`, an `object DsTheme { val colors: DsColors @Composable get() }`
   accessor and a `DsTheme { }` composable: the exact pattern in Google's *Custom design
   systems in Compose* guide. Emit XML only for a View-based surface that still exists.
9. **Extend or replace `MaterialTheme`?** Google's guide has three rungs: extend it, replace
   one subsystem, or go fully custom. **Default for a cross-platform brand: fully custom
   `DsTheme`, with Material 3 used inside wrappers, and `MaterialTheme` populated from
   semantic tokens** so any Material component that slips through renders near-brand.
   Extending `MaterialTheme` is right only for an Android-only product that is visibly
   Material.
10. **Tooling.** Style Dictionary 5.x reads DTCG 2025.10 colors and dimensions and ships
    `ios-swift`, `compose/object` and `android/resources` formats, but **no asset-catalog
    format and no Resolver support** (as of 5.8). Write one custom `.colorset` format
    (about 100 lines) and run one build per resolver context. Terrazzo's Swift plugin
    emits `Tokens.xcassets` but is labelled experimental. Figma's native variable export
    exists but its DTCG fidelity is disputed; keep the code repo as the source.
11. **Figma variable code syntax for all three platforms**, generated from the build:
    `setVariableCodeSyntax` accepts `WEB`, `iOS` and `ANDROID`, so Dev Mode and the Figma
    MCP show `Color.dsTextMuted` and `DsTheme.colors.textMuted` instead of hex.

**Contested.** Asset catalog vs Swift code for colors: code supports runtime white-labelling
and diffs cleanly; catalogs give system-resolved appearances for free. The hybrid above
(catalog for system axes, environment for app axes) is the default; runtime white-label
products often go code-only.

---

## Components

### SwiftUI

1. **Style system controls; do not reimplement them.** A design-system button is a
   `ButtonStyle` over `SwiftUI.Button`, so focus, traits, keyboard and pointer behavior come
   from the system. This is the native equivalent of "build on Radix". Expose it as a
   static member (`.buttonStyle(.ds(.primary))`) so the idiom agents already write lands on
   the system (`agent-context.md`).
2. **Wrap only where the anatomy differs** (icon plus label plus loading state): a
   `DSButton` that uses the style internally. Record per component whether iOS is `style`
   or `wrapper` in the registry.
3. **Custom style protocols for your own components** (`protocol DSBadgeStyle`) mirror
   `ButtonStyle`: semantic inputs only in `Configuration`, propagated through the
   environment. Known gap: storing a style with an associated type in the environment needs
   `AnyView` erasure. For a closed system, a plain `enum Variant` parameter is defensible,
   simpler, and easier for agents. Pick one per system and record it.
4. **Slots via `@ViewBuilder`**, convenience initialisers for the common case (the `Label`
   pattern). `ContainerValues` (iOS 18+) for per-child metadata in containers.
5. **UIKit interop** via `UIHostingController` / `UIHostingConfiguration`. Maintain one
   implementation; SwiftUI is primary unless the app is mostly UIKit.

### Compose

6. **Follow the AndroidX component API guidelines verbatim**: one
   `modifier: Modifier = Modifier` as the first optional parameter, applied once to the
   root; required → modifier → optional → trailing `content` lambda; slots instead of string
   and icon parameters; stateless (`checked` + `onCheckedChange`); a public `XDefaults` object
   so wrappers can reuse defaults. **Text fields take a `TextFieldState` instead of `value` +
   `onValueChange`:** the value-based `BasicTextField` is
   [deprecated from Compose 1.13](https://developer.android.com/develop/ui/compose/text/migrate-state-based).
7. **No grab-bag style classes.** Different variants get their own composables or a variant
   enum; an `XColors` class only where state logic is non-trivial (it is, once pressed and
   hover colors are explicit; `token-bindings.md`). Do not force SwiftUI and Compose into
   one API shape. Share *meaning* (variants, states, slots), not signatures.
8. **Prefix public symbols** (`DsButton`). AndroidX says avoid prefixes, but without one
   both humans and agents autocomplete Material's `Button`. Lint and the classpath rule
   below then forbid the Material import.
9. **Foundation vs Material.** Build layout and simple atoms on `compose-foundation`; wrap
   Material 3 only where behavior is expensive to rebuild (text field, date and time
   pickers, bottom sheet, menus). **Never leak a Material type** (`ButtonColors`,
   `ColorScheme`) through the public API.
10. **Never remove a parameter.** Add an overload and deprecate the old one with
    `DeprecationLevel.HIDDEN`, and use `ReplaceWith` so IDE agents can migrate call sites.
11. **Do not adopt the Compose Styles API in 2026.** It targets exactly this layer, but it
    is `@Experimental` and Google is reshaping it. Watch it.
12. **Put a text field's label inside its `decorator`** (`decorationBox` in the older API).
    `BasicTextField` has no label parameter, and a label placed above it is a separate item that
    the field does not mention. Inside the decorator it merges into the field's own semantics, so
    a screen reader announces them together. In a December 2026 test the field reported the label
    only when it was inside. The accessibility check did not catch the other case, so assert on
    the label in the field's test.
13. **Material's ripple also tints on hover, focus and drag**, not only on press:
    [`RippleAlpha`](https://developer.android.com/reference/kotlin/androidx/compose/material/ripple/RippleAlpha)
    holds one opacity for each. If your bindings already draw hover and focus, the two stack. Pass
    the ripple an `InteractionSource` that carries only press events, or set
    `indication = null` and draw pressed from the token (`token-bindings.md`).

### Distribution

- **iOS:** one Swift package, source distribution, products split by layer: `DSTokens`,
  `DSComponents`, `DSRecipes`, optional `DSTesting`. `package` access for cross-module
  internals.
- **Android:** Gradle modules `:ds-tokens`, `:ds-components`, `:ds-recipes`, `:ds-lint`,
  `:ds-catalog`, published to an internal Maven repository. Ship lint with the library
  (`lintPublish`) so consumers get the rules automatically.
- **Versioning:** SemVer per platform library; **tokens move in lockstep** across web, iOS
  and Android because they come from one commit; components may version independently.

### Cross-platform frameworks: when the web path carries over

| Option | Dec 2026 state | When it fits a design system |
|---|---|---|
| **Fully native** (SwiftUI + Compose) | Default in this file | Best platform fidelity. Two implementations per component; share tokens, specs, bindings, registry, Figma library and test intent |
| **React Native** | New Architecture only since 0.82; Storybook for React Native v10; Expo UI exposes real SwiftUI and Compose components | Web/React-first team. The playbook's React path carries over nearly 1:1, including Storybook and the registry, with `.native.tsx` / `.web.tsx` splits (Razorpay Blade) |
| **Compose Multiplatform** | iOS stable since 1.8 | Android-led team that accepts non-system-rendered iOS UI. Assume no native Liquid Glass |
| **Flutter** | Material and Cupertino decoupled into packages (Aug 2026) | Build the system on `widgets`, not `material_ui` |
| **Kotlin Multiplatform, logic only** | Mature | Rarely worth it for tokens alone; codegen already shares them |

---

## Preview, catalog and the Device check

1. **Keep the staged previews and gates for look, feel and completeness** (`style-board.md`,
   `preview.md`): Direction, Foundations, Core, System, Templates. They are
   platform-neutral and approvers can open them anywhere. Mark every component whose
   platform rendering will differ (native or platform-variant class).
2. **Start the catalog app at the Core gate, not after the full system.** Build the Core
   gate's components as the first native batch and ship an installable **catalog app** per
   platform (TestFlight; Play internal track or Firebase App Distribution) covering every
   built component, variant and state, with toggles for theme (light, dark, high contrast),
   text size up to AX5 / 200%, RTL and reduced motion. Then hold the **Device check**:
   does it feel native, does it match the approved preview, does it hold at the largest
   text size, are motion and haptics right. Repeat it after every native batch, not once.
   The app grows with each batch, so people touch real components from the Core gate on
   instead of waiting until after templates.
   If iPhone Duo is in scope, run the check in the iPhone Duo simulator too, folded and
   open (`native-design.md`).
3. **Previews are mandatory and are the unit everything hangs off.** iOS `#Preview` per
   variant × state, plus dark and the largest accessibility size. Android `@Preview` with
   `@PreviewWrapper` (Compose 1.11+) so every preview renders in `DsTheme`, and
   `PreviewParameterProvider` for variant matrices. **One preview feeds four consumers**:
   snapshot tests, the snapshot gallery, the catalog app, and the coding agent's visual
   self-check. Previews compile standalone with sample data, and follow a naming convention
   agents can address (`Button_primary_dark`).
4. **Publish a static snapshot gallery from CI** as the "Storybook URL" for non-engineers:
   every component × state × theme × text size, per release.
5. **Android catalog:** Showkase (Airbnb) collects previews into an in-app browser. **iOS
   catalog:** no Apple equivalent; build a small app target generated from the registry so
   it cannot drift.
6. **React Native:** Storybook for React Native v10 runs on device; the web definition of
   done carries over.

---

## Testing and enforcement

### Make the allowlist a compiler fact first

The strongest web rule (registry-only imports) has a native form that cannot be bypassed.

- **iOS:** primitives and raw scales are `internal` (or `package`) in `DSTokens`. Only
  semantic tokens and design-system components are `public`. A feature module cannot
  reference `blue9`. Keep primitive colors out of any feature-visible asset catalog,
  because Xcode generates symbols agents will find.
- **Android:** `:ds-components` depends on `material3` with **`implementation`, not
  `api`**. Feature modules depend on `:ds-components` and `compose-foundation` / `ui` only,
  so `import androidx.compose.material3.Button` is an unresolved reference. Guard it with a
  Gradle dependency rule or a Konsist test that fails if a feature module declares
  `material3`.
- **Escape hatches are opt-ins, not silence.** Kotlin `@RequiresOptIn` on the system's own
  raw APIs (`@OptIn(DsRawColorApi::class)`), banned outside an allowlisted path. Swift:
  the module-qualified name (`SwiftUI.Toggle`) is the greppable hatch.

### Lint second

- **Android Lint detectors** in `:ds-lint`, each with a fixture that fires and one that
  does not: `HardcodedDesignColor` (`Color(0xFF…)`), `HardcodedDimension` (numeric `.dp`
  and `.sp` outside tokens; allow `0.dp`), `ForbiddenMaterialImport`, `NonDsComponent`,
  `RawModifierStyling` (`Modifier.background(Color…)`, `.clip(RoundedCornerShape(n.dp))`),
  `NonDsTypography`, `NonDsMotion` (literal `tween(` / `spring(`). Ship `LintFix` where the
  mapping is 1:1, and write each `explanation` as the fix. Gojek shipped the View-era
  version as IDE quick fixes, PR comments and a per-module adoption dashboard.
- **Konsist** architecture tests: features never depend on design-system internals.
- **Slack `compose-lints`** (or `compose-rules` for detekt/ktlint) enforce the AndroidX API
  guidelines for free.
- **iOS:** SwiftLint `custom_rules` as the floor (`Color(red:`, `UIColor(red:`,
  `Color(hex:`, `#colorLiteral`, `.padding(<number>)`, `.font(.system(size:`,
  `cornerRadius: <number>`). Regex cannot see types, so structural rules (a control with no
  design-system style, more than one primary button) go in a SwiftSyntax checker run as a
  build-tool plugin. [SwiftLint specifics not re-verified for 2026.]

### Snapshot and accessibility tests

- **iOS: swift-snapshot-testing** (Point-Free, 1.19.x with Swift Testing). Snapshot every
  component × variant × {light, dark} × {default, AX5} × {LTR, RTL} on one pinned
  simulator. Alternative: **SnapshotPreviews** turns every `#Preview` into a snapshot with
  no test code, with Sentry Snapshots (beta since June 2026) as the PR visual-review gate.
- **Android: Roborazzi** (JVM, no emulator, supports interactions; Telefónica's Mística runs
  it across brands × themes). Compose Preview Screenshot Testing is the long-term bet but
  is still alpha (0.0.1-alpha16, Sept 2026); Paparazzi 2.0 is alpha (2.0.0-alpha05.1).
  Revisit both.
- **A ripple does not show in a Roborazzi snapshot of a pressed button.** In a December 2026
  test, a held press with the ripple alone produced the same image as rest. Review the ripple on a
  device; snapshot the pressed state when you draw it from a token.
- **Keep Android references in a tracked folder.** Roborazzi's default is under `build/`, which
  git ignores, so they are never committed and nothing is compared. The starter writes them to
  `src/test/snapshots`.
- **Record on CI, never locally.** Use a small diff tolerance. Smoke subset per PR, full
  matrix nightly if slow.
- **Accessibility:** on Android, `composeTestRule.enableAccessibilityChecks()` (Compose 1.8+)
  works in tests on a device or emulator. **Under Robolectric it finds nothing:** an unlabeled
  5dp button passes. In JVM tests use
  [Roborazzi's accessibility check](https://github.com/takahirom/roborazzi) instead, which runs
  Google's Accessibility Test Framework on what was rendered, with warnings promoted to failures.
  Check the whole screen (`onRoot()`), because checking a single node misses contrast. The starter
  does this, and its tests prove that a bad button fails. iOS
  `performAccessibilityAudit()` in XCUITest over every catalog-app screen; pair it with
  snapshots at AX sizes, since audits are reported weaker on SwiftUI.

### The native verify command

One ordered command per platform, the same in CI and for agents (`build-architecture.md`
holds the web version):

```
build
 → token drift (CSS, Swift, Kotlin, Figma payload)          # zero diff on rebuild
 → binding gates (token-bindings.md)                         # names, coverage, contrast
 → boundary (access control compiles / Konsist / no material3 in features)
 → lint (raw values, forbidden imports, structural rules)
 → spec-existence (every public component has spec + bindings)
 → registry parity (public API ⇄ registry, both directions)
 → previews compile and render
 → snapshot diff
 → accessibility checks
 → unit and UI tests
```

**Fixture-test every gate.** A gate that has never failed proves nothing.

The starter carries a runnable version for the example system: `starter/example/native/verify-mac.sh`
runs the drift check, the iOS snapshot tests and SwiftLint rules (each rule against a fixture
line it must catch), then the Android Roborazzi tests with accessibility checks and the Konsist
rules. It is the order above with the registry-parity and preview steps still to add.
`node <starter>/scripts/add-native.mjs <repo>` copies the native starter into your repo once the
Foundations gate has passed (`projects.md`, "Native"). In a cloud environment
`native/android/setup-sdk.sh` installs the Android SDK, so the Android half runs there; the iOS
half needs a Mac, so `add-native.mjs` installs a workflow that runs it on GitHub's when an iOS file
changes (cost and setup in `projects.md`, "Native").

**Run the lint step per file while agents work.** A `PostToolUse` hook can run SwiftLint
on a changed `.swift` file and the design-system lint on a changed `.kt` module, so the
agent fixes a raw `Color(red:` in the same turn. Keep preview rendering and snapshots for
the Stop hook or CI; they are too slow per edit (`agent-hooks.md`).

---

## Figma for a multi-platform system

For teams that chose Figma. In Elyx, native components are drawn too: `designer-library.md`.

- **One core library plus thin platform libraries.** Core: foundations (variables with
  modes for theme and brand) and components that are the same everywhere. Platform
  libraries: components whose anatomy is genuinely platform-specific (navigation bar, tab
  bar, sheet, switch, date picker, menus). Never use a "platform" variable mode to fake
  platform differences.
- **Code Connect is templates-only since 2.0 (Aug 2026).** The SwiftUI and Compose parsers
  are no longer maintained; `figma connect migrate` converts existing files. Pilot one
  component before committing, because template docs show web examples only.
- **Plan check:** Professional allows one active library and one active framework (Figma
  staff, Oct 2026), and cannot create Code Connect mappings through the MCP; web + iOS +
  Android on one component needs Organization or Enterprise. Ask in discovery.
- **The spec file stays platform-neutral**, with a "Platform notes" block per platform:
  system control wrapped, gesture, haptic, accessibility mapping, inset rule.

---

## Governance for multi-platform

`governance.md` holds. What native adds:

- **One central team with platform engineers in it**, not separate platform teams: at
  minimum a designer, a web, an iOS and an Android engineer, and an owner of the token
  pipeline (a judgment, not a sourced number).
- **A parity matrix is a first-class artifact**, generated from the registry's `platforms`
  field so it cannot drift: rows are components, columns web / iOS / Android, cells
  `planned | in progress | beta | stable | deprecated | n/a`, plus the version that shipped
  it. Publish it in the docs and in `PROGRESS.md`.
- **Parity means behavior and tokens, not pixels**: same semantic tokens, same variants and
  states, same accessibility intent, platform control allowed. Divergences are documented
  in the spec's platform notes.
- **Release on the app train.** Design-system libraries release before each app branch cut.
  A change reaches users only after the app ships *and* users update, so several versions
  are always live: no "hotfix the token" on native, deprecations live at least one app
  release longer than on web, and breaking changes are batched.
- **Measure coverage two ways.** Runtime (primary): a debug-build tool that walks the
  current screen's view tree and counts design-system vs other components, with an overlay
  tinting them. Uber's "Base Counter" does this on its Android and iOS rider apps (Base
  components green, one-off custom components red), and Uber reports 3x faster development,
  4x fewer visual parity issues and 50% less code than custom components [single source:
  Uber blog, Sept 2024, "internal research" with no published method]. On Compose, walk
  the semantics tree using a design-system test tag [inference; no published tool].
  Static (secondary): lint counts per module (Gojek). **The v1 gate mirrors web**:
  instrumentation wired and returning a number on the catalog app.

### Server-driven UI

Only for highly dynamic surfaces (home, feeds, promotions, flows that change by market);
ThoughtWorks moved SDUI back to Trial in April 2026, warning against "god-protocol" schemas.
**The registry is the SDUI vocabulary**: server schemas reference components by registry
name and variant, never by raw style, so the same no-invented-components and no-raw-values
lint runs on the schema. Version components in the schema, require a client fallback for
unknown types (old app versions stay live), and generate client types from the schema.

---

## Contested

- **Prefix or not** (`DsButton` vs `Button`). AndroidX guidelines say don't; practice and
  agent safety say do.
- **Build on Material 3 or Foundation.** Material brings behavior and accessibility, and
  Material's visual opinions and update cadence. Wrap it where behavior is expensive.
- **SwiftUI style protocols vs variant enums.** The native props-vs-slots debate.
- **Roborazzi vs Paparazzi vs Compose Preview Screenshot Testing.** No consensus.
- **Catalog app vs snapshot gallery.** Catalog apps rot when unowned; galleries cannot show
  motion. At 10k+ users, both.
- **Lockstep vs independent platform versions.** Tokens lockstep, components independent is
  the common compromise.
- **Native vs cross-platform framework.** The 2026 change is that React Native (Expo UI)
  and Flutter both moved toward rendering real system components, narrowing the fidelity
  gap.

---

## Items to re-verify

- Whether Compose's own accessibility checks start working under Robolectric, and whether Roborazzi
  starts capturing the ripple.
- Style Dictionary Resolver support or an asset-catalog format after 5.8.
- Compose Preview Screenshot Testing leaving alpha; Paparazzi 2.0 stable (both alpha as of
  Dec 2026).
- Code Connect template quality for SwiftUI and Compose snippets.
- Whether Xcode itself reads `AGENTS.md` by name (the agents it hosts read their own files).
- Figma native variable export conformance to DTCG 2025.10.
- SwiftLint and detekt configuration details used above.
