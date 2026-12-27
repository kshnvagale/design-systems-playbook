# Discovery: what to establish before recommending anything

Do not propose a token architecture, a component list, or a tooling stack before you can
answer these. Every question here exists because **the answer changes a recommendation**.
If an answer would not change what you do, it is not on this list.

Ask them in one batch, not one at a time. Offer the default so the user can say "yes,
default" instead of writing an essay.

## How to ask: options for taste, open questions for facts

Two kinds of question, asked two ways:

- **Taste** (look, feel, density, radius, separation, motion, personality, style): offer
  **2 to 4 concrete options**, mark one as the default, and add "something else". People
  react to options far more reliably than they describe what they want; picking takes
  seconds, describing takes a paragraph that gets read wrong. Where the options are visual,
  show them, and the style board is where that happens (`style-board.md`).
- **Facts only the user knows** (who maintains it, legal requirements, the exact brand hex,
  what cannot change, release cadence): ask openly, with the default you will assume. A
  fixed list here pushes people into a wrong answer.

Either way, the user can always reply "defaults are fine" and move on.

## Probe when it matters, show when they are unsure

Discovery is not one pass. After each batch, read the answers back against each other and
go one level deeper where the agent is unsure. There are two different kinds of unsure,
and they get different moves:

**The agent is unsure what the answer means: probe.** Ask a short follow-up (why, how,
what exactly, what happens if) when an answer is:

- **Vague**: "clean and modern", "flexible", "scalable". Ask what it rules out, or which of
  two concrete readings they mean.
- **In conflict with another answer**: "dense" and "lots of whitespace"; "one product" and
  "three brands". Name both answers and ask which wins.
- **A big claim with no reason**: "every team will contribute", "we need it in two weeks".
  Ask why and how, because the answer changes the plan (`Red flags` below).
- **Architecture-changing**: platforms, theming, brands, who maintains it. If a wrong guess
  is expensive to undo, confirm it rather than assume it.

Keep probes cheap: at most two levels deep on any one topic, batched into the next
message, each with the default you will assume if they skip it. Never probe a fact you can
observe in their code or screens, and never probe a taste pick they already made.

**The user is unsure what they want: show, do not ask.** "I don't know", "not sure",
"whatever looks good" on a taste question is not an answer to probe further, because
asking the same question harder produces a guess. Move it to something they can react to:

1. **Options** in the next message, 2 to 4, with a default (above).
2. **The style board** for anything visual about direction (`style-board.md`).
3. **The Foundations playground** for colour, type, space, shape and motion: they move a
   control and watch it change (`foundations-playground.md`).

Then take the feedback and iterate: each round shows what changed (`preview.md`), and the
loop ends when they approve at the gate, not when the questions run out.

Record every probe and its answer in the discovery output, so the decision has its reason
next to it.

---

There are two kinds of intake and you need both. **Part A** establishes constraints and
organization. **Part B** establishes what the thing should actually look like. Skipping
Part B produces a technically correct system that looks like every other system, which is
the most common way a from-scratch build disappoints the people who commissioned it.

---

# Part A: the eight questions that change the architecture

### 1. What kind of product, and how many?

Ask: *B2B, B2C, internal tooling, or a mix? How many distinct products will consume
this?*

| Answer | What it changes |
|---|---|
| Single B2C app | Lean component set, onboarding and conversion flows matter, motion and personality budget |
| Single B2B/admin | Data table, filters, bulk actions, dense forms, every async state, keyboard nav |
| Internal tools | Speed over polish, admin CRUD patterns |
| Mix of two or more | Shared core plus per-product composition. Not three systems, not one pretending they are identical |

Red flag: "all three, and they must look identical." They should share tokens and
primitives, not density and tone. Push back.

### 2. One brand, or many?

Ask: *Will this ever need to render under another company's branding (white-label,
partner, acquired product)?*

- **One brand:** neutrals can be brand-tinted, token count stays low, skip the theme
  abstraction.
- **Multi-brand or white-label:** true-neutral greys, brand differences live in the
  primitive layer only, semantic names stay identical across brands. Also check the
  mode-count ceiling of your design tool before designing around it.

This is the single most expensive thing to retrofit. Ask it early even if the answer
seems obviously "one."

### 3. Which platforms: web, iOS, Android, or all?

