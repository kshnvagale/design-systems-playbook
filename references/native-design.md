# Native design: iOS and Android, the platform layer

Scope is **native apps**: iOS (SwiftUI, UIKit) and Android (Jetpack Compose). Mobile
*browsers* are `mobile-web.md`. How tokens compile to Swift and Kotlin, how components are
built, previewed, tested and enforced is `native-build.md`. This file is what the design
system has to decide differently because the product runs inside an operating system with
its own design language, its own accessibility stack, and rules it now enforces.

Researched December 2026. **The OS rules in this file change every year.** Re-verify the
enforcement table after each WWDC (June) and Google I/O (May), and after each Play
target-SDK deadline (August).

---

## What the operating systems now enforce

Pre-2025 native guidance is wrong in places, because both vendors moved from recommending
to enforcing. A design system cannot opt out of any row here, so it has to be designed
around them.

| Rule | Platform | Status, Dec 2026 |
|---|---|---|
| Liquid Glass is the system material for bars, tab bars, toolbars and controls. The opt-out key (`UIDesignRequiresCompatibility`) is **ignored when building with the iOS 27 SDK** | iOS | In force for apps linked against the iOS 27 SDK (Apple DTS, developer forums; apps built with the iOS 26 SDK keep the opt-out on iOS 27 devices) |
| Scene-based lifecycle required; apps without it fail to launch on the iOS 27 SDK | iOS | In force |
| `UIRequiresFullScreen` deprecated; **iPhone apps are resizable** (iPhone Mirroring on Mac, iPhone apps on iPad); support all orientations | iOS | In force (TN3192, rev. Oct 2026) |
| Launch screen required for App Store submission | iOS | Apps built with the iOS 27 SDK (iOS 27 release notes; TN3208) |
| **Edge-to-edge cannot be opted out** when targeting API 36; Play has required API 36 for new apps and updates since 31 Aug 2026 | Android | In force |
| Orientation, resizability and aspect-ratio locks **ignored on screens ≥600dp**; the opt-out is removed at API 37 (Play requires it by Aug 2027). Games exempt | Android | API 36 now, API 37 next |
| **Play adaptive quality Tier 3 mandatory from April 2027**: no letterboxing, state kept across fold, rotate and resize, multi-window. Non-compliant apps cannot publish updates | Android | Announced 18 Nov 2026 |
| Auto-themed icons apps cannot opt out of; a forced dark theme for apps that ship none | Android | Android 16 QPR2 |
| Predictive back animations on by default; `onBackPressed` no longer called | Android | API 36 |
| Compose Material 3 1.5.0 stable with nearly all Material 3 Expressive components; **Compose Material 2 deprecated**; M3 Expressive deprecates the navigation drawer | Android | 18 Nov 2026 |
| EN 301 549 v4.1.1 published 2 Sept 2026, adopts WCAG 2.2 AA; expected to become the EU Accessibility Act benchmark on 22 Jan 2027 | EU | Pending citation |

Sources: Apple *Adopting Liquid Glass*; iOS & iPadOS 27 release notes; WWDC26 sessions 251
and 278; TN3192 (rev. 9 Oct 2026); Apple DTS on `UIDesignRequiresCompatibility` (developer
forums thread 832543); Android 16 and 17 behavior-change pages; Play target-SDK and
adaptive-quality posts (18 Nov 2026); Compose November 2026 release notes; Deque on EN 301 549 v4.1.1.

---

## The rule that decides everything else: native chrome, brand in content

**Split every screen into two layers and put the brand in only one of them.**

- **Platform layer:** navigation bars, tab bars, toolbars, sheets, menus, alerts, pickers,
  switches, sliders, back behavior, share, text-size behavior. **Use the native component
  on each OS. Do not redraw it.** Theme it only through the system's own tint and accent
  hooks.
- **Content layer:** cards, entity rows, hero media, illustration, data display, empty
  states, onboarding, signature interactions. **This is where the brand lives**, and where
  cross-platform consistency is worth paying for.

Apple states this directly (WWDC26 251, *Communicate your brand identity on iOS*):
express brand mainly in content, keep the UI layer a familiar foundation, and note that
"utilitarian custom elements usually don't reinforce a brand". Two late-2026 industry
pieces land in the same place (Poli, *Native is a floor, not a ceiling*, UX Collective;
Dribbble Stories, *Cross-platform design*).

