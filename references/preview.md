# Delivery: the staged gates, the previews, and approval

The order is deliberate. Each gate judges one new thing, so feedback stays small and cheap
to act on:

```
discovery (discovery.md)
  -> DIRECTION GATE    style board: references and options, commented on    style-board.md
  -> FOUNDATIONS GATE  tokens rendered: colour, type, spacing, radius, motion
  -> CORE GATE         the key components, live, on the approved tokens
  -> SYSTEM GATE       the complete base system, every component
  -> ASK: do you want page templates? which ones? collect input
  -> TEMPLATES GATE    page templates, built only from approved components
  -> build from scratch per platform -> Storybook / catalog app -> generated skill file

  DEVICE CHECK (native only): on the catalog app, from the Core gate on, after every native batch
```

**Gates are named for what they judge**, never numbered. A number says nothing about what
was approved, and breaks the moment a gate is added in between. "We passed Foundations" is
a sentence anyone on the team understands.

**Why staged, not one big gate.** One gate at the end of the base system asked a reviewer
to judge colour, type, density, radius, motion, seventy components and their names at once.
Everything was built before anyone could say the neutral was too warm, so a single
correction rippled through every component. Staging follows the playbook's own rule, ship a
small real slice first: a wrong colour is caught at Foundations, before anything is built
on it.

**Templates still get their own gate.** Page templates are a separate concern from the
system itself. A team that ran this with a single gate got templates built in the same pass
as the system, before anyone had said which pages they wanted or supplied a single
screenshot.

**The previews come before React or native code, and the last one contains everything.**
Two reasons, and both matter:

1. **Completeness.** The System gate preview is where you prove nothing is missing.
   Components get silently omitted when the inventory only exists in someone's head. If it
   is not in the preview, it will be forgotten.
2. **Cost of rejection.** Storybook is config, addons, a build pipeline, and a story file
   per component. Production components are typed, tested, and registered. Doing either
   before anyone agrees the system looks right means rebuilding it. One preview file is
   cheap to produce and cheap to throw away.

### One preview that grows, as a commentable artifact

The Foundations, Core and System previews are **one file that grows**: the same shell, with
foundations first, the core components added at the Core gate, and the full inventory at
the System gate. Nothing is rebuilt between gates; each gate adds a layer.

**Publish it as a Claude artifact** so the reviewer comments on the exact swatch, specimen
or state they mean, and the agent reads the comment threads, fixes, and republishes. That
is far more precise than feedback in chat. Keep the same self-contained HTML file in the
system's repo (`design/preview.html`) so it opens anywhere without Claude. Where artifacts
are not available, the HTML file alone is the preview.

---

## 1. The HTML preview

### What it is

**One self-contained `.html` file** a stakeholder opens by double-clicking, or opens as an
artifact and comments on. No server, no install, no framework on their machine. At the
System gate it is simultaneously the approval artifact and the completeness check.

### Structure: label every section by atomic layer

The file must be sectioned in this order, each section labelled with its layer name and a
count, so a reviewer can see at a glance what exists.

**A visible checklist at the top**, listing every component in the inventory with a tick,
so anything missing is obvious without scrolling.

#### FOUNDATIONS (rendered, not described)

Not components, but they come first because everything below is built from them.

- Color: every ramp, plus semantic token swatches with names and values, in both themes
- Typography: every type role shown in situ, not as a list of sizes
- Spacing scale, radius scale, border widths
- Elevation and shadow, in both themes
- Motion: live samples per duration and easing token, actually moving
- Iconography: the grid, every size, and the icon set
- Breakpoints, focus ring, opacity

#### ATOMS (24)

Button · Icon Button · Link · Text · Heading · Icon · Badge · Status Dot · Avatar ·
Divider · Spinner · Skeleton · Checkbox · Radio · **Switch** · **Toggle Button** ·
Text Input · Text Area · Number Input · Select · Slider · Kbd · Code · Progress Bar

#### MOLECULES (27)

Field (label + input + help + error) · Button Group · **Toggle Button Group** ·
Segmented Control · Avatar Group · Breadcrumbs · Pagination · **Tabs** ·
**Accordion** · Card · Clickable Card · Selectable Card · Alert · Banner ·
Toast · Tooltip · Popover · Hover Card · Menu · More Menu (overflow) ·
Search Input · Stepper · Empty State · Chip · Date Input · Timestamp · Metadata List