**Ask this in the first batch of questions.** It is the scope decision the
rest of the playbook branches on: every platform is built from scratch, and the answer
picks which guides apply.

| Answer | Guides that apply | Token source |
|---|---|---|
| Web | `components.md`, `build-architecture.md`, `mobile-web.md`, `preview.md` | CSS custom properties are enough |
| iOS | `native-design.md`, `native-build.md` | DTCG JSON compiled to Swift and an asset catalog |
| Android | `native-design.md`, `native-build.md` | DTCG JSON compiled to Kotlin |
| All | Every guide above, plus `token-bindings.md` and `naming.md` for cross-platform names | One DTCG source compiled for all three, in one commit |

Any two platforms follow the "All" row for tokens: one source, compiled for each.
The style board, the previews and their gates apply to every answer, because they judge the
visual language, not the platform (`style-board.md`, `preview.md`).

**If web is in scope, ask whether mobile web matters as a first-class target** (not just
"responsive as an afterthought"). If most usage will be mobile browsers, container queries,
safe areas, and touch targets in `mobile-web.md` are not optional polish, they are core
scope from day one.

Also ask whether email is in scope; it has its own rendering limits.

**If the repo is already set up and this answer adds or drops a platform,** the lead changes
`system.platforms` in `registry/registry.json` (and `system.androidPackage` with Android) and
runs `npm run tokens:build`, in the same pull request that records the discovery decisions. The
native starter itself is added after the Foundations gate (`projects.md`, "Native").

Web-only lets you keep tokens as CSS custom properties and stop. Anything cross-platform
forces a platform-neutral token source (DTCG JSON compiled per platform) and a naming
scheme that is not CSS-specific. Do not build cross-platform token infrastructure for a
web-only product.

**If native iOS or Android is in scope, ask these too in the same batch** (defaults in
brackets). Each one changes the build, so none is optional:

- *Native (SwiftUI and Compose), React Native, Flutter, Compose Multiplatform, or web
  views?* [Ask; it decides whether the React path carries over. `native-build.md`]
- *Minimum iOS version and Android API level?* [iOS current minus one; Android at Play's
  target floor. It decides Liquid Glass APIs, `performAccessibilityAudit` (iOS 17+) and
  Material 3 Expressive components.]
- *Brand stance: native chrome with branded content, or branded chrome?* [Native chrome.
  `native-design.md` explains why the cost of custom chrome rose in 2025-2026.]
- *Tablets, foldables, iPad and resizable windows in scope?* [Yes. Play blocks updates from
  April 2027 for apps that do not adapt, and iOS 27 makes iPhone apps resizable.]
- *Optimise for iPhone Duo, Apple's two-display foldable?* [Yes, if you ship on iOS. It
  puts toolbars and tab bars on the side, adds a fold region and new layout containers, and
  an app built with the iOS 27.1 SDK gets the vertical bars. `native-design.md`]
- *Does the brand switch at runtime (white-label, multi-brand in one binary)?* [No. It
  decides asset catalogs vs code for iOS colors.]
- *App release cadence?* [Weekly or biweekly train. It sets the design system's release and
  deprecation windows.]
- *Figma plan tier, if they chose Figma in 7a?* [Ask. Code Connect for web plus iOS plus Android needs Organization or
  Enterprise.]
- *EU users or a regulated sector?* [Ask. The EU Accessibility Act and EN 301 549 apply to
  apps delivering covered services.]
- *Server-driven UI anywhere?* [No. If yes, the registry becomes its vocabulary.]

### 3a. Which languages and scripts, now or within two years?

Ask it as a fact, in the first batch, with the default stated: *Will the product ship in more
than one language, in a right-to-left script (Arabic, Hebrew, Persian, Urdu), or in a
non-Latin script such as Devanagari or Thai, now or within two years? Default: no, one
left-to-right language.*

- **No:** record it in the discovery summary and do not load `i18n.md`. Say the cost of
  changing the answer later: a codemod across every component that used `left` or `right`,
  and a review of every icon.
- **Yes, to any part:** the user has opted in. Load `i18n.md`; logical properties, icon
  mirroring flags, per-script type and the pseudo-locale renders at the gates all apply
  from the first token.
- **Unsure:** probe once ("Is any market with an RTL language on the roadmap?"). If still
  unsure, keep the default and record it as a revisit item, not a silent no.