**The consistency target is the same product, not the same pixels.**

| Shared across iOS and Android | Allowed to differ |
|---|---|
| Information architecture, terminology, voice | Navigation chrome and back behavior |
| Color *semantics*, type *roles*, spacing scale | Controls (switch, slider, stepper, picker) |
| Content components and their anatomy | Sheets, alerts, menus, date pickers |
| Icon *meanings*, illustration, signature interactions | Share, back and overflow glyphs |
| Token names and component APIs (by meaning) | Haptic vocabulary, motion curves, pressed feedback |

**Decide native vs custom per component, not per app.** Every component in the inventory
gets one of three classes, recorded in the registry:

| Class | Meaning | Examples |
|---|---|---|
| `native` | Wrap the OS control; platform look | Tab bar, navigation bar, sheet, alert, menu, date picker, switch, slider, search field |
| `platform-variant` | One API and one meaning, a different look per OS | Button, list row, checkbox vs checkmark row, chip, progress indicator, snackbar vs iOS toast |
| `shared-custom` | Same design on both, built twice | Content cards, entity rows and tiles, avatars, badges, banners, amount and price display, empty-state art, skeletons |

### iOS specifics

- **Brand color moves out of the bars.** Before iOS 26, solid brand-colored nav bars were
  common. On iOS 26+ the bars are Liquid Glass and pick up color from the content beneath.
  Do not paint custom backgrounds on `NavigationStack`, `TabView`, toolbars,
  `UINavigationBar`, `UITabBar` or split views; Apple says to remove them. Put brand color
  in the scrolling content and use one accent (`.tint`) for controls.
- **Custom glass is opt-in and rare.** Use `.glassEffect(_:in:)` / `UIGlassEffect` and the
  `.glass` / `.glassProminent` button styles, group effects in a `GlassEffectContainer`,
  and limit it to the most important functional elements. Never put glass on content
  (cards, list rows).
- **Be concentric.** Shapes nested near the screen edge or inside sheets derive their
  radius from their container (`ConcentricRectangle`, `UICornerConfiguration`). A fixed
  radius token still serves content cards.

### Android specifics

- **Material 3 is the component foundation even for a branded app**, used *inside* design
  system wrappers where it buys real behavior. Material 2 is deprecated. How to wrap it
  without leaking Material types is `native-build.md`.
- **Take the mechanism of Material 3 Expressive, not necessarily its aesthetic.** Shape
  tokens and `MotionScheme` are useful; the bold Google look may not be your brand. Google's
  own research behind M3 Expressive tested Google's designs, not branded apps.

### Contested

- **How far brand goes into chrome.** Many consumer and fintech apps still draw custom tab
  bars. On iOS 26+ a custom tab bar loses minimize-on-scroll, the search tab, sidebar
  adaptation on iPad, and every future OS refinement. The cost of custom chrome rose
  sharply in 2025-2026. **Resolve: native chrome by default; a custom bar needs a written
  reason in the component's spec.**
- **One look everywhere** (Material on iOS, or an iOS look on Android). Expo, Flutter and
  Compose Multiplatform all moved toward rendering real native components for the platform
  layer in 2026. Imitating a platform look means trailing it: Flutter's Cupertino lagged
  iOS 26 for over a year.

---

## Typography: roles map to platform text styles

**Define type as roles and map each role to a platform text style. Never to a fixed
size.** The role names are platform-neutral and follow the token grammar in `naming.md`
(`type.{role}.{size}`); each platform binds the role to its scaling mechanism:

- **iOS:** `Font.custom("Brand", size: X, relativeTo: .body)` in SwiftUI, or
  `UIFontMetrics(forTextStyle:).scaledFont(for:)` in UIKit. The `relativeTo` text style sets
  the Dynamic Type curve.
- **Android:** size **and line height in `sp`** (`TextStyle(fontSize = 16.sp, lineHeight = 24.sp)`).
  Never put line height in dp, and never compute sizes from `fontScale`.

Starting map. iOS values are the default ("Large") Dynamic Type size and were verified on
the HIG in Dec 2026. M3 values were checked against Compose Material 3's generated
`TypeScaleTokens.kt` (androidx-main, Dec 2026); recheck after each Material release.