#### ORGANISMS (16)

App Shell · Top Nav · Side Nav · **Side Drawer** · **Bottom Sheet** · Dialog ·
Command Palette · Table · Data Table · List · Tree List · Toolbar · Carousel ·
DatePicker · File Upload · Combobox

#### LAYOUT PRIMITIVES (6)

Stack · Grid · Section · Container · Aspect Ratio · Resize Handle

#### ONE COMPOSED SCREEN (not templates)

Exactly one realistic assembled screen, as a **sanity check on the system**, not as a
template deliverable. Components in isolation always look fine; one composed screen is
where slot collisions, density mistakes, and genuinely missing components become visible.

**Page templates are not part of this preview.** They come after the System gate, with
their own input and their own gate. See below.

### The tier-3 exemption trap, closed explicitly

`components.md` correctly warns that Data Table, Date Picker, Combobox, File Upload,
Charts, and Rich Text Editor are person-month time sinks. **That guidance is about React
build ORDER. It is not permission to omit them from the HTML.**

The distinction, stated so an agent cannot misread it:

| Artifact | Question it answers |
|---|---|
| HTML preview | What will exist? **Completeness.** Everything appears. |
| React build order | What gets built first? **Sequencing.** Tiers apply here. |

A deferred component still appears in the HTML, so the user approves the full scope and
nobody discovers a missing Tab Group three weeks later.

### Layout: fixed left nav, scrolling right pane

**Do not build this as one long scrolling column.** A complete inventory is roughly 73
components plus foundations plus one composed screen, which lands somewhere around 60,000px of
vertical scroll. At that length the only way to find anything is to scroll past everything
else, and a reviewer cannot tell what exists without seeing all of it.

Use a two-pane docs shell:

```
┌──────────────────┬────────────────────────────────────────┐
│  NAV (fixed)     │  PREVIEW (scrolls)                      │
│  240-280px       │                                         │
│                  │  ┌───────────────────────────────────┐  │
│  Foundations     │  │ Button                            │  │
│  Atoms      24   │  │ variants, sizes, all states       │  │
│   Button       ● │  └───────────────────────────────────┘  │
│   Icon Button    │                                         │
│   Link           │  ┌───────────────────────────────────┐  │
│  Molecules  27   │  │ Icon Button                       │  │
│  Organisms  16   │  └───────────────────────────────────┘  │
│  Layout      6   │                                         │
│  Pages           │                                         │
└──────────────────┴────────────────────────────────────────┘
```

**Left pane requirements:**

- Fixed or sticky, full height, independently scrollable.
- Grouped by atomic layer, in the same order as the sections, with a count per group.
- Every component listed by name. This doubles as the completeness checklist: a reviewer
  scans the nav rather than the page to see what exists.
- Active item tracks scroll position, so you always know where you are.
- A filter or search box. Seventy-three items is too many to scan reliably.
- A theme toggle and any other axis switch, pinned so it is reachable from anywhere.

**Right pane requirements:**

- Scrolls independently of the nav.
- **Constrain content width** (roughly 1100-1200px) rather than letting it stretch to the
  viewport. Full-bleed only for layout primitives and the composed screen, where the width is
  the point.
- One component per block, each block visually separated as its own panel or card with a
  heading, not run together.

### Spacing: let it breathe

The most common failure in a generated preview is everything crammed together, which makes
it impossible to tell where one component ends and the next begins.

| Between | Space |
|---|---|
| Major sections (Atoms, Molecules) | 96-128px, with a visible divider or heading band |
| Component blocks within a section | 64-80px |
| Variant rows inside one component | 32-40px |
| Individual specimens in a row | 16-24px |
| A component and its label or caption | 12-16px |

Give every component block a generous internal padding (32-40px) and a subtle border or
surface step so it reads as a discrete unit. Label every specimen with its variant and
state name. An unlabeled grid of buttons is decoration; a labeled one is documentation.

### Hard requirements

- **Single file.** CSS in a `<style>` block, JS in a `<script>` block. Fonts and logo may
  be linked or embedded as data URIs. If it needs a second file, it is wrong.
- **Fully interactive, not a screenshot sheet.** Tabs switch. Accordions expand. Switches
  toggle. Drawers slide in and trap focus. Dropdowns close on escape. Modals overlay.
  Steppers increment. Sliders drag. If a component has behavior, the behavior works.
