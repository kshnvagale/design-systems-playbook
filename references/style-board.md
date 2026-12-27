# Style board: the Direction gate

The first gate. Before a single token exists, the user and the agent agree on how the
product should look and feel, by reacting to real screens and components on a shared
canvas, not by describing them in chat.

```
discovery -> DIRECTION GATE (this file) -> Foundations gate -> Core gate -> System gate -> Templates gate
```

**Why it comes first.** Every later decision inherits from the visual direction: colour
ramps, radius, type, density, separation, motion. If the direction is wrong, every gate
after it is judging the wrong thing well. Settling it from two or three screenshots pasted
into chat is the weakest step in the old flow, and it is the one that most often produces
a correct, generic system.

**Why a board and not questions.** People react to things far more reliably than they
describe them. Picking one of three buttons takes seconds; describing a button takes a
paragraph that gets read wrong. `discovery.md` already says this for component styling;
the style board makes it the whole method for visual direction.

---

## The medium: one commentable artifact, on an infinite canvas

The board is **one Claude artifact for the whole engagement**: a pannable, zoomable canvas
where the agent posts references and options, and the user comments directly on the image
or component they mean, with the artifact's built-in comment tool.

- **One artifact, many rounds.** Each round is a new labelled section on the same canvas.
- **Archive a round once the next one is confirmed**, if the canvas is getting heavy. Save it as
  `design/archive/round-<n>.html`, and leave on the canvas its approved picks, its note and a link
  to the file. Reply to or resolve its open comments first: they lose their target.
- **Comments are the input.** "Like this button", "too busy", "this radius, that colour".
  A comment pinned to an image is unambiguous in a way a chat message about "the third one"
  is not. The agent reads the comment threads, replies in them, and posts the next round.