| Design system role | iOS text style (size/leading pt) | M3 role (size/line height sp) |
|---|---|---|
| `type.display.md` | Large Title 34/41 | displaySmall 36/44 |
| `type.headline.lg` | Title 1 28/34 | headlineMedium 28/36 |
| `type.headline.md` | Title 2 22/28 | titleLarge 22/28 |
| `type.headline.sm` | Title 3 20/25 | headlineSmall 24/32 |
| `type.title.md` | Headline 17/22 semibold | titleMedium 16/24 medium |
| `type.body.lg` | Body 17/22 | bodyLarge 16/24 |
| `type.body.md` | Callout 16/21 | bodyMedium 14/20 |
| `type.label.lg` | Subhead 15/20 | labelLarge 14/20 |
| `type.body.sm` | Footnote 13/18 | bodySmall 12/16 |
| `type.label.md` | Caption 1 12/16 | labelMedium 12/16 |
| `type.label.sm` | Caption 2 11/13 | labelSmall 11/16 |

**iOS body is 17pt and Android body is 16sp. This mismatch is deliberate.** Do not force
one number onto both; map the role. One role list, per-platform values, generated from one
source.

- **Minimums.** iOS default 17pt, minimum 11pt (HIG). Android states no hard minimum; use
  12sp for running text and 11sp only for labels.
- **Test at the extremes, not the default.** iOS AX5 (Body becomes 53pt, about 312% of 17;
  Large Title 60pt, about 176%, because scaling is non-linear). Android 200% font scale
  (Android 14+), also non-linear. A screen passes when nothing overlaps, nothing critical
  truncates, and horizontal label/value rows stack vertically.
- **Wrap, don't truncate.** Switch rows to a stacked layout at accessibility sizes
  (`ViewThatFits` / `AnyLayout` on iOS, `FlowRow` or a size check on Android). No fixed
  heights on text containers.
- **Never use sp for padding.** With non-linear scaling "4sp + 20sp might not equal 24sp"
  (Android 14 docs). Spacing stays pt/dp; only text, and icons inline with text, scale.
- **Never cap Dynamic Type or font scale on body or content text.** Cap only decorative
  display text and chrome the OS itself caps (tab bar labels use the Large Content Viewer).
  Apple's *Larger Text* accessibility label requires text to scale to at least 200% or the
  system maximum without overlap.
- **Custom fonts cost you.** You must implement Dynamic Type and Bold Text yourself on iOS,
  and test non-Latin scripts (Android 16 ignores `elegantTextHeight`). The low-cost
  compromise is a brand face for headings and the system font for body [single source:
  Poli].

---

## Units, grid, touch targets and insets

- **Units.** iOS points (pt); Android dp for layout and sp for text. 1pt ≈ 1dp. Author one
  spacing scale in px in the token source and emit pt and dp (`native-build.md`). The
  playbook's px-or-rem question becomes: **does it scale with the user's text size?** Yes
  is a text style (iOS) or sp (Android). No is pt or dp.
- **Grid.** 4-unit base, 8-unit rhythm on both platforms. Screen margins 16 on compact
  phones, 24 on medium widths [M3 margin values not re-verified for 2026].
- **Touch targets.** One token, `size.target.min`, with per-platform values: **44pt on iOS,
  48dp on Android.** Separate the hit area from the visual size (a 24pt icon in a 44pt hit
  box). Compose enforces 48dp via `minimumInteractiveComponentSize()` on M3 components; do
  not disable it. At least 8dp between targets on Android. iOS absolute minimum is 28pt
  (HIG *Accessibility*: default 44x44pt, minimum 28x28pt; about 12pt of padding around
  bezeled controls and 24pt around borderless ones).
- **Edge-to-edge on Android is mandatory.** Draw behind the status and navigation bars and
  consume `WindowInsets` (`safeDrawing`, `systemBars`, `displayCutout`, `ime`). **Every
  edge-pinned component documents its inset rule in its spec**: top bars, bottom bars,
  FABs, sheets, full-bleed images.
- **iOS safe areas.** Respect layout guides. For a custom bar over scrolling content,
  register a scroll-edge effect (`safeAreaBar`, `UIScrollEdgeElementContainerInteraction`)
  instead of an opaque background.

**WCAG 2.5.8's 24x24 CSS px is the legal floor; platform guidance is the design floor.
Design to platform guidance.** A cross-platform system may pick 48 for its own custom
content controls everywhere; native controls keep their own metrics.

---

## Adaptive layout is now required, not polish