### 4. Greenfield, or is there an existing product?

Ask: *Is there a live product today? Is there an existing design system or component
library, even a bad one?*

- **Existing product, no system:** start with an interface inventory of real screens.
  This is the normal case and the best one.
- **Existing system being replaced:** you need a migration and deprecation plan before
  you need new components, plus usage instrumentation to know what is actually used.
- **True greenfield, no product:** you have no evidence base. Build the smallest possible
  set from the first real screens being designed, and expect to be wrong. Do not
  architect a full system speculatively.

### 5. Who maintains it, and is that funded?

Ask: *Who owns this after launch? Is that their actual job, or on top of their job?*

The answer determines whether this survives. Central capacity is non-optional (see
`governance.md`). If the honest answer is "nobody, part-time," say plainly that the
system will stall, and scope to something a part-time owner can sustain: fewer
components, heavier reliance on a headless library, no custom tooling.

Red flag: "a federated group of volunteers from each team." That model has no track
record of working without central staffing.

### 6. What accessibility bar applies, and is it a legal requirement?

Ask: *WCAG 2.1 AA? 2.2? Any regulated context (government, health, finance, EU
accessibility act)?*

This decides whether contrast is a guideline or a gate, whether you need a high-contrast
theme as a separate axis, and how much of the budget goes to accessible primitives. In a
regulated context, ship WCAG 2.x compliance and treat APCA as informational only.

### 7. Who and what writes the UI code?

Ask: *Humans, AI agents, or both? Which agents and which stack?*

This is the question the pre-2026 literature does not ask, and it changes the delivery
mechanism entirely. If agents write a meaningful share of the code, you need a machine
consumable interface (registry, MCP, structured specs) and compile-time enforcement, not
documentation. See `ai-agents.md`.

Also ask: *Tailwind, CSS-in-JS, vanilla CSS, something else?* If Tailwind, aligning
primitive-tier naming to its conventions is a legitimate default because it reduces the
model's fight with its own training prior.

### 7a. Which tool will designers use the system in: Elyx or Figma?

Ask: *Designers get the same system in their design tool, each component as its code is
approved. Do you want that in Elyx or in Figma?* Give the trade-off in the same breath:

- **Elyx:** design files live in the Git repo beside the code, and the real React components
  appear on the canvas. Designers work through branches and pull requests, native components
  still have to be drawn, and the tool only reached 1.0 in December 2026.
- **Figma:** live co-editing and the tool most designers already know. Components are redrawn
  and kept in step with the code.
- **Not sure yet, or no design tool needed:** both are fine answers.

This picks the tool, not the source of truth, which stays in code either way. With no answer,
record it as open and ask again when the Foundations gate passes. `designer-library.md` has the
full comparison and both build paths.

### 8. What already exists that you are not allowed to change?

Ask: *Locked brand colors? A mandated font? An existing website or app? A component
library already in the codebase?*

Most systems are constrained before they start. The common one: a brand color that fails
contrast as an interactive foreground. Surface that in discovery, not after the palette
is built, because the fix (brand hue for large fills, a different accessible step for
interactive text) is an architectural decision, not a tweak.

---

---

# Part B: the questions that determine how it looks

Architecture decisions do not produce a look. If you only run Part A you will ship a
correct, generic system. Ask these in the same batch.

### 9. What is the primary brand color, and is it fixed?

Ask: *What is your primary brand color (hex)? Is it locked by brand, or can it be
adjusted for product use?*

Then **immediately check it as an interactive foreground on white and report the result in
the same reply.** Do not wait until palette construction. If it fails 4.5:1, that is an
architectural finding, not a detail, and the user needs to hear it before they get
attached to a mockup.

The standard resolution when it fails, which you should offer in the same breath so it
does not read as a rejection of their brand:

- Keep the literal brand hue for large fills, logos, illustration, and brand moments.
- Derive the accessible interactive color for text, icons, and links from the same hue
  family. It is a darker step, and for blues and greens usually a more saturated one, but
  for yellows and limes the accessible step is lower in chroma, not higher.
- Both steps live in the same ramp, so the pair is one defensible brand decision. Do not
  promise more than that: `#FFD500` sits at 1.42:1 on white and first clears 4.5:1 around
  `#8C7500`, a dark olive, which no stakeholder will read as their bright yellow.