- **The agent summarises each round on the canvas** as a short note: what it read from the
  comments, as decisions ("pill buttons, filled primary, borderless inputs on a tinted
  surface"). The user confirms or corrects the note. Nothing moves on unconfirmed.
- **Silence is not a pick.** The note lists apart the values the agent proposed and nobody
  commented on, and asks for one yes to all of them or a named change. They go into the decisions
  table as `proposed`, and become `accepted` with that yes. A value the user chose is `picked`.
  The difference tells a later agent which looks someone cared about.
- **Keep a portable copy.** Save the final board as one self-contained HTML file in the
  system's repo (`design/style-board.html`) with the decisions note, so people outside
  Claude can open it and the record outlives the conversation. The starter packs a page and its
  images into one file: `node scripts/inline-html.mjs <board.html> design/style-board.html`.
- **Keep licensed fonts out of anything shared.** A font embedded in a page can be extracted by
  everyone who can open it: guests on the artifact, and everyone who can read the repo. The
  packing script leaves fonts out and lists them unless you pass `--fonts`. Embed one only when
  its licence allows that for these readers.

Where artifacts are not available, build the same canvas as a single HTML file and collect
feedback in chat, referring to each option by its label. The method matters more than the
tool.

## Sources: real screens first

**Real app screenshots go on the board before anything the agent drew.** Start with the user's own
product, then references. If you have neither, ask for them and wait for the answer: an agent-made
option shown first becomes the look everyone reacts to. Only when the user says there are none does
a round open with agent-made options, and the round's note says so. Ask in discovery which of
these they have:

| Source | How the agent uses it | Notes |
|---|---|---|
| **Mobbin** | Through Mobbin's MCP server, the agent searches real app screens and flows by pattern ("onboarding", "paywall", "settings") and platform | Paid plans only, in beta. The library holds 621,500+ screens and 142,200+ flows from shipped apps. Set it up before the board starts (below). |
| **Pinterest** | The user shares a board or pins; the agent places them on the canvas | Assume no programmatic access. Good for mood, illustration and expressive moments; weaker for dense product UI. |
| **Their own product** | Screens of what exists today, placed first, in a separate "what is" lane | Evidence, not aspiration. Never mix it with the reference lanes (`discovery.md`, question 10). |
| **Agent-made options** | Drawn after the real screens, to fill what they leave open: 3 or 4 concrete treatments | Always possible, so once the user has said there is no reference, a round is never blocked. |

**Setting up Mobbin.** It needs three things, and each one fails on its own:

1. **The connector.** In Claude, open Customize > Plugins > Discover, select Mobbin and click
   Add ([Mobbin's steps](https://docs.mobbin.com/mcp/clients/claude-desktop-web)). Any other
   MCP client takes the server address `https://api.mobbin.com/mcp`.
2. **A sign-in.** Mobbin opens a window to authorize access with the user's own account. There
   is no API key, and the free plan has no access.
3. **The hosts, in a cloud environment.** Allow `mobbin.com` and `api.mobbin.com`, and also
   `bytescale.mobbin.com`, which serves the images. Without that last one the search works
   and every picture fails to load.

**Collect the font files before the first round that shows type.** If the brand has its own
typeface, ask for the files and what the licence allows (`discovery.md`, question 18). A board
drawn in a fallback font has the wrong widths and weights, so its picks have to be judged again.

**References are for direction only.** Screens from other products are internal mood
material. Never ship them, trace them, or copy their assets or copy into the system.

## The rounds

Six rounds for a full system, in this order; a small scope takes fewer (below). Each shows **3 or 4 options side by side**, each labelled with a
letter and one line saying what it decides. One option is always the safe default. Where it
helps, add one example of what to avoid: people find the negative easier to name.

| Round | Shows | Decides |
|---|---|---|
| 1. **Whole screens** | Full screens from 3-4 distinct directions | Overall direction: density, how loud the brand is, what the hero of a screen is, neutral temperature |
| 2. **Actions and inputs** | Button, icon button, text field, select, checkbox and radio, switch, segmented control | Radius language, filled or outlined, control height, focus treatment, border or fill on inputs |
| 3. **Content** | Card, list row, badge and chip, avatar, alert or banner, toast, empty state | Separation (border, shadow or background step), content density, status colour use |
| 4. **Overlays and navigation** | Dialog, bottom sheet, menu, top bar, tab bar, tabs | Elevation, scrim, native chrome or branded (`native-design.md`) |
| 5. **Feedback and data** | Progress, skeleton, amount or number display, stepper | Numeric type, loading style, how data is emphasised |
| 6. **Expressive moments** | Success states, intros and onboarding, celebrations, story-driven arcs, moments that take a full or partial screen | Where the brand may be loud, the expressive motion personality, illustration style |

That is about 25 components, grouped so each round is judgeable in one sitting. One
component at a time is too slow; everything at once is too much to judge. Components not on
the board follow from the foundations and from these.

**Rounds 2 to 5 show each component on its own,** cut out of its screen and large enough to judge,
beside the screen it came from. A whole screen hides the radius, the weight and the spacing being
decided. Show it once per platform in scope, as it looks there: the same button on web, iOS and
Android.

**On native, show iOS and Android options separately wherever the chrome differs** (round 4
especially). Native chrome stays native; the board decides the content layer
(`native-design.md`).

### A small scope takes fewer rounds

For about ten components or fewer, or when adding to a system that already has a direction, run
two: **whole screens**, then **one round with every component in scope**. Add the expressive round
only if a moment is in scope. When a direction already exists, the first round only confirms it.

**Any round can be skipped with the user's yes**, when nothing in scope belongs to it or an earlier
answer already decided it. Offer it with the reason. A skipped round still leaves decisions behind,
so say where each comes from. Record every round in `design/direction.md`:

| Round | Status | Date | Decided by |
|---|---|---|---|
| Whole screens | approved | 2026-08-18 | Picks A and C |
| Actions, inputs and content | merged | 2026-08-19 | One round, 6 components in scope |
| Overlays and navigation | skipped | 2026-08-19 | None in scope |
| Expressive moments | skipped | 2026-08-19 | User: no moments in version 1; motion stays standard |

### After a round is approved, show it live

As soon as the user approves a round, the agent builds **that round's components in the
chosen style, on the same canvas, next to the references**: fully interactive, with rest,
pressed, focus, disabled, error and loading states, in light and dark. This is the moment
a pick stops being a picture and becomes something to press.

Label these **sketches, not the system.** They are built before tokens exist and are
thrown away. Their job is to confirm the pick; the Core gate rebuilds them properly on the
approved tokens.

### The expressive round

Round 6 settles what the rest of the board cannot: the moments where the product is allowed
to have personality. Typical candidates are first-run and onboarding, success and
completion, celebrations and milestones, and story-driven sequences that take over the
screen for a moment. Show each as a short, running motion sketch, not a still.

Hold it to the delight budget from discovery (`discovery.md`, question 14): never on an
error, a decline, a destructive confirmation, or anything about money, health or legal
standing going wrong. What survives becomes the **expressive motion tokens** and a small set
of **moment recipes** (`agent-context.md`), so an agent builds the next success screen in the
same voice instead of inventing one.

## What the gate produces

The Direction gate passes when the user approves the decisions note. It records:

1. **The visual philosophy**: three to five falsifiable sentences (`discovery.md`, "Write the
   visual philosophy down"). The board is now the evidence behind each sentence.
2. **A decisions table**: radius language, density, separation, neutral temperature, brand
   colour role, type direction, control sizing, focus treatment, motion personality,
   expressive budget. One line each, with the value, its status (`picked`, `accepted` or
   `proposed`) and the round it came from. No line may still say `proposed` when the gate passes.
3. **The approved picks**, linked to their place on the board, with a light and a dark capture of
   each in `design/picks/`, and a recording where it moves. Every later gate is compared with
   these (`preview.md`).
4. **What was rejected and why.** Rejections are as useful to a later agent as approvals.

Save it as `design/direction.md` in the system's repo, beside the exported board, and tick
it in `PROGRESS.md`. The Foundations gate turns this into tokens: the decisions table sets
the starting position of every control in the playground (`foundations-playground.md`).

## Rules

- **Never more than 4 options in a round.** More becomes browsing, not deciding.
- **Every option says what it decides**, in one line under it.
- **No round starts until the previous one is confirmed.** Later rounds build on earlier
  picks.
- **Two iterations per round, then decide.** If two rounds of comments have not converged,
  the agent proposes one option and asks for a yes or a named change.
- **Keep the canvas honest**: label references with their source and agent-made options as
  agent-made.
- **Every new round says what changed** since the last one, linked to the comments that
  caused it (`preview.md`, "Every round says what changed").

## Failure modes

- Running the board as a slideshow in chat. Comments lose their target and the record is
  gone when the conversation ends.
- Showing only whole screens. "I like this app" never decided a button radius; that is why
  rounds 2 to 5 exist.
- Opening a round with agent-made options while the user's own screens sit unasked for.
- Using marketing pages or Dribbble shots as references for a dense product UI without
  saying so. Ask which surface each reference represents (`discovery.md`, question 10a).
- Treating the live sketches as the system. They skip tokens; the Core gate exists to
  rebuild them properly.
- Dropping the expressive round without recording it, then improvising every success screen later.

## Sources

- Mobbin, "Mobbin Launches MCP Server, Giving AI Tools 621,500 Real App Screens to
  Reference", Business Wire, May 2026:
  https://www.businesswire.com/news/home/20260511053592/en/Mobbin-Launches-MCP-Server-Giving-AI-Tools-621500-Real-App-Screens-to-Reference
- Mobbin, "How to use Mobbin MCP": https://mobbin.com/blog/how-to-use-mobbin-mcp
- Mobbin, setup for Claude: https://docs.mobbin.com/mcp/clients/claude-desktop-web, and the
  server address and plans: https://mobbin.com/mcp.md