- **Android: branch on window size class, never device type.** Width classes: compact
  <600dp, medium 600-839, expanded 840-1199, large 1200-1599, extra-large ≥1600 (large and
  extra-large need opting in). Navigation bar on compact; navigation rail on medium and up;
  list-detail and supporting-pane layouts on expanded and up.
- **iOS: branch on size class and the view's own size**, never `UIScreen.main`, idiom, or
  interface orientation. `NavigationSplitView` / `UISplitViewController`, and `TabView`
  with `.sidebarAdaptable` so tabs become a sidebar on wide windows. Since iOS 27, iPhone
  apps get arbitrary window sizes too.
- **Support every orientation** (games excepted on Android).
- **Preserve state across configuration change**: scroll position, text input, media, on
  rotate, fold and resize. This is Play's Tier 3 bar from April 2027.
- **Components do not change size across window classes; layouts do.** The same rule as
  `mobile-web.md`. Name breakpoint tokens after the Android window size classes
  (`breakpoint.compact` … `breakpoint.xlarge`) so all three platforms share a vocabulary.

### iPhone Duo: Apple's two-display foldable

Ask in discovery whether to optimise for it (`discovery.md`). Apple's own guidance says an
app that uses standard system components and supports resizing "automatically adapts to the
device's poses with little adjustment required", so most of the work is the adaptive rules
above, done properly. What is specific to it, and what the design system has to own:

- **Two displays, one app.** A compact-width layout for the outer display and a
  regular-width layout for the inner one cover every pose. Do not design per pose and do not
  reinvent the screen when it resizes: let the same layout expand, and show one more level
  of hierarchy on the inner display where it helps (Mail shows list and message side by
  side when open, one or the other when closed).
- **Bars move to the side.** On the outer display, and on the inner display in landscape,
  toolbars, tab bars and navigation controls sit vertically on one edge; the inner display
  in portrait keeps horizontal bars. System bars do this for you, which is one more reason
  for native chrome. Layouts must handle the asymmetric content area through safe areas,
  not fixed padding.
- **Reserved regions.** The outer camera, the inner camera when active, and the fold when
  the device is partly open. Alerts, menus, sheets and split views move for them
  automatically. Custom components use `ReservedRegion` (SwiftUI) or
  `UIView.ReservedRegion` (UIKit) to keep important content off the fold. In grids,
  prefer an even number of columns so content divides cleanly at the fold.
- **Arrangement views.** `ArrangementView` (SwiftUI) and `UIArrangementViewController`
  (UIKit) hold a primary and a secondary view and arrange them as a split or an overlay by
  size, orientation and reserved regions. Recipes that place two panes side by side or one
  over another should map to them; keep navigation containers outside them.
- **Toolbar items need a title and a symbol**, a visibility priority, and grouping through
  `ToolbarItemGroup` rather than fixed spacing, because items overflow when the bar is on
  the side. Keep text-only buttons to a minimum: they stay in a horizontal bar.
- **Small moves when folding.** Shift only what must move to stay visible and tappable;
  controls that jump around are hard to find again.

For the design system this means: breakpoint and layout tokens cover both widths, recipes
declare their compact and expanded arrangement, templates are reviewed at both sizes, and
the catalog app is checked in the iPhone Duo simulator (Xcode 27.1) at every Device check.
Apps built with the iOS 27.1 SDK get the vertical bars, so check content adapts before
shipping a build on it.

Sources: Apple HIG, *Designing for iPhone Duo* (new 9 Sept 2026); Apple, *Three steps to
make your app shine on iPhone Duo* (developer.apple.com/iphone-duo/prepare).

---

## Navigation and the native inventory

**Navigation chrome is platform-native.** Mapping for the common cases:

| Concern | iOS 26/27 | Android (M3 / M3 Expressive) |
|---|---|---|
| 3-5 top-level destinations | `TabView` tab bar (floating glass); search as `Tab(role: .search)` | Navigation bar on compact; rail on medium and up |
| Wide windows | `.sidebarAdaptable` / `NavigationSplitView` | Navigation rail; list-detail scaffolds |
| More than 5 destinations | Sidebar on iPad; on iPhone, restructure the IA | Expanded rail on large screens. The drawer is deprecated and has no phone replacement |
| Hierarchy | `NavigationStack` push, large title, edge-swipe back | Top app bar with back; predictive back |
| Actions in chrome | Toolbar icon groups (`ToolbarSpacer`); never mix text and icons in one group | Top app bar actions; M3E docked or floating toolbars |
| Primary action | Prominent button in content or toolbar | FAB / extended FAB |