Bright yellows, limes, oranges, and mid-greens fail this constantly. Assume you will need
this conversation and prepare it rather than discovering it late.

Also ask whether there are **secondary or accent brand colors**, and whether any color
already carries fixed meaning in the business (a specific green for approved, a specific
red for declined). Those constrain your semantic palette before you start.

### 10. Show me what you want it to feel like

Ask for artifacts, not adjectives, and ask where they can come from:

- *Do you have a Mobbin plan?* [Ask. Its MCP server, on paid plans, lets the agent pull
  real app screens and flows onto the style board itself.]
- *A Pinterest board, or screenshots you have saved?* [Ask. Share the board or the images.]
- *Your current product?* [Ask for screenshots, even rough ones. They go on the board first, kept
  apart from the references. Do not draw options until you have them or a clear "there are none".]

These feed the **style board** (`style-board.md`), the Direction gate where the user
comments on references and options on a shared canvas before any token exists. Questions
10 to 12 below are what the board answers.

**If the board runs, ask for images only, once:** send the two requests below (this one and
10a) in one message, and say the images go on the board. Do not ask for opinions, picks or
adjectives in chat; the rounds collect those. **If the board does not run,** ask 10, 10a and
12 in chat, and read the answers with 11.

> Send me 2-3 products whose look and feel you want to be in the neighborhood of, and 1
> you specifically do not want to look like. Screenshots or links are better than
> descriptions. If you have a moodboard, brand guidelines, a website, or existing
> app screens, send those too.

"Modern and clean" means nothing and everyone says it. A screenshot resolves in seconds
what a paragraph of adjectives cannot. The negative example is as useful as the positive
ones and people find it easier to answer.

**Distinguish two different kinds of image and treat them differently:**

| Artifact | What it is | What to do with it |
|---|---|---|
| Screens of *their existing product* | Evidence of what is | Interface inventory: what components actually recur, what the real density and content lengths are |
| Reference products / moodboard | Aspiration, what should be | Extract the visual language: radius, density, elevation, type scale, neutral temperature |

Never confuse them. Building toward the moodboard while ignoring their real content
lengths produces a system that breaks on contact with actual data.

### 10a. Show me component styling you like, specifically

**This is a separate request from question 10, and skipping it is a known failure.** With a
board, the images go into its component rounds and the options below are shown there. A
real pipeline run asked for product references and illustration style, never asked for
component-level styling, and the resulting system had no agreed answer for how a button
should look.

"I like Linear" tells you about density and restraint. It does not tell you whether buttons
are pill or squared, whether inputs show a border at rest, whether cards separate with a
border or a shadow, or how heavy the focus ring is. Those decisions are most of the system,
and they are invisible in a whole-page screenshot unless you ask directly.

Ask this, verbatim:

> Send me screenshots of specific UI elements you like, not just whole pages. Most useful:
> buttons (primary, secondary, and a disabled one if you have it), form inputs at rest and
> focused, a card, a modal or dialog, a table or list row, and navigation. Screenshots from
> anywhere: a product, a Dribbble shot, a component library. If you see a button you love,
> that single image is worth more than a paragraph.

**What to extract from a component screenshot:**

| Look at | Decides |
|---|---|
| Button corner radius, and whether it differs from card radius | The radius language and the pill-vs-rectangle signature |
| Button height and horizontal padding | Control sizing and the density baseline |
| Border presence and weight on inputs at rest | Whether borders or fills carry affordance |
| Focus treatment | Focus ring token, offset, weight |
| Card separation: border, shadow, or background step | Whether elevation is a real axis |
| Text weight and size inside controls | The label type role |
| Icon size relative to its label | Icon size scale, tied to type roles |
| Spacing between stacked form fields | Form density |

**The recurring trap:** people send beautiful landing pages as references for a dense
internal tool. Landing pages and product screens follow different rules. Ask which surface
each reference represents, and if they only sent landing pages for a product build, say
so and ask for product screens too.

**If they have no references**, do not ask them to describe it. Show two or three concrete
treatments of the same component and let them pick: a squared button with a visible border,
a pill button with a solid fill, a soft-rectangle button with a subtle shadow. Picking
takes seconds; describing takes paragraphs and lands wrong. The style board's rounds do this
for you when it runs.

### 11. What to actually extract from the references

