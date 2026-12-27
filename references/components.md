# Component selection, build order, and API design

Governance, adoption, and team models live in `governance.md`. This file
is about what to build and how to shape it.

## The strategic point most teams miss

Nathan Curtis, asked in 2026 where the community's blind spot is:

> "While essential to a system's foundation, our community is **focused too much on
> design tokens**. Every day people are posting some design token tool they built or
> article they wrote that solves the same design token challenge in a subtly different
> way. In the projects I'm participating in, those token challenges are already solved.
> The work ahead of me is crafting components well, including structure, props, styling,
> behavior, motion and accessibility. **Component architecture is an order of magnitude
> more complicated than tokens.** Far fewer systems-interested people seem to be talking
> about that."
> ([Design Systems Collective](https://www.designsystemscollective.com/were-focused-too-much-on-design-tokens-nathan-curtis-on-design-systems-today-a329fdd79d4c))

Budget your time accordingly. Tokens are a largely solved problem with well-trodden
answers (see `tokens.md`). Component API design is where the genuine
difficulty and the genuine differentiation are.

## How to decide what to build: interface inventory, not a shopping list

Brad Frost's **Interface Inventory** method is the standard first step: gather a
cross-disciplinary group (designers, engineers, PM, QA, not just design), screenshot
every unique UI pattern across the real live product, and categorize. Suggested starting
categories: Global (headers/footers), Navigation, Image types, Icons, Lists, Interactive
Components, Media, 3rd Party, Messaging (alerts/errors/validation/tooltips), Colors.
Time-box the screenshotting pass; 30-90 minutes is usually enough for a first pass.
Source: [bradfrost.com](https://bradfrost.com/blog/post/conducting-an-interface-inventory/).

The output is not the design system. It is the evidence base that justifies one, and it
surfaces that "designers, developers, and product owners often have different names for
the same UI pattern," which is exactly the naming work that has to happen next.

**Do this before opening any existing component library for inspiration.** Building from
your actual product's screens rather than cloning Material's or Ant's component list is
what prevents building 40 components nobody uses while missing the 3 weird ones your
product genuinely needs.

Concrete proof this matters: Blade's roughly 60-component library contains `Amount` (a
currency-formatting-aware component), `TrustBadge`, `RazorSense`, and
`SpotlightPopoverTour`. No generic library would have suggested any of those. They exist
because Razorpay is a payments company and the inventory said so.

## Prevalence data: what recurs across real systems

[Component Gallery](https://component.gallery/components/) indexes components across
published design systems and reports how many include each one. This is real evidence
for prioritization rather than a guess. Full ranked data:

| Component | Systems | Component | Systems |
|---|---|---|---|
| Badge / Tag / Chip | **123** | Popover | 50 |
| Button | **118** | Pagination | 48 |
| Alert | **108** | Icon | 45 |
| Accordion | **101** | Datepicker | 44 |
| Radio button | 85 | Toast | 41 |
| Checkbox | 84 | Progress bar | 40 |
| Modal / Dialog | 82 | Slider | 38 |
| Select | 82 | Avatar | 38 |
| Tabs | 80 | Drawer | 38 |
| Card | 77 | Header | 38 |
| Tooltip | 74 | Progress indicator | 38 |
| Table | 73 | Combobox | 37 |
| Text input | 72 | Button group | 35 |
| List | 67 | Separator | 34 |
| Spinner | 66 | Fieldset | 32 |
| Link | 64 | File upload | 32 |
| Navigation | 62 | Skeleton | 30 |
| Switch | 60 | Search input | 30 |
| Breadcrumbs | 55 | Heading | 29 |
| Textarea | 52 | Segmented control | 28 |

Also above 25: Dropdown menu 49, Image 29. Long tail (build only on evidence): Carousel 22, Form 21, Stepper 20, Rating 19,
Footer 19, Color picker 18, Date input 18, Empty state 16, Label 15, Video 15,
Skip link 14, Tree view 14, Quote 11, Visually hidden 11, Stack 10, Hero 9, File 6,
Rich text editor 5.

Three things worth noticing, because they contradict common intuition:

1. **Badge is the single most common component (123), ahead of Button.** Almost every
   system needs small metadata labels, and almost every team underestimates this.
2. **Accordion (101) outranks Card (77) and Table (73).** It usually gets treated as a
   tier-2 component; the data says it is close to universal.
3. **Rich text editor appears in only 5 systems, Color picker in 18.** These are the ones
   teams keep proposing early. The evidence says almost nobody puts them in a shared
   system.

Treat this as prevalence, not prescription. It tells you what is *usually* needed. Your
interface inventory tells you what *you* need. Where they disagree, your inventory wins.

## The base set: required in every system, on every platform

Prevalence data tells you what recurs; the base set turns the strongest of it into a
**fixed standard.** Every system built with this playbook ships these 21 components, on
every platform in scope, with the **same name, the same anatomy (parts), and the same
variants and states** on web, iOS and Android. That is what stops drift between platforms
and between companies: a `Button` or an `Alert` means the same thing everywhere the
playbook is used, and an agent that has learned one system can predict the next.

**How the list is drawn, so it can be re-derived instead of argued about:**

1. Every Component Gallery component present in **60 or more** published systems (about
   half the count of the most common one, Badge at 123), with Modal named `Dialog` and Toggle
   named `Switch` per `naming.md`, and Navigation met by the canonical `Top Nav` or
   `Side Nav`. That gives 18.
2. Plus the three components the 18 cannot be built without: **Icon** (45 systems), and
   **Text** and **Heading** (29), because Button, Alert, Card and List all contain them.

Component Gallery indexes mostly web systems, so the native columns below come from the
platform classes in `native-design.md`, not from the counts.

| Component | Systems | Anatomy (parts, shared by every platform) | Web | iOS | Android |
|---|---|---|---|---|---|
| Badge | 123 | container, label, optional icon | build | shared-custom | shared-custom |
| Button | 118 | container, label, leading icon, spinner, focus ring | build | platform-variant (style on the system `Button`) | platform-variant |
| Alert | 108 | container, status icon, title, body, actions, dismiss | build (inline) | shared-custom (in content) | shared-custom |
| Accordion | 101 | header (title, chevron), panel | build | platform-variant (`DisclosureGroup`) | shared-custom |
| Radio | 85 | control, label, description | build | platform-variant (checkmark row) | platform-variant |
| Checkbox | 84 | control, label, description | build | platform-variant (checkmark row) | platform-variant |
| Dialog | 82 | scrim, container, title, body, actions | build | native (alert, sheet) | native (dialog, bottom sheet) |
| Select | 82 | trigger, value, chevron, options | build | native (`Picker`, `Menu`) | native (exposed dropdown menu) |
| Tabs | 80 | tab list, tab (label, icon, indicator), panel | build | native (segmented control in content) | platform-variant |
| Card | 77 | container, media, header, body, actions | build | shared-custom | shared-custom |
| Tooltip | 74 | trigger, bubble | build | not applicable (no hover) | optional (long-press) |
| Table | 73 | header row, row, cell, caption | build | not applicable (use List) | not applicable (use List) |
| Text Input | 72 | label, container, input, help text, error, leading and trailing icon | build | native (system field, restyled container) | native (system field, restyled container) |
| List | 67 | container, row (leading, title, subtitle, trailing, chevron), section header | build | platform-variant | platform-variant |
| Spinner | 66 | indicator, accessible label | build | platform-variant | platform-variant |
| Link | 64 | text, optional icon | build | platform-variant | platform-variant |
| Top Nav or Side Nav | 62 | container, destinations (icon, label, badge), selected indicator | build (one or both) | native (tab bar, navigation bar) | native (navigation bar, rail) |
| Switch | 60 | track, thumb, label | build | native (`Toggle`) | native |
| Icon | 45 | glyph, accessible label or hidden | build | platform-variant (SF Symbols plus custom set) | platform-variant (Material Symbols plus custom set) |
| Text | 29 | text, using a type role | build | platform-variant (text styles) | platform-variant (text styles) |
| Heading | 29 | text, heading level | build | platform-variant (`.isHeader`) | platform-variant (`heading()`) |

Classes are defined in `native-design.md`: **native** means wrap the OS control and theme
it, **platform-variant** means one API and meaning with a per-OS look, **shared-custom**
means one design built twice. "Build" on web means from scratch (`preview.md`).

**Rules that make it a standard:**

- **Required means required.** A base component is never excluded in the inventory review,
  only marked "not applicable" on a platform where the table says so. Everything outside
  the base set stays optional and is reviewed below.
- **One registry id per component across platforms** (`button`), one `{component}.spec.md`
  and one `{component}.bindings.json`. Platform symbols follow `naming.md` (`Button`,
  `DSButtonStyle`, `DsButton`), but parts, variants and states are the same words on all
  three. Share meaning, not signatures (`native-build.md`).
- **The anatomy above is the floor.** A system may add parts (a Card with a badge slot) but
  never rename or drop one, because the bindings file and the agent contract address
  parts by these names.
- **The base set is tier 1 of the build order** (below).

The base set does not replace your interface inventory. It is the part every product needs
anyway; your inventory adds the rest and the domain components on top.

## The canonical component inventory

Prevalence data tells you what recurs, and the base set above is required. The canonical
inventory tells you what else your system needs to **contain** by v1. It exists because the most common real failure is not building the wrong component,
it is silently omitting whole ones: tab groups, side drawers, switches, toggles, and
accordions all go missing when the inventory lives only in someone's head.

**Beyond the base set, this is a review instrument, not a build order.** Walk it item by
item against your interface inventory and record a decision for every entry. Items you include get built.
Items you exclude get **one line saying why**.

That distinction matters because the two failure modes are opposite and both real:

- Build all 73 speculatively and you have violated rule 1 (start from the product, not
  another system's catalog), rule 3 (ship a small real slice first), and the first listed
  cause of death in `governance.md` (building everything at once).
- Have no list at all and components go silently missing. That is the failure this list was
  added to fix: tab groups, drawers, switches, toggles, and accordions all absent from a
  real build because nothing existed to check against.

Reviewing with recorded exclusions gets you the completeness check without the mandate.
The precedent is WCAG conformance: you assess every criterion and record N/A with
justification rather than being forced to satisfy all of them.

**Your interface inventory decides scope. This list decides that you noticed.**

Record the outcome in `PROGRESS.md` (see `handoff.md`):

```
Canonical inventory reviewed: 73 items
Base set (required): 21
Included beyond the base set: 6
Deliberately excluded: 46
  - Data Table       no tabular data in this product
  - Command Palette  single-screen tool, no navigation depth
  ...
```

Six months later, "nobody thought of it" and "we decided against it, here is why" are very
different answers. Only the recorded exclusion distinguishes them.

Domain components go on top of whatever you include.

**Before the list is final, map two or three real screens to it.** A list reviewed on its own
looks complete; a real screen shows what it cannot build. Take the busiest screens of the
person's product, of different kinds (a list, a form, a detail view). With no product yet, use
its designs, or a comparable product's screens. Go through each from top to bottom and name the
component and variant behind every element. What has no name is a gap: add the component, widen
one, or record why not. Keep the map in `PROGRESS.md`:

```
| Screen | Element | Component | Gap |
|---|---|---|---|
| Order detail | Status with a time under it | list-row | No second line: add a description slot |
| Order detail | Running total | none | Add Amount |
```

The same screens are rebuilt once the core components exist (`evaluation.md`, L2).

### Atoms (24)

Button · Icon Button · Link · Text · Heading · Icon · Badge · Status Dot · Avatar ·
Divider · Spinner · Skeleton · Checkbox · Radio · **Switch** · **Toggle Button** ·
Text Input · Text Area · Number Input · Select · Slider · Kbd · Code · Progress Bar

### Molecules (27)

Field (label + input + help + error) · Button Group · **Toggle Button Group** ·
Segmented Control · Avatar Group · Breadcrumbs · Pagination · **Tabs** ·
**Accordion** · Card · Clickable Card · Selectable Card · Alert · Banner ·
Toast · Tooltip · Popover · Hover Card · Menu · More Menu (overflow) ·
Search Input · Stepper · Empty State · Chip · Date Input · Timestamp · Metadata List

### Organisms (16)

App Shell · Top Nav · Side Nav · **Side Drawer** · **Bottom Sheet** · Dialog ·
Command Palette · Table · Data Table · List · Tree List · Toolbar · Carousel ·
DatePicker · File Upload · Combobox

### Layout primitives (6)

Stack · Grid · Section · Container · Aspect Ratio · Resize Handle

**These names are the resolved, ARIA-aligned set.** They already apply `naming.md`: no
slash names standing in for an unmade decision, `Dialog` not "Modal" (Modal is a behavior a
dialog can have), `Menu` not "Dropdown" (not an ARIA pattern), `Chip` for the interactive
one with `Badge` as the passive counterpart. `naming.md` governs any addition. Do not
reintroduce a slash.

**This file is the single source for the inventory.** Other files reference it rather than
restating it, so the list cannot drift.

### Where this comes from

Derived from the prevalence data above and reviewed against your interface inventory.

Two indexes over the same components:

**Functional grouping** (Action, Overlay, Form Controls, Navigation) is for browsing and
documentation. **Atomic layers** organize by composition and decide build order and
dependency direction. They are not in conflict and you want both.

Domain components come from the product, not from any generic list: Razorpay ships an
`Amount` because it is a payments company, and a health product ships a vitals display.
**Your interface inventory decides scope. The canonical list decides that you noticed.**

### Inventory versus build order: do not confuse them

| Question | Answered by | Applies to |
|---|---|---|
| What must exist? | The canonical inventory | Completeness. The HTML preview shows all of it. |
| What gets built first? | The tiers below | Sequencing. React build order only. |

**Deferring a component in the build order is never permission to omit it from the
inventory or from the HTML preview.** Those are different artifacts answering different
questions. See `preview.md`.

The layer names here are the same ones used in the HTML preview sections and in package
structure (`build-architecture.md`), so one vocabulary runs from preview to shipped code.

**Lock naming before you build any of these.** Component and prop names are a public API
the moment anything consumes them, and renaming after React exists touches every
consumer. See `naming.md`, especially the ARIA-alignment rules for the contested names
(Modal vs Dialog, Dropdown vs Listbox vs Menu vs Combobox).

**Responsive behavior is part of each component's spec, not a separate mobile component.**
See `mobile-web.md` for which components need explicit mobile behavior (Dialog, Select,
Tooltip, Navigation, Table) and why a forked `MobileNav` is a naming smell.

### Native apps: the same review, three more columns

If iOS or Android is in scope, review the inventory per platform as well. Every included
component gets a class per platform: **`native`** (wrap the OS control, never redraw it:
tab bar, sheet, alert, menu, date picker, switch), **`platform-variant`** (one API and
meaning, a different look per OS: button, list row, checkbox), or **`shared-custom`** (one
design built twice: content cards, entity rows, badges, amount display). Some web items
drop for native (Data Table, Combobox, Breadcrumb, Pagination, Tooltip), and native adds
items the web inventory lacks (haptics, widgets, app icon, launch screen, swipe actions).
The full classification table is in `native-design.md`; record each decision in the
registry's `platforms` field so the parity matrix (`native-build.md`) is generated, not
maintained by hand. **Native-class items are reviewed, wrapped and themed, not built.**

### Every included component gets a bindings file

How a component looks, per part, variant and state, is data in `{component}.bindings.json`,
not values scattered through the implementation. The bindings drive the CSS, SwiftUI and
Compose styling code, the spec's Tokens section, contrast checks and the agent's component
contract. Format, state model and gates: `token-bindings.md`.

## A defensible build order

**Every name below resolves to an entry in the canonical inventory above, except the two
marked *(not in the inventory)*, which are named only because they are the classic time
sinks teams propose early.** If you add a tier entry, add the component to the inventory
first. Names follow `naming.md`.

**Tier 1 (build first): the base set**, all 21, on each platform in scope. Most have a
WAI-ARIA APG pattern to build against on web rather than improvising: Button, Checkbox,
Radio, Dialog, Tabs, Tooltip, Accordion, Switch, Link, Table, Alert, Select (listbox).

**Tier 2 (once tier 1 is stable and actually adopted).** Mostly compositions of tier-1
components: Icon Button, Divider, Avatar, Pagination, Breadcrumbs, Menu, Toast, Progress
bar, Skeleton, Empty state, Banner, Textarea, Field (label + input + help + error composed
as one unit), Segmented control, Popover, Side Drawer.

**Tier 3 (defer until real, repeated, cross-team demand exists).** The classic
time-sinks: **Data Table** (sorting, filtering, column resize, bulk selection,
virtualization), **Date Picker** (calendar math, ranges, timezones), **Combobox /
Autocomplete** (async search, keyboard nav, screen-reader announcements), **Rich Text
Editor** *(not in the inventory)*, **Charts / data-viz** *(not in the inventory)*,
**File Upload** (drag-drop, progress, chunking, validation). Each can consume a
person-month or more and each has deep, non-obvious accessibility requirements.

**Do not let a junior team build tier 3 from scratch as their first design-system work.**
This is precisely where headless primitive libraries earn their cost.

## B2B vs B2C vs internal tools

- **B2B / enterprise** needs disproportionately: dense data tables with filters and bulk
  actions, keyboard-navigable forms, explicit empty/loading/error states for every async
  view, and permission-aware states (disabled-with-a-reason, not just disabled). Density
  and information scent beat visual flourish. Users are in the product for hours daily.
- **B2C** needs: imagery-heavy cards, conversion-flow
  components (cart, checkout steps, pricing tables), and more tolerance for motion and
  personality.
- **Internal tools** need: speed of assembly over pixel polish, tolerance for "ugly but
  fast," heavy reuse of admin CRUD patterns (list -> detail -> edit -> confirm delete).

A company running all three at once is exactly Razorpay's situation with Blade. The
resolution used in production is a **shared core (tokens plus primitives) with
per-product theming and composition on top**, not three separate systems, and not one
system pretending the three contexts are identical. Blade supports genuine
white-labelling through a documented `createTheme` function and a live Theme Playground,
because Razorpay ships checkout UI that appears under different partner banks' branding.

## What belongs in the shared system at all

Use Brad Frost's component / recipe / snowflake split (detailed in
`governance.md`). Short version:

- **Component**: content- and context-agnostic, maximally reusable. Goes in the system.
- **Recipe**: a specific composition used consistently within one product. Lives in that
  product, or in a separate extras library.
- **Snowflake**: genuine one-off. Lives in the product.

Things get promoted *down* into the system after proving cross-team need. They do not
start there speculatively. A single team's loud request is not sufficient justification
and is the single most common way shared libraries bloat.

## Component API design

- **Compound components over monolithic prop-soup.** A `Card` taking `title`,
  `subtitle`, `imageUrl`, `footerText`, `footerActionLabel` as flat props does not
  scale. `Card` / `CardHeader` / `CardBody` / `CardFooter` does, because consumers can
  omit and reorder slots without the author having anticipated every combination.
- **Watch for the three specific complexity smells** Curtis names:
  1. Low-level props controlling internal elements (`footerSubtitleLabel`,
     `headerNotificationDotCount`).
  2. Overlapping props (a Badge with `appearance` *and* `emphasis` *and* `variant`),
     which shows up to designers as "missing cells in their variant grid."
  3. Style configuration props (a Card exposing `border`, `padding`, `cornerRadius`).

  All three are clear individually and overwhelming collectively, and all three push the
  component toward rigid structure.
- **Option values name intent, never a look.** `emphasis="subtle"`, not `contrast="low"`;
  `tone="critical"`, not `variant="red"`. A look-word option breaks at the next rebrand; it
  is the main reason Razorpay's brand refresh broke 18 components (`naming.md`, `rebrand.md`).
- **Controlled and uncontrolled both.** An uncontrolled default with an optional
  controlled override (`value` / `onChange`) is the React-ecosystem convention and avoids
  forcing every consumer into state management for simple cases.
- **Composition over configuration, but not absolutely.** If two props are frequently
  used together and their combination has a name a designer would say out loud ("the
  destructive secondary button"), promote it to a real named variant. If the
  combinations are unbounded, you need slots, not more props.
- **Escape hatches are a genuine, contested tradeoff.** `className` / `style` / `asChild`
  give consumers a pressure valve so they do not fork the component, and are also exactly
  how visual drift creeps in. The defensible line: **allow content composition freely,
  block visual-prop overrides at the lint level.** If someone needs a different fill or
  spacing than the component offers, that is a signal the component is missing a variant,
  not that the override should be permitted.
- **Name what each component replaces.** Record the system or library API it stands in for
  (`<button>`, shadcn `Button`, `SwiftUI.Toggle`, `androidx.compose.material3.Switch`) in
  the registry entry. Agents that think in system names then find the design-system type,
  and lint can flag the replaced API. `agent-context.md`
- **Share meaning across platforms, not signatures.** Variants, states and slots match by
  name; the shape follows each platform's idiom (style protocols in SwiftUI, slot
  composables with a `Modifier` parameter in Compose). `native-build.md`
- **Polymorphism (`as` / `asChild`)** is useful for "renders as a Link, looks like a
  Button" without duplicating styles onto a `LinkButton`. Useful in moderation; making
  everything polymorphic by default complicates typing and accessibility semantics for
  little gain.

### The composition pendulum, and where it is heading

Curtis, on getting early access to Figma's native slots and converting an existing
library:

> "It's remarkable that as a pendulum starts to swing from a prop-heavy supercomponent
> to leverage slots, the pendulum swings hard. The impact across a catalog is profound.
> **Props disappear. Subcomponents are being retired. The team leans much more into
> examples.**"

The consequence he flags is real and worth planning for: composition hands makers a
blank canvas, and they then need to know "What could I make here? What am I *allowed* to
make here? What works best?" The answer is to stock docs with **ready-made examples** as
starting points, for humans and AI agents alike, rather than relying on a rigid API to
prevent misuse.

He also predicts the organizational friction: "I'm not convinced how many system makers,
particularly design leaders, will be willing to relinquish the veneer of control they
think they have with rigid, strongly opinionated API."

## Headless primitives: use one, do not hand-roll accessible widgets

Accessible interaction patterns for Menu, Combobox, Dialog, and Tooltip involve dozens of
non-obvious details (focus trap ordering, escape handling, typeahead, ARIA live
announcements, portal and z-index management). They take specialist time to get right and
are easy to get silently wrong in ways only keyboard and screen-reader users hit. Building
these from scratch as v1 work is a common reason a first attempt ships broken
accessibility.

- **[Radix UI Primitives](https://www.radix-ui.com/primitives)** - unstyled accessible
  React primitives for exactly the hard components. The de facto default foundation for a
  from-scratch React system today.
- **React Aria (Adobe)** - hook-based, lower-level than Radix, powers Adobe's own React
  Spectrum. Strong if you want total styling control with no compromise on behavior.
  Adobe itself uses this split at enormous scale, which is the best available proof the
  architecture works.
- **Base UI, Ark UI, Headless UI** - same category, different API shapes. Evaluate on
  bundle size and ergonomics for your stack.
- **Do not build on a styled component library** (shadcn/ui, MUI, Chakra or similar). The
  playbook builds every component from scratch; headless primitives supply behavior only.
  The copy-paste registry idea is still worth taking: publish your own components through
  a `registry.json` an agent can query (`ai-agents.md`).

**Recommendation:** build tier-1 and tier-2 components as thin styled wrappers around a
headless library. Spend your engineering effort on the visual/token layer and the
composition API, not on reinventing focus-trap logic.

## Multi-product theming

Every multi-product system studied converges on the same shape: **one shared primitive
plus semantic token layer, one shared component layer, and product-specific composition
one level up.** Product teams assemble screens from shared components; they do not fork
the components. Brand differentiation lives in which values the semantic tokens resolve
to, not in duplicated component code. The same shape makes a rebrand a token change rather than a rebuild, provided
the rules in `rebrand.md` hold.

## Precedent: what to take from which system

| System | Take this |
|---|---|
| **Radix Colors** | The 12-step ramp with a documented purpose per step. The most reusable artifact in the field. |
| **Material 3** | Dark-mode methodology: lightness encodes elevation, the contrast headroom rule, tonal surfaces. |
| **Blade (Razorpay)** | Coverage as the adoption metric. 1:1 Figma-prop to code-prop naming. Written API decision records. |
| **Atlassian** | Motion tokens named by intent (`motion.popup.enter`), not by raw duration values. |
| **Adobe Spectrum** | The architecture split: React Aria as the interaction engine, Spectrum as the visual layer. |
| **Shopify Polaris** | B2B admin reference: data tables, filters, bulk actions, one token source to many outputs. |
| **IBM Carbon** | Density and restraint defaults for dense enterprise software. |
| **GitHub Primer** | Proof that a single-product system should stay simple. Match complexity to portfolio breadth. |

Universal agreement across all of them: three token tiers, dark mode as authored values
rather than inversion, headless primitives underneath, ARIA-aligned naming, and adoption
measured rather than assumed.

---

---

## Contested

- **How permissive escape hatches should be.** Genuine ongoing tension; serious systems
  land in different places.
- **Headless-library dependency risk.** Some teams are wary of building core UX on a
  third-party primitive that could change API or be abandoned. The counter is that
  hand-rolled accessibility is the worse long-term risk, especially for Combobox and
  Dialog.
- **Props vs slots.** Currently mid-swing. Curtis expects a hard swing toward slots and
  composition; many design leaders will resist it. Know which side you are choosing and
  why.
- **Adopting an off-the-shelf base (MUI/Chakra/Ant) and theming it.** Legitimate and
  faster when your UI is not deeply differentiated. Curtis notes large enterprises he
  works with still do not favor Material/Fluent/shadcn over their own libraries, but
  increasingly adapt their architecture to conventions like Tailwind's.