- **Motion running** on the real motion tokens. This is the only artifact where the user
  can feel the motion personality before committing to it, which is why motion is a
  discovery question.
- **Every variant and every state**, not just defaults. Rest, hover, pressed, focus,
  disabled, error, loading, empty, selected. Interaction-only states shown statically side
  by side too, so nothing has to be hunted for.
- **Working theme toggle**, light and dark live. Plus any brand or density axis.
- **Real content.** Real product nouns, realistic string lengths, plausible numbers. Lorem
  ipsum hides every layout problem that matters.
- **Correct ARIA roles on styled native controls.** A checkbox styled as a switch still
  announces as a checkbox unless it carries `role="switch"`. Same for anything where the
  visual affordance and the native element disagree. This is the single most common
  accessibility bug in a generated preview, and it survives into React if you do not catch
  it here.
- **Reviewable at a phone width.** Include a viewport toggle, and let the left nav collapse
  below the smallest breakpoint, so mobile layout gets judged at the System gate rather than
  discovered after React exists. See `mobile-web.md`.
- **The company logo in place**, in the header and wherever the brand actually appears. A
  system reviewed without it gets judged as a generic kit rather than as their product.

### Build it with a fan-out, not serially

This file holds ~73 components plus foundations plus one composed screen. That is far too much
for one agent in one pass, and quality visibly degrades toward the end of a long serial
build. **Dispatch subagents.** The mechanics, because a single file cannot use normal
exclusive-file ownership:

1. **The orchestrator writes the shell first, alone.** The `<style>` block with every token
   as a CSS custom property in both themes, the theme-toggle script, shared base and
   utility classes, the section scaffolding, and the checklist. **This shell is the
   contract every agent builds against.**
2. **Fan out by section.** Each agent returns an **HTML fragment**: markup plus any
   component-specific script for its section. Agents never write the file.
3. **The orchestrator concatenates and verifies.** No agent touches the target file. That
   is the only reason a single-file fan-out is safe.

A workable split:

| Agent | Section |
|---|---|
| 1 | Foundations |
| 2 | Atoms A-L |
| 3 | Atoms M-Z |
| 4 | Molecules A-M |
| 5 | Molecules N-Z |
| 6 | Organisms |
| 7 | Layout primitives and the one composed screen |
| **Orchestrator** | Shell, stitch, verification |

**Every agent gets the same inline spec**: the exact token names available (they may not
invent any), the class conventions from the shell, the required states per component, and
the instruction that motion runs on real tokens.

**After stitching, verify**: every checklist item present, theme toggle working across all
sections, no invented tokens or colors, interactions actually functional rather than static
markup.

### Solving inconsistency properly: agents write markup, never CSS

"Make the shell thick" is a hedge. The actual fix is the same one used everywhere else in
this skill: **make invention structurally impossible rather than discouraged.**

**The shell must define every component base class, not just the tokens.** Not
`--color-action-primary` alone, but `.btn`, `.btn--primary`, `.btn--sm`, `.input`,
`.input--invalid`, `.card`, `.chip`. Then the rule for every agent is one line:

> Return markup only. You may not write CSS, `<style>` blocks, or inline `style`
> attributes. Compose from the classes defined in the shell. If you need something the
> shell does not provide, STOP and report it as a gap. Do not create it.

An agent that cannot author a style cannot invent one. Inconsistency stops being a matter
of discipline and becomes structurally unavailable, and the only remaining move when
something is missing is the one you want: report the gap.

### Verify it mechanically, not by eye

Because the vocabulary is closed, the check is deterministic:

```
1. Extract every class attribute value in the stitched file.
2. Diff that set against the class names the shell defines.
3. Any class not in the shell is invention, and the diff names it exactly.
```

Plus three greps that must all return zero outside the shell:

- `<style` blocks
- inline `style=` attributes
- hex, `rgb()`, or `hsl()` literals

That is seconds of work against 73 components, versus eyeballing them.

### Sequence: shell, then one reference section, then fan out

Do not go straight from shell to fan-out. Build **one section yourself first**, completely,
and pass it to every agent as a worked example.