- **Sheets:** iOS detents (`.presentationDetents([.medium, .large])`), with no custom
  background (iOS 26 sheets are inset glass). Android `ModalBottomSheet`; side sheet on
  expanded widths. Shared API `Sheet(detents:, dismissible:)`, rendered natively.
- **Alerts, confirmation, menus, date and time pickers, segmented control, search:**
  native on both. **A custom date picker is the most expensive mistake in a mobile
  inventory**, as on web.
- **Toasts.** Android has `Snackbar`. **iOS has no system toast** and the HIG has no toast
  component. Prefer inline status or a banner in content. If you build one it is
  `shared-custom`, must be announced to VoiceOver, and must never hold the only copy of an
  action (no undo-only toast without a durable alternative).
- **Swipe actions** are invisible to many users: always offer the action elsewhere (a menu)
  and as an accessibility action. Android has no first-class M3 swipe-action component.
- **Text fields:** build on the system field and restyle the container, not the input, so
  autofill, keyboard types, IME, secure entry and accessibility keep working. On Compose the
  label goes inside the field's `decorator` (`native-build.md`).

**The native inventory against the web canonical inventory** (`components.md`). The 21
components of the base set are required on every platform; `components.md` gives each
one's class per OS. The
classes come from the section above; review every row as you review the web inventory.

| Class | Components |
|---|---|
| Native (wrap, never redraw) | Tab bar, navigation rail, sidebar / split view, navigation bar with large title, toolbar, back, sheet, confirmation dialog, alert, menu, date picker, time picker, wheel picker, switch, slider, stepper, segmented control, search field, pull-to-refresh, share sheet, text field (themed container) |
| Platform-variant | Button, icon button, FAB vs prominent toolbar button, list row, section header (iOS 26: title case), checkbox (Android) vs checkmark row (iOS), radio, chip, progress indicators, snackbar vs iOS toast |
| Shared-custom | Content cards, entity rows and tiles, avatars, badges, banners and inline alerts, empty-state art, skeletons, amount / price / stat display, rating, onboarding carousel, signature brand components |
| Web-only, drop for native | Data table, combobox (use search plus list), breadcrumb, pagination (use an infinite list), tooltip (no hover), hover card, mega-menu, footer |
| Native-only additions | Haptic tokens, widgets and Live Activities, the app icon set, launch screen, rich notifications, keyboard accessory / IME actions, swipe actions, Large Content Viewer support |

### Contested

- **Hamburger drawer on phones.** M3E deprecated it with no compact replacement; Google's
  own apps still use drawers. Resolve: bottom bar for ≤5 destinations; past that,
  restructure the IA before reaching for a drawer.
- **Toasts on iOS.** Widely built anyway. Treat as a deliberate `shared-custom` component
  with announcement and timing rules, or avoid it.

---

## Color and theming on native

The playbook's color rules (`color.md`) hold. What native adds:

- **Dark mode is required in practice.** Apple asks for it, and Android 16 QPR2 can force a
  dark theme onto apps without one, which looks worse than an authored one.
- **Dark base.** iOS system backgrounds are true black in dark mode (elevated surfaces are
  grey); M3 dark surfaces are dark grey. Keep the playbook's dark-grey default for shared
  content surfaces and let native chrome use system backgrounds.
- **Four values per semantic color on iOS:** light, dark, and an increased-contrast version
  of each. Apple asks for exactly this for colors used in controls. These are the four
  asset-catalog appearances and the four DTCG resolver contexts (`native-build.md`).
- **Android contrast schemes:** standard, medium and high, switched on
  `UiModeManager.getContrast()` (API 34+).
- **Dynamic color (Material You) in a branded app: off by default.** If you offer it,
  apply it to neutral surfaces only, keep brand-critical roles (primary action, logo,
  money and status colors) static, harmonize custom status colors toward the dynamic
  palette, and always ship a static fallback (without one the system uses baseline
  purple). Status colors never come from the wallpaper.
- **Contrast is content-dependent under Liquid Glass.** Test controls over your busiest
  content and with iOS 27's Liquid Glass slider (Settings > Appearance) at its clearest end.