A moodboard is useless unless you know what to read from it. Do not describe the vibe.
Extract these, and state what you extracted so the user can correct you:

| Read this | Produces this decision |
|---|---|
| Corner radius language (sharp, soft, fully rounded) and whether actions and containers differ | Radius scale and its rules |
| Whitespace between and inside elements | Spacing scale coarseness, default density |
| Shadow usage vs borders vs background steps for separation | Whether elevation is a real axis or borders do the work |
| Type scale range and weight contrast | Number of type roles, whether weight or color carries emphasis |
| Neutral temperature (warm grey, cool grey, true neutral) | Neutral ramp construction, and whether it is safe for multi-brand |
| How much color appears, and on what | Whether brand color means interactive or is decorative |
| Border presence and weight | Border token count and whether meaningful/decorative split is needed |
| What has the most visual weight on a busy screen | What the system should optimize for |

That last row is the most useful question you can ask about any reference: **what is the
hero here, and what deliberately gets out of the way?** A system where the content grid
is the hero looks nothing like one where the chrome is, even with identical tokens.

### 12. Personality, as forced choices

If they cannot supply references, do not ask an open question. Offer opposed pairs and
ask them to pick a point between each. This takes a user thirty seconds and gives you
more than a paragraph of description would:

- Dense and information-rich  <->  airy and spacious
- Sharp corners  <->  fully rounded
- Flat, separated by borders  <->  layered, separated by shadow
- Restrained and neutral  <->  expressive and colorful
- Warm neutrals  <->  cool neutrals
- Serious and institutional  <->  friendly and approachable

Then state how each answer converts into a token decision, so the choices feel
consequential rather than decorative.

### 13. Motion: usability, delight, or both?

The cleanest framing, and the one to put to the user directly: **motion as usability**
(orienting, showing what changed, confirming) versus **motion as delight** (character,
celebration, brand expression). Every product needs the first. The second is a choice,
and it is expensive to add convincingly later.

Ask: *Should this feel utilitarian and quick, or expressive and characterful? Name a
product whose motion you like.*

Material 3's two motion schemes are a useful way to make the question concrete because
they are genuinely opposed:

- **Standard**: eases into final values, minimal bounce, functional. For utilitarian
  products.
- **Expressive**: overshoots final values to add bounce, used for hero moments and key
  interactions.

Carbon draws the same line as **productive** versus **expressive** easing, and ships
different cubic-bezier curves for each. Either way, the decision is one axis, and you
should get an answer rather than defaulting silently.

For most B2B, fintech, and internal products the honest answer is standard/productive
with a small number of deliberate expressive moments. Say that out loud rather than
quietly shipping flat motion, because "no motion" is itself a decision users feel.

### 14. Where is the product allowed to have personality, and where is it banned?

This is the delight question, and asking it as a **budget with exclusions** gets a far
better answer than "how playful should it be?"

Ask: *Where should this feel human or celebratory? And where must it stay completely
plain?*

Delight lives in a small number of predictable places: first-run and onboarding, empty
states, success and completion moments, and small micro-interaction feedback. The
exclusions matter more, and in a fintech or healthcare context they are not negotiable:

- Never on an error, a failure, or a decline.
- Never on anything involving someone's money, health, or legal standing going wrong.
- Never on a destructive confirmation.

Dan Saffer's framing is the right discipline here: microinteractions are "an exercise in
restraint, in doing as much as possible with as little as possible." A useful test before
adding any: **name the uncertainty this moment creates for the user.** If you cannot name
it, the interaction is decoration.

Second rule worth agreeing up front: **feedback should be proportional to stakes.** A
destructive action warrants more weight than a reversible one. Mismatches erode trust in
both directions, whether that is a subtle animation on a high-stakes action or an
intrusive one on a trivial click.

### 15. Brand assets, starting with the logo

**Note:** illustration style is a *separate question* from component styling (10a). Getting
an answer on one does not mean you have the other. Conflating them is exactly what caused
component styling to go unasked in a real run.

**Ask for the company logo explicitly, every time.** It is the one asset that is always
needed and almost never volunteered.

Ask: *Can you send your logo? SVG preferred. Do you have a horizontal lockup, a stacked
version, and a standalone mark or favicon? Is there a light-background and
dark-background version?*

Why it matters more than it sounds:

- It appears in the header, nav, empty states, loading screens, auth screens, and emails,
  which means several components depend on it before you have finished the token layer.