Models weight a nearby concrete example far more heavily than stated instructions. One
fully-built, correctly-styled section in the prompt does more than any amount of prose
about conventions. It also proves the shell is actually sufficient before seven agents
discover it is not.

This is the general rule from `orchestration.md` ("build the first instance of a new
pattern yourself, then fan out") applied to the preview.

### What remains, honestly

This closes styling invention. It does not close **structural** inconsistency: two agents
can compose valid classes into differently-shaped markup for similar components. The
reference section is the main defense, and a final visual pass over the stitched file is
the backstop. Gates prove discipline, not sufficiency, which is the same limit described in
`evaluation.md`.

### Why plain HTML rather than a quick Storybook

It renders anywhere, including on a phone or in a Slack message. It survives being emailed
to someone without Node. It costs an hour instead of a day. And it forces the components to
work as plain DOM and CSS before a framework abstraction hides a problem.

---

## 2. Where the inventory comes from

The list above is a **review instrument**, not a build order. `components.md` is the single
source and explains the review procedure. It is derived from two sources:

**Component prevalence data** across published systems (Component Gallery) and your own
interface inventory. `components.md` carries both. Do not restate them here; this file only
needs the consequence.

The consequence for the preview: functional grouping is for browsing and docs, atomic layers
are for build order and dependency direction, and the preview sections use the atomic layers.
Review the canonical list item by item, record a reason for anything you exclude, and add
domain components on top of whatever you include. A payments company ships an `Amount`; a health product ships a vitals display.

Add what your interface inventory found. **Subtracting is allowed and often correct** -
review the list item by item and record one line for anything you exclude. See
`components.md`, which is the single source for the inventory and explains the review
procedure. A ten-component internal tool should end up excluding most of this list, with
reasons.

---

## 3. The gates, in order

Every gate asks for a decision, not vague feedback. Where a question is about taste, offer
2 to 4 concrete options with one marked as the default, plus "something else"
(`discovery.md`). Fix what the answers say, re-present, and record the approval in
`PROGRESS.md` before moving on.

### Before asking for approval: compare with the board

At the Foundations, Core and System gates, the agent puts the approved board and the preview side
by side and lists every difference **before** the user is asked anything. An approved look gets
lost in small steps, each of which seems fine on its own, and a preview judged alone looks
finished.

1. **Pair every approved pick** in `design/direction.md` with the same component and state in the
   preview. A pick with no counterpart yet is listed as "comes at the System gate", not left out.
2. **Capture both at the same size**, in light and in dark, at rest and in each state the board
   showed.
3. **Play motion side by side.** Compare what moves, how long, the curve, whether it repeats, and
   where it comes to rest. A still cannot show a lost animation: record both, or capture the
   start, the middle and the end.
4. **List every difference**, however small: fill, gradient, border, shadow, radius, type,
   spacing, colour, motion. Look at the pixels, not at the token names. A bound token can still
   resolve to nothing.
5. **Fix it, or ask.** A difference is either corrected or put to the user as a named change with
   its reason. Never report "matches the board" without the list.

Publish the pairs and the list at the top of the preview, so the user checks them instead of
remembering the board. An empty list names the pairs that were compared.

### Direction gate: the style board

Real screens, references and options on a commentable canvas, in up to six rounds, ending in the visual
philosophy and a decisions table. Everything about it lives in `style-board.md`. Nothing in
this file starts until it has passed.

### Foundations gate: the tokens, rendered

**Shows:** the FOUNDATIONS section of the preview only. Colour ramps and semantic swatches
in both themes, the contrast audit result for every text and interactive pairing, type
roles set in real content (including numbers, if the product shows money or data), spacing,
radius and border scales, elevation in both themes, motion samples running on the real
tokens, the icon grid and a sample of the set, the focus ring. Show each foundation applied
to one plain sample surface so it is judged in use, not as a chart.

**The Foundations section is a playground, not a poster.** A dozen bounded controls
(neutral temperature, interactive step, typeface, base size, scale ratio, density, action
and container radius, borders versus shadows, motion speed and easing) re-run the token
generator in the page, and every foundation and sample surface updates as they move, with
contrast checked live. The user tunes instead of describing, saves presets to compare, and
locks the settings they want; the agent regenerates the tokens from them with the build
script. The playground stays in the preview through the Core and System gates, so a change
is seen on real components. Everything about it is in `foundations-playground.md`.

**Ask:**

1. Do the colours, type and spacing feel like the direction you approved? If not, which:
   colour, type, density, radius, or motion?
2. Does the brand colour work as interactive text and icons, or only as a fill? (Show the
   contrast result next to it.)
3. Is dark mode right, as its own authored theme?
4. Is the motion right: too flat, too much, or about right?
5. Does the type hold up with your real content, at the largest sizes users set?

**Locks:** token values and the token names that components will consume. Changing a value
after this gate is still cheap; changing a name is not (`naming.md`).

### Every round says what changed

From the second round of any gate on, the style board and the preview open with a **"what
changed" view**, so a reviewer checks the fixes instead of re-reviewing everything:

- **A change list at the top**: one line per change, each linked to the comment that asked
  for it, and to the changed specimen. "Neutral moved warmer (your comment on the card
  surface)". A comment that was not acted on is listed too, with the reason.