- **Wide gamut.** Optional Display P3 variants for brand hero colors; never let a P3-only
  value carry meaning [practice guidance, unverified for 2026].
- **App icons are part of the system.** iOS renders default, dark, clear and tinted
  appearances from layered Icon Composer sources; Android needs an adaptive icon with a
  good monochrome layer, because Android 16 QPR2 themes icons whether you supply one or not.
  The design system owns the icon *source layers* and the export, not a PNG.

---

## Motion and haptics

**Springs, not durations, are the native default on both platforms.** Share token names and
intent; tune values per platform by eye on a device, because iOS springs are
duration+bounce and Compose springs are damping+stiffness and the conversion is
approximate.

| Token | Use | iOS | Android |
|---|---|---|---|
| `motion.spatial.fast` | Toggles, chips, small moves | `.snappy(duration: 0.3)` | `MotionScheme` fast spatial spec |
| `motion.spatial.default` | Sheets, cards, reorder | `.smooth` / `.snappy` | default spatial spec |
| `motion.spatial.slow` | Full-screen transitions | `.smooth(duration: 0.6)` | slow spatial spec |
| `motion.effects.*` | Color and opacity, no overshoot | `.smooth`, bounce 0 | effects specs |
| `motion.expressive.*` | Hero and celebration moments only | `.bouncy` | `MotionScheme.expressive()` |

Apple's guidance is bounce 0 by default, small bounce around 0.15, noticeable around 0.3,
avoid above 0.4 (WWDC23 *Animate with springs*). The playbook's existing duration bands
(`visual-language.md`) stay valid as *settling-time* targets. Take Android spring
constants from `MotionScheme` rather than copying numbers into tokens.

- **Don't animate what the OS animates**: push and pop, sheets, predictive back, tab
  switches, glass morphing. Custom transitions there fight the OS and break every release.
- **Every motion token has a reduced variant**: replace movement with a cross-fade or
  nothing. iOS `accessibilityReduceMotion`; Android "Remove animations"
  (`ANIMATOR_DURATION_SCALE` = 0). Custom blur or glass also honors iOS Reduce
  Transparency.

**Haptics are tokens mapped to meaning, not to strength.**

| Token | iOS | Android (Compose `HapticFeedbackType`) |
|---|---|---|
| `haptic.success` | `.success` | `Confirm` |
| `haptic.error` | `.error` | `Reject` |
| `haptic.warning` | `.warning` | none; use `Reject` or nothing |
| `haptic.selection` | `.selection` | `SegmentTick` |
| `haptic.threshold` | `.impact(.light)` | `GestureThresholdActivate` |
| `haptic.toggle`, `haptic.longpress` | System controls play these | `ToggleOn` / `ToggleOff`, `LongPress` |

Native controls already play haptics, so never double up. Pair every haptic with a visual.
No haptics on scroll, on every tap, or on errors the user did not cause. Respect the system
setting (avoid raw `Vibrator` waveforms on Android) and offer an in-app off switch if you
add custom haptics (HIG: "make haptics optional"). Do not invent an Android "warning" with
raw vibration.

---

## Accessibility on native

**Every component spec carries its accessibility contract per platform**: label, value,
role or traits, hint or state description, actions, grouping, focus order, minimum target,
Dynamic Type behavior, reduce-motion behavior.

| Concern | iOS | Compose |
|---|---|---|
| Name, role, state | `accessibilityLabel`, `accessibilityValue`, `accessibilityAddTraits(.isButton / .isHeader / .isSelected)` | `semantics { contentDescription; role; stateDescription; heading() }` |
| Grouping a row | `accessibilityElement(children: .combine)` | `mergeDescendants = true` |
| Gesture alternatives | `accessibilityActions` | `customActions` |
| Order | `accessibilitySortPriority` | `traversalIndex`, `isTraversalGroup` |
| Announcements | `AccessibilityNotification.Announcement` | `liveRegion` |
| Bar items that cannot grow | `accessibilityShowsLargeContentViewer` | n/a |

- **A list row is one element**: avatar, title, subtitle, amount and chevron combine into
  one label with the actions attached.
- **Every icon-only control has a label. Every gesture has a non-gesture alternative.**
  Headings are marked. Focus moves deliberately after sheets open or close and after
  errors.