- The preview and Storybook both need it. A system reviewed without the logo gets reviewed
  as a generic kit rather than as their product, and stakeholders respond very differently
  to the two.
- It is a real constraint on the header: a wide horizontal lockup and a compact square mark
  produce different navigation layouts.
- **A logo that only exists in one color on one background will break in dark mode.** Find
  that out in discovery, not when the dark theme ships.
- The mark is often the honest source of the brand palette, and sometimes contradicts the
  hex someone quoted from memory.

If they have no logo yet, say so plainly and use a neutral placeholder wordmark, sized to
realistic lockup proportions so the layout does not have to change later.

While you are asking: *any other brand assets? Icon set, illustration library, photography
direction, brand guidelines PDF?*

Then the visual questions: *Do you have an illustration style or library? Photography,
illustration, 3D, or abstract? Is there an existing brand expression you must match?*

This matters because empty states, onboarding, and error pages all
need it, and if it is undecided each team invents their own. It is one of the fastest ways
a product starts looking like several products.

Also worth asking explicitly: **where is the brand allowed to be loud, and where should it
be invisible?** Most good products are visually quiet in the working surfaces and
expressive at the edges (onboarding, empty states, celebration). Getting that
boundary stated saves a lot of argument later.

### 16. Depth: borders or shadows?

Ask: *Should surfaces separate with borders and background steps, or with elevation and
shadow?*

Small question, large consequence. It decides whether elevation is a real token axis or a
near-empty one, and it is highly visible. It also interacts with dark mode, where shadows
barely register and lightness has to carry elevation instead.

If they cannot answer, infer it from their reference screenshots and state what you
inferred.

### 17. Sound and haptics

Only relevant for mobile or native. Ask whether either is in scope. Both are real design
system concerns with tokens of their own, and both are usually forgotten until an engineer
asks. If out of scope, say so explicitly so it is a decision rather than an oversight.

### 18. Typography

Ask: *Is there a brand typeface? Is it licensed for web and app use?*

Brand typefaces are frequently custom or licensed for print only, and
cannot legally ship in a product. Establish this in discovery, not after a type scale is
built on it. Have a substitute direction ready (a well-matched open-source face) and
confirm the fallback explicitly rather than silently substituting.

If there is a brand typeface, **ask for the font files now**, with what the licence allows (web,
app, sharing in a design file), so the style board is drawn in the real face
(`style-board.md`).

Also ask whether they need a separate display or numeric face. Finance, data, and
dashboard products often want tabular figures, which is a real typeface requirement, not
a preference.

---

## Write the visual philosophy down, in prose

The output of Part B is not just token values. It is **three to five sentences of visual
philosophy** that go into the system's own documentation and its agent-facing rules file.

This matters because mechanical rules alone produce generic output. Diana Wolosin's
distinction, from building a design-system MCP at Indeed, is the clearest framing: some
of what a system encodes is **correctness** (right component, spacing follows the rules),
which is mechanically checkable, and some is **judgment** (does this layout breathe, does
it feel like this specific product), which has to be reduced to something specific enough
for a model before it can be encoded at all. Token values encode the first. Only written
philosophy encodes the second.

Good philosophy statements are specific and falsifiable, and each one rules something
out. Shape them like these:

- "Brand color means interactive. If something is brand-colored, the user can act on it.
  Never use it as a passive background."
- "Pills for actions, soft rectangles for content. This is the strongest visual signature;
  getting it wrong makes the product look generic."
- "Separate with borders and background steps, not shadows. If you want a shadow, you
  probably want a raised surface plus a subtle border."
- "Type weight carries emphasis, not color. Secondary and tertiary text express hierarchy,
  not importance."
- "The content grid is the hero. Chrome gets out of the way and nothing decorative
  competes with it."

Bad ones are unfalsifiable: "clean, modern, and user-friendly" rules nothing out and
changes no decision.

Test each statement by asking: **could someone violate this?** If not, it is not a rule.

---

## Secondary questions, ask only if relevant

- **Dark mode required, or nice to have?** Design the semantic layer for it regardless.
  Only the authoring effort is optional.
- **Density modes needed?** Offer the options: *one density* (default for most products),
  *comfortable and compact* (the common pair in enterprise and data-heavy UI, `tokens.md`),
  or *something else*. Show the same list or table at each density so the user sees what
  changes: row height, control height, padding. Do not build the axis speculatively.
