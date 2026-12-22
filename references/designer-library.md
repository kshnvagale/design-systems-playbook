# The designer library: Elyx or Figma

Designers need the same system in the tool they draw in. This file covers helping the user
choose **Elyx or Figma**, then growing the library from the code, component by component, in
the one they picked.

**The rule that holds for both: the library is generated from the code, never the reverse.**
`tokens.json`, the bindings files and the registry stay the source of truth. A value changed
only in the design tool is drift, whichever tool it is.

## When: tokens first, then component by component

| Moment | What goes into the design tool |
|---|---|
| Foundations gate passed | The tokens, in every theme and brand. This is when the choice is needed; ask again if discovery left it open. |
| Each component's code approved and merged | That component's version, as part of its definition of done (`handoff.md`) |
| A token or merged component changes | The affected entries, regenerated with the change |

**Why not one pass at the end:** designers would wait for the whole build, and problems such as
a prop that makes no sense in a menu would surface after every component repeats them. **Why not
before the code merges:** the library would copy something still moving. This order is judgment,
not a measured result.

**Who writes it: the orchestrator,** in either tool, after each batch merges. A Figma library is
one shared file, and an Elyx entry needs shared files such as `elyx.json`. In a Claude Code
Project that is the lead thread, at batch close (`projects.md`).

**Who asks.** Discovery asks first (`discovery.md`, 7a). If the answer was "not sure yet", whoever
closes the Foundations gate asks again.

---

## The choice belongs to the user

Ask once, with the trade-offs below. Do not pick silently.