- **Markers in place**: every changed specimen, swatch or component carries a small
  "changed" badge, and a filter shows only what changed.
- **Before and after**: a toggle, or a split slider on the sample surface, renders the
  previous version next to the new one. Keep the previous token values (or the previous
  `foundations.params.json`) in the page so it can draw both.
- **A token diff**: for foundations and components, a table of token name, old value, new
  value, so the change is exact, not just visible.
- **Replies close the loop**: the agent answers each comment thread with what it changed,
  and leaves the thread for the user to resolve. Resolving it is their sign-off on that fix.

The change list is generated from the diff between the two versions, not written from
memory, so it cannot miss a change the agent forgot it made.

### Core gate: the key components, live

**Shows:** the components picked on the style board (rounds 2 to 5), now built properly on
the approved tokens in the preview shell, with every variant and state, interactive, in
both themes. These are usually the base-set atoms and molecules everything else reuses:
button, icon button, text field, select, checkbox, radio, switch, card, list row, badge,
alert, dialog, tabs. Show them together too: **rebuild the two or three real screens mapped
before the component list was final** (`components.md`), next to the originals, with a labelled box
where a later component belongs. List every difference and gap (`evaluation.md`, L2) and settle
each one before asking for approval. These are a test of the system, not page templates.

**On native, the catalog app starts here** (`native-build.md`). Build these components as
the first native batch, ship the catalog app to a test track, and hold the first **Device
check** on a phone. Nobody should wait until the full system to touch a real component.

**Ask:**

1. Here are the approved picks beside the build, and every difference. Which are not acceptable?
2. Are any states missing or wrong: pressed, focus, disabled, error, loading? Is any gap on
   the rebuilt screens still open?
3. Are the component names right?
4. Native: do they feel native on the device, at the largest text size?

**Locks:** the component shape every later component copies: anatomy, variant and state
naming, how tokens bind (`token-bindings.md`). This is the reference section the fan-out
builds against (section 1, "shell, then one reference section").

### System gate: the complete base system

**Shows:** the whole preview as specified in section 1: every component that will exist,
every variant and state, one composed screen, the logo, theme toggle, phone-width view.

Ask:

1. Does this feel like your product, now that it is all together?
2. **Is anything missing from the inventory, or too thin to carry your real content?**
3. Anything here you would not use?
4. **Are the component names right?** Renaming after code exists is a breaking change
   touching every consumer. Here it is a find and replace.

**Only after explicit approval does full component build begin.** If the answer is "close,
but the density is wrong," fix it in the preview and re-present. Iterating one file is
cheap. Iterating 70 components on three platforms is not.

Record the approval, and list the approved components as the first row of "Component groups" in
`PROGRESS.md`; later groups follow `projects.md`, "Growing in groups after the System gate". It is the point at which the visual language and the scope both stop
being negotiable and become a contract.

**Native apps: the HTML preview stays the place to judge completeness, even for a
native-only product.** It is the cheapest place to settle look, feel and scope, and
approvers can open it anywhere. Mark every component whose platform rendering will differ
(`native` and `platform-variant` classes in `native-design.md`), and ask one more question
here: *which of these should be native chrome rather than branded?* Native feel, motion,
haptics and the largest text sizes cannot be judged in a browser; that is what the Device
check on the catalog app is for (`native-build.md`).

### Device check (native only)

