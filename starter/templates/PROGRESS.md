# {{NAME}} design system: progress

The build's state file. Only the lead writes it. `npm run progress:check` reads the Gates table,
the `Core components` line and the Component groups table, so keep their format.

The tokens, Button and Dialog in this repo are the starter's example. Replace the values at the
Foundations gate and review both components at the Core gate; they are not approved.

## Gates

Status: `not started`, `in review`, `changes requested`, `passed` (needs a date and a preview
link), or `skipped` (Templates only). A gate counts for other threads once this file is merged.

| Gate | Status | Approved | Preview |
|---|---|---|---|
| Direction | not started | | |
| Foundations | not started | | |
| Core | not started | | |
| System | not started | | |
| Templates | not started | | |

Core components: none yet

## Component groups

Every other component, by registry name, in the group whose preview was approved. The first group
is the one the System gate approves. Statuses are the same as above; a component is built only once
its group has `passed` here.

| Group | Components | Status | Approved | Preview |
|---|---|---|---|---|

## Decisions

One line per decision a later session must not reopen.

| Date | Gate | Decision |
|---|---|---|

## Real screens

Two or three real product screens, mapped before the component list is final and rebuilt at the
Core gate. One line per element that no component covers yet, and what was decided.

| Screen | Element | Component | Gap |
|---|---|---|---|

## Build

Nothing yet. Add a checkbox per component once the inventory is settled, starting with its registry
name: `- [x] Button  variants: 4  states: 6  a11y: pass`. If designers get a library
(`system.designTool` in the registry), a ticked line also says `design: yes`, or `design: no` until
its version is in that library.

## Open gaps

None yet.