- **Test matrix per release:** VoiceOver and TalkBack on key flows; AX5 and 200% text;
  Bold Text; Increase Contrast / high-contrast scheme; Reduce Motion / Remove animations;
  Reduce Transparency; Voice Control labels match visible text; Switch Control / Switch
  Access; external keyboard (Play Tier 2 asks for keyboard, mouse and trackpad).
- **Compliance target: WCAG 2.2 AA per screen**, interpreted through W3C's WCAG2Mobile
  where it speaks (still a draft note in Dec 2026; the unit of conformance is a screen) and
  platform guidance where it does not, plus EN 301 549 for the EU. Use Apple's
  Accessibility Nutrition Label criteria as an acceptance checklist.

**Contested.** A Dynamic Type cap between 200% and AX5 is legal under WCAG 1.4.4 but fails
Apple's "maximum font size for the system" wording for the Larger Text label. Capping below
200% fails both.

---

## Iconography

- **Default: platform icon sets plus a small custom set for brand concepts.** SF Symbols on
  iOS (SF Symbols 8, 2026: 7,000+ symbols, nine weights, three scales, scale with Dynamic
  Type automatically). Material Symbols on Android (variable font; axis ranges not
  re-verified for 2026). One custom set on both platforms is a choice that needs a real
  brand reason: you then build weights, optical sizes, Dynamic Type scaling and custom SF
  Symbol exports yourself.
- **Never unify platform-convention icons.** Share, back, overflow and settings follow
  each platform (iOS share is a box with an arrow; Android share is three nodes). Apple
  calls this out in WWDC26 251.
- **Map icons by semantic name, not by file:** `icon.share` resolves to
  `square.and.arrow.up` on iOS and the Material share icon on Android.
- **Size icons with the text they sit beside**; 24dp standard icons in 48dp targets on
  Android. Keep the playbook's 24x24 grid for custom icons.
- **Selected state** (filled vs outlined, indicator pill) follows each platform.

---

## Recommended defaults

| Decision | Default |
|---|---|
| Platform chrome | Native components, themed through tint only. A custom bar needs a written reason |
| Brand expression | Content layer: content components, heading type, illustration, copy, signature moments |
| Component class | Every inventory item is `native`, `platform-variant` or `shared-custom`, recorded in the registry |
| Android foundation | Material 3, wrapped; never Material 2 |
| Type | Roles mapped to platform text styles; never fixed sizes; sp line heights on Android |
| Text-size testing | AX5 on iOS, 200% on Android, every release |
| Touch target | `size.target.min`: 44pt iOS, 48dp Android |
| Insets | Every edge-pinned component documents its inset rule |
| Layout branching | Window size class / size class and view size; never device type or orientation |
| Orientation | All orientations supported |
| Dynamic color | Off by default; neutrals only if offered; static fallback always |
| Motion | Springs; OS-owned transitions left alone; reduced variant per token |
| Haptics | Semantic tokens mapped per platform; never doubled on native controls |
| Icons | SF Symbols / Material Symbols plus a small custom set; platform-convention glyphs never unified |
| Accessibility | WCAG 2.2 AA per screen; the test matrix above |

---

## Common failure modes

1. A custom brand-colored navigation bar or tab bar on iOS 26+, which breaks Liquid Glass
   and loses every system behavior the native bar gets for free.
2. Fixed font sizes, or a Dynamic Type cap on body text "to protect the layout".
3. One body size forced onto both platforms (17 or 16) instead of mapping the role.
4. Line heights in dp on Android, or padding in sp.
5. An edge-pinned component with no inset rule, sitting under the status bar or gesture
   handle after the API 36 edge-to-edge change.
6. Layout that branches on `UIDevice` idiom, `UIScreen.main` or device type, which breaks on
   resizable iPhone windows and on foldables.
7. Locking orientation, which both OSes now ignore on large or resizable windows.
8. A custom date picker, alert or action sheet.
9. A toast that holds the only path to an action, or is never announced.
10. Unified share and back icons across platforms, so both feel foreign.
11. Haptics on native controls that already play them, or haptics on every tap.
12. Dynamic color applied to brand and status colors, so a user's wallpaper repaints the
    primary action and the error state.
13. Design reviewed only in the HTML preview, so nobody judged native chrome, motion or
    haptics before engineering built them. `native-build.md` adds the Device check for this,
    from the Core gate on.
14. On iPhone Duo, custom top or bottom bars that ignore the side placement, or grids with
    an odd column count that split a card at the fold.