- **Data visualization?** If yes, it needs a separate palette with its own constraints.
  Ask early; it is regularly forgotten and then improvised per chart.
- **Existing analytics on component usage?** If yes, that is a better evidence base than
  an inventory. If no, plan to add it.

---

## Defaults to assume when you get no answer

Do not block on discovery. State the assumption and proceed.

| Unknown | Assume |
|---|---|
| Platform | Web only |
| Languages | One left-to-right language; `i18n.md` not loaded |
| Brands | Single brand |
| Accessibility bar | WCAG 2.2 AA, non-regulated |
| Dark mode | Required eventually, so semantic layer designed for it |
| Stack | React plus Tailwind, headless primitives underneath |
| Who writes code | Both humans and agents |
| Design tool | Leave open; ask again at the Foundations gate (`designer-library.md`) |
| Maintainers | One to two people, part-time, until proven otherwise |
| Token count target | 60-85 colour primitives (`color.md`) plus non-colour scales (`tokens.md`); 60-120 semantic |
| Visual direction | Restrained, border-separated, medium density. State this and ask for a reference to correct it. |
| Brand color role | Interactive only, never decorative fill |
| Typeface | System stack or a well-supported open-source face until told otherwise |

Always say which assumptions you made. A wrong assumption stated out loud gets corrected
in one line; a wrong assumption left silent gets discovered three weeks in.

---

## What not to ask

Asking too much is its own failure. These are decisions to make, not questions to pose:

- **"How many steps should the color ramp have?"** Decide: 10-12 with a per-step purpose.
- **"What should we name tokens?"** Decide: general to specific, semantic tier by
  purpose. Show the convention, do not negotiate it.
- **"Modal or Dialog?"** Decide from ARIA.
- **"Should we use a headless library?"** Yes, unless there is a stated constraint.
- **"Figma or code as source of truth?"** Decide: code or a neutral spec, with the design
  tool as a view onto it. *Which* design tool, Elyx or Figma, is theirs to choose (7a).
- **"Which components should we build?"** Derive from inventory plus prevalence data. Do
  not ask the user to list them from memory; that produces a wish list, not evidence.

The distinction: ask about **context you cannot observe** (constraints, org, funding,
platform, legal). Decide anything that is a matter of craft, and explain the reasoning.
A user who wanted to make every craft decision themselves would not be asking.

---

## Red flags to name explicitly when you hear them

| What they say | What to say back |
|---|---|
| "We want it to do everything Material does" | Scope to your inventory. A generic component list produces a generic product. |
| "Every team will contribute" | Contribution needs central capacity first, and most teams never contribute. |
| "We need it done in two weeks" | Scope to tokens plus 10-15 components, or it will be abandoned. |
| "Just copy [competitor]'s system" | Their tokens carry their bugs, including contrast failures. Harvest usage, do not clone. |
| "Design system first, then we will build products with it" | Backwards. Build the system from screens you are already shipping. |
| "We will add dark mode later" | Fine to author later, but the semantic layer must assume it now or you re-touch every state. |
| "Let's use AI to generate the whole system" | Generation is fine. The enforcement layer is what makes it hold, and that is deterministic. |

---

## Output of discovery

Before proceeding, write back a short statement the user can correct in one pass:

1. Product type(s) and how many products
2. Brand and platform scope
3. Who maintains it and at what capacity
4. Accessibility bar
5. Who and what writes the UI code
6. Fixed constraints you must design around
7. **Primary color, and whether it passes as an interactive foreground**
8. **The visual direction in one line, plus what you read from their references**, and
   which reference sources the style board will use (Mobbin, Pinterest, their own screens)
9. **Brand assets received or missing**, logo explicitly, with any dark-background gap flagged
10. **Component-level styling references received or missing**, and what you extracted from
    them (radius language, control sizing, border vs shadow, focus treatment)
11. Explicit assumptions you made for anything unanswered
12. What you are going to do first, and what you are deliberately not doing yet

If they gave you references, say what you extracted ("soft 12px radii, generous
whitespace, borders rather than shadows, cool neutrals"). That is the fastest way to find
out you read the moodboard the way they meant it, and it costs one sentence.

If the user corrects one line, you have saved weeks. This step costs one message.