| | Elyx | Figma |
|---|---|---|
| Where the library lives | Plain-text `.elyx` files in the Git repo, next to the code ([format](https://elyx.design/docs/get-started/what-is-elyx)) | A Figma library file, outside the repo |
| Web components | The real React components [render on the canvas](https://elyx.design/docs/design-system/code-components); nothing is redrawn | Redrawn as Figma components, linked to code with [Code Connect](https://help.figma.com/hc/en-us/articles/23920389749655-Code-Connect) |
| iOS and Android components | Drawn: only React components render as code | Drawn |
| Light, dark and brand | [Contexts](https://elyx.design/docs/design-system/contexts): `appearance` and `brand` axes | [Variable modes](https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables), with a cap per plan (`tokens.md`) |
| How designers propose a change | Branch, commit, [pull request](https://elyx.design/docs/version-control/branches-and-pull-requests), visual review | Edit the file; [branching](https://help.figma.com/hc/en-us/articles/360040328273-Figma-plans-and-features) needs Organization or Enterprise |
| Live co-editing | None found in its docs; collaboration is through Git | Yes |
| Sharing with people outside the tool | [Snapshot links](https://elyx.design/docs/pro/sharing-designs) on Pro: view only, open to anyone holding the link | File links and comments |
| Cost | Editor and CLI free; share links and comments [need Pro](https://elyx.design/docs/pro/accounts-and-pro) | Libraries and modes need a paid plan |
| Machine | Mac with Apple silicon and macOS 26, Windows x64, or Linux ([setup](https://elyx.design/docs/get-started/setting-up-elyx)) | Browser or desktop app |
| Maturity | [1.0 on 17 December 2026](https://9to5mac.com/2026/12/17/elyx-for-mac-sketch-creators/) | The most-used design tool in 2026 (`ai-agents.md`) |

**Recommend Elyx when** the product is web and React, the designers are willing to work in
branches and pull requests, and the team accepts a very new tool.

**Recommend Figma when** designers co-edit live, many people outside design review files, the
product is mostly native, or existing Figma files have to keep working.

These recommendations are judgment drawn from the table, not measured results.

**Unsure?** Trial Elyx with the tokens and Button and one designer before committing. Trying
it is cheap because the library is generated. **Do not maintain both as a default:** two
libraries are two things to keep in step. If a migration needs both for a while, name the one
designers should use and set an end date for the other.

Record the choice in the Decisions table of `PROGRESS.md`, and set `system.designTool` to
`"elyx"` or `"figma"` in `registry/registry.json`. From then on the starter's token build writes
that tool's token files, and the drift gate and the progress check cover them.

---

## Path A: Elyx

### 1. Generate the token files

With `system.designTool` set to `"elyx"`, `npm run tokens:build` writes `build/elyx/tokens/` from
the same resolved tokens as the CSS, Swift and Kotlin outputs. The Elyx token docs describe no DTCG
import, so generate the files rather than looking for an import step.

- One file per type in a `tokens/` directory, which Elyx
  [recognizes by default](https://elyx.design/docs/design-system/tokens). Token groups cannot
  nest, so a dot path becomes one hyphenated name: `color.background.accent.hover` is
  `background-accent-hover` in the `colors` group. This is the CSS casing from `naming.md`
  without the category.
- Elyx tokens are colors, numbers, images and text. Shadows, type roles and motion are not
  among the listed types. Text styles are
  [text layers saved as components](https://elyx.design/docs/design-system/text-styles), so
  generate one per type role.
- The base file holds light; the sibling `colors.dark.elyx` holds only the values that differ.
  **The sibling does nothing until the base file imports it and names its group in
  `@variants(...)`.** Without that line dark mode shows the light values, with no error.
  Name the axis `appearance`, not `theme`: tools give that name
  [special handling](https://elyx.design/docs/design-system/contexts). Brands use the `brand`
  axis the same way.
- **Sizes that differ per platform go on a context of your own,** `platform`, built the same way
  (`lengths.android.elyx`). One file then serves iOS and Android: whoever views it picks the
  platform, and the base file shows the first platform in `system.platforms`.
- `component` and `shape` are taken as property names, so no token can have either name.

```elyx
// tokens/colors.elyx, generated, do not edit
import "./colors.dark.elyx" as dark

@variants(dark.colors-dark)
export colors = tokens {
  background-accent: #1F5FE0,
  text-on-accent: #FFFFFF
}
```

```elyx
// tokens/colors.dark.elyx, generated, do not edit
import "./colors.elyx" as base

@context(appearance=dark)
file {}

export colors-dark = tokens : base.colors {
  background-accent: #5C8DF0
}
```

Mark every file generated, and add the output to the token drift gate, so a hand edit fails CI
like an edited `tokens.css` would. **The Elyx app can save over a generated file** when someone
edits a token or a layer that comes from it. Tell designers which folders are generated, and undo
such a change by rebuilding, not by merging it.

### 2. Put the real web components on the canvas

- Once, with the first component: point the `code` settings in `elyx.json` at the component
  package, so designers see the library and not every React file in the repo. Later components
  in that package need only a check on the canvas and any adapter.
- Set the root component in `package.json`, and **name its export**:
  `"elyx": { "root": "./elyx/root.tsx#Root" }`. Without the name, Elyx looks for a default export.
  The root wraps every instance and receives `contexts`; use it to load the token CSS and set the
  theme and brand attributes.
- Props with fixed values become menus, so the intent-named props from `naming.md` are what
  designers choose from. Give props that take objects or functions an adapter with sample data.
- **Give every optional text prop an explicit empty value on the canvas.** Elyx fills an unset text
  prop with sample words, so an unset `error` makes a healthy text field look broken.
- **Check the styling method first.** Plain CSS and CSS modules work. Tailwind, Sass, PostCSS
  and StyleX must be compiled beforehand. styled-components and Emotion's `css` prop do not
  render.
- **Two selector and font limits, in Elyx 1.0.3.** `:where(.parent) :where(.child)` reaches only
  direct children, so write `:where(.parent .child)`. The starter's generated CSS is not
  affected. `font-variation-settings` is ignored, so a variable font's width or optical size does
  not show in React components.

The canvas shows a component's **first frame**: no motion, timers or network, and no fonts
loaded from the web. Motion and loading behavior are still judged in Storybook
([limits](https://elyx.design/docs/design-system/code-components)).

### 3. Draw the native components

SwiftUI and Compose components have to be drawn as Elyx components, bound to the generated
tokens and built from the bindings files. An Elyx
[variant](https://elyx.design/docs/design-system/variants) is a named version that stores its
differences from a base; there is no property matrix. Name each one from the code options in a
fixed order (`primary-md-pressed`) and generate only the combinations the bindings declare.
The native snapshot gallery stays the reference for how they really look.

Three traps, each seen in Elyx 1.0.3, and none of them reported as an error:

- Text with no `fill` is invisible.
- A token inside `transform` hides the whole layer. Write the number out.
- **A platform switch changes only the outermost item.** A screen that places another file, such as
  a phone frame with an Android variant, does not switch the parts inside the placed copy. Make the
  parts that differ variants of the item the designer actually places.

### 4. Share it with product repos

A product repo adds the system as a [Git dependency](https://elyx.design/docs/projects/sharing-across-projects)
pinned to a tag or version range. List the public files under **Shared with other projects**
first, because nothing is shared by default. Commit `elyx.lock`, ignore `elyx_deps/`, and move
versions with the release (`maintenance.md`).

### 5. Gate it in CI

- `elyx diagnostics` exits non-zero when it finds a problem, so it can block a pull request.
  **It is not enough alone.** It passes when a React component crashes and when a layer vanishes.
- `elyx render` writes a PNG for a given context. Render every component in every context and look
  for two things: a warning in the output, because **the command exits 0 even when a component
  crashed**, and a difference from the last approved image or the snapshot gallery.
- **Install the brand fonts on the CI machine first.** Diagnostics fail when a font in the files is
  not installed, which is the normal state of a GitHub runner. If the licence does not allow the
  font there, run diagnostics on a machine that has it.
- The [CLI](https://elyx.design/docs/ai/elyx-cli) installs from npm as `@elyx-design/cli` and
  needs Node 24 or later. Alpine images are not supported. `elyx man` prints the format
  reference offline, which helps in a cloud environment where `elyx.design` is not an allowed host.
- **Opening a file with code components runs their code**, in the app and in the CLI. Open
  only repos you trust, and give the CI job no secrets on pull requests from forks.

### 6. Teach designers the Git part

Budget for this: it is the real change for them. Agree on one branch per change, small files,
and who merges. Elyx opens [pull requests on GitHub](https://elyx.design/docs/version-control/branches-and-pull-requests);
its docs name no other host. Designers review changes
[visually](https://elyx.design/docs/version-control/reviewing-changes), and a change to a
generated file is sent back as a request to change the source.

---

## Path B: Figma

1. **Variables from the build.** Figma [imports DTCG JSON](https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables),
   one file per mode: colors, `px` dimensions, single font families, durations in seconds,
   numbers and strings. With `system.designTool` set to `"figma"`, `npm run tokens:build` writes one
   such file per resolver context to `build/figma/`, with resolved values rather than aliases. The
   Variables REST API
   automates this on Enterprise only. Everyone else imports by hand after the Foundations gate
   and after each token change, or lets an agent write through the MCP server. Mode caps are in `tokens.md`.
2. **Styles for the rest.** Type roles become text styles and elevation becomes effect styles.
   Names and code syntax follow `naming.md`.
3. **Components from the bindings files.** One component set per component, with variant
   properties spelled exactly as the code props, and every fill, stroke, radius and gap bound
   to a variable. An agent can do the drawing through Figma's
   [MCP server](https://developers.figma.com/docs/figma-mcp-server/), which creates components,
   variables and auto layout; it needs the remote server and a Full seat to write outside
   drafts. Add each batch of 3 to 5 once its code has merged, and compare each component with
   its Storybook story or native snapshot.
4. **Code Connect** each web component, so Dev Mode and agents get the real import. It needs a
   paid plan and a Full or Dev seat. Native and multi-platform limits are in `native-build.md`.
5. **Publish** after each batch during the build. After launch, publish with the code release
   and put its version number in the description.
6. **Check drift:** gate D2 in `token-bindings.md`, and library analytics in `maintenance.md`.

---

## Moving from Figma to Elyx

Elyx [imports a local `.fig` file](https://elyx.design/docs/get-started/importing-from-figma),
but for a design system the import is a reference, not the library. Only the first mode of each
variable arrives, only color variables stay bound to layers, and each variant becomes a
separate component. Generate the library from code as in Path A, and import only the product
screens designers still need. The page describes no export back to Figma, so treat the move as
one-way.

## Done when

- [ ] The choice, its reason and its owner are in `PROGRESS.md`.
- [ ] Tokens in the tool equal a clean rebuild, in every theme and brand.
- [ ] Every registry component for each platform in scope is in the library, with code prop names.
- [ ] A drift check has been seen to fail on a hand-edited value.
- [ ] A designer who did not build it has made one screen using only the library.

## Items to re-verify

- **Elyx was tested with its command line tool, version 1.0.3, on 22 December 2026:** the token
  files, contexts, the root component, diagnostics, rendering and every trap above except the app
  saving over generated files, which came from one trial build. The rest of what is said about the
  app comes from its documentation.
- **The Figma token files follow Figma's documented import format and have not been imported into
  Figma yet.** Import one theme first and compare a few values.
- Elyx token types, code component limits, supported Git hosts, and what needs Pro.
- Figma's import types, seat rules for MCP writes, and plan limits.