Not a single gate but a check that repeats: on the installable catalog app, after the Core
gate's native batch and after every native batch from then on. Its questions are in
`native-build.md`: does it feel native, does it match the approved preview, does it hold at
the largest text size, are motion and haptics right.

---

## 4. Ask about page templates. Do not assume.

Once the System gate passes, **ask**. Do not start building pages.

> The base system is approved. Do you want me to build page templates on top of it?
>
> If yes, I need three things: the list of pages or screens you want, any screenshots or
> references for each, and real content where you have it. Real product names, real copy
> lengths, real numbers. Templates built on placeholder content break the moment real
> content arrives.

**The answer may legitimately be no.** Some teams want the system and will compose pages
themselves. Building templates nobody asked for is exactly the failure this split exists to
prevent.

### The templates preview

Built strictly from approved components, in the same shell, same fan-out method, published
the same way so each page can be commented on.

**The hard rule: a template may not introduce a new component.** If a page needs something
the system does not have, that is a system gap to report and add deliberately, then
regenerate. It is not license to invent inside a template. This is the reuse-over-invention
rule applied one layer up, and it is the rule most likely to be broken under deadline,
because a template feels like a one-off.

**If iPhone Duo or other large and foldable windows are in scope** (`discovery.md`), show
each template at the compact and the expanded width, and on iPhone Duo with the controls on
the side (`native-design.md`).

### Templates gate

Different questions from the System gate. Ask these:

1. Does this page do its job? What is the one action you want a user to take here?
2. Is the content hierarchy right? Is the most important thing the most prominent thing?
3. Is anything missing from the flow, as opposed to missing from the system?
4. Does it hold up with your real content lengths, not the placeholder ones?

**Then turn approved templates into recipes.** An approved template that exists only as
HTML never reaches an agent. Record each one as a recipe (slots, rhythm, density, required
states, named variations) in the registry, and render its golden screen per platform and
theme from code. That is what lets an agent build the *next* screen in the same look. The
expressive moments approved on the style board become recipes the same way. Format in
`agent-context.md`.

**Why the ordering matters:** templates built after approval get built once. Templates
built before it get rebuilt every time a component changes, which during a first build is
constantly.

---

## 4a. After the Templates gate: re-confirm platforms before the full build

Passing the Templates gate does not mean "start building" on a stale scope.

Which platforms to build for was settled in discovery (web, iOS, Android, or all). If it
has changed since, re-confirm it now, because it decides which build guides apply.

---

## 5. Build from scratch, per platform

There is no foundation choice. **Every component is built from scratch, on every platform
in scope, with no component library underneath** (no shadcn/ui, MUI, Chakra, or a
third-party design system to theme). What the platform scope from discovery decides is
which guides apply:

| Scope | Build | Guides |
|---|---|---|
| Web | React components from scratch | `components.md`, `build-architecture.md`, `mobile-web.md` |
| iOS | SwiftUI components that style the system controls | `native-design.md`, `native-build.md` |
| Android | Compose components on `compose-foundation`, Material 3 only inside wrappers where it buys real behavior | `native-design.md`, `native-build.md` |
| All | All three, from one DTCG token source compiled per platform, one registry, one spec per component | All of the above, plus `token-bindings.md` and `naming.md` |

**From scratch does not mean re-implementing accessibility behavior.** On web, unstyled
primitives (React Aria or Radix) may sit underneath for focus management, keyboard
interaction and ARIA wiring, because those are where hand-built components most often
ship broken (`components.md`). They render no styles and impose no visual opinion; every
token, variant, prop and line of CSS is yours. On native the equivalent plumbing is the
system control itself (`native-build.md`).

**What it costs, stated honestly.** Models know shadcn's APIs from training data, so a
from-scratch system gives up that free familiarity: an agent has to look your components
up instead of recalling them. The playbook pays that back on purpose with the registry,
the generated skill file, prefixed names and lint (`ai-agents.md`, `agent-context.md`).
In exchange you own the whole layer from day one, nothing upstream can change it, and the
components start from your interface inventory rather than someone else's.

**The rule that survives every platform:** the approved visual language does not change
with the platform. Same tokens, same inventory, same philosophy. Platform decides how a
component is built, not what it is.

---

Once the gates have passed, continue in `handoff.md`:
Storybook, the progress file, and the generated skill file. The Elyx or Figma library for
designers is `designer-library.md`.
