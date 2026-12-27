# Accessibility testing: what automation cannot see

Automated checks are necessary and nowhere near sufficient. Deque measured its axe rules
against over 2,000 first-time audits (about 13,000 pages and nearly 300,000 issues) and found
automation covered **57% of issues by volume**
([Deque, March 2021](https://www.deque.com/blog/automated-testing-study-identifies-57-percent-of-digital-accessibility-issues)).
That is a vendor's number, counted in the way most favourable to automation. Even taken at
face value, more than four in ten issues reach users unless someone tests by hand.

A design system is where manual testing pays most. One pass on a shared Combobox protects
every screen that uses it, while a bug in it reaches all of them. So the system team owns
these passes, records them per component, and a component cannot reach `stable` without them.

Native components follow the test matrix in `native-design.md` (Accessibility on native).
This file covers web and the parts both share.

---

## The four layers

| Layer | Runs | Catches | Does not catch |
|---|---|---|---|
| **1. By construction** | Always | Contrast through the bindings (B3), paired foreground/background tokens, focus and pressed states required (B2), headless primitives for complex widgets (`components.md`) | Anything about behavior |
| **2. Automated** | Every commit, in `verify` | axe-core in Storybook (`@storybook/addon-a11y`) or Playwright, `eslint-plugin-jsx-a11y`, the semantic heading audit (`build-architecture.md`) | Whether the experience makes sense; most keyboard and announcement bugs |
| **3. Scripted keyboard** | Every commit, as Playwright tests | The keyboard model per the APG pattern: Tab order, Enter and Space, arrows, Escape, focus return | What a screen reader says |
| **4. Manual assistive technology** | Before `beta` → `stable`, on every major, and yearly | Announcements, reading order, mode switching, zoom and reflow, forced colors, speech input | Nothing in this table; this is the floor |

---

## Before building: pick the pattern

For every interactive component, name the WAI-ARIA Authoring Practices Guide pattern it
follows and record its URL in the registry entry (`a11y.pattern`). The APG gives "more than
30 common user interface patterns", each with its purpose, **keyboard interaction model** and
accessibility semantics ([APG](https://www.w3.org/WAI/ARIA/apg/about/introduction)). Its
examples teach; the APG says its objectives "do not include providing a comprehensive design
system or production-ready code". Use the pattern, not the example code.

Write the keyboard model into the spec file's Accessibility section as a table (key, what
happens) before the component is built. That table is what layer 3 tests and layer 4 checks.

---

## Layer 3: the keyboard script, as tests

Every interactive component gets a Playwright test file that drives the keyboard only:

1. **Reach it.** Tab reaches it once, in visual order; Shift+Tab leaves it backwards.
2. **See it.** Exactly one focus ring is visible (`focus-visible`) and not hidden behind sticky
   headers or sheets (WCAG 2.2 [Focus Not Obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum)).
3. **Use it.** Every key in the spec's keyboard table does what the table says. Enter and
   Space on buttons; arrows inside composites (tabs, radio groups, menus, listboxes) with one
   Tab stop for the whole group.
4. **Leave it.** Escape closes overlays. Focus returns to the element that opened them.
   No trap: Tab always moves on.
5. **Disabled means skipped or announced**, decided per component and written in the spec.

These run in `verify` with the other tests. An agent adding a component writes them from the
spec table, so they are part of the definition of done in `handoff.md`.

**Runnable in `starter/`.** `a11y/check-a11y.mjs` runs layers 2 and 3 together: axe-core with
the WCAG 2.0, 2.1 and 2.2 A and AA rules, then the component's keyboard script, in every
shipped theme. The script is data, `specs/<id>.keyboard.json`, one step per key press with
what must hold after it (focus, activation, a visible ring), so an agent writes it from the
spec's keyboard table instead of writing test code. The example Button's script follows the
[APG Button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/), and the Dialog's the
[APG modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/): focus moves
in on open, never reaches the page behind, and returns to the opener on Escape. Its tests prove each
check fails: a label that loses contrast in dark only, a `div` posing as a button, a removed
focus ring, a dialog opened without `showModal()`.

What the checks insist on, because each gap has let a bad component pass:

- **The page shows the real component.** The page is `preview/<id>.tsx`, which imports it. Once
  `src/components/<id>/` exists, a page that does not import it fails: a handwritten copy passes
  whatever the component does.
- **Text over a gradient or an image is measured.** axe-core
  [cannot determine that background](https://github.com/dequelabs/axe-core/blob/develop/lib/checks/color/color-contrast.json)
  and reports the text as incomplete, not as a violation, which is easy to miss. The starter reads the pixels actually drawn
  behind the text and compares against the worst one.
- **Colors are read after every transition has finished.** A color caught halfway through a fade
  fails at random.
- **The preview people approve is checked too.** `design/preview.html` gets the automated checks
  in every shipped theme.

**A status message only a screen reader needs** ("Saving", "3 results") goes in an element with
the generated class `.ds-visually-hidden` (`build/web/utilities.css`) and `role="status"`. Never
use `display: none` for it, which hides it from screen readers as well.

Android has its own checker, which runs in JVM tests: `native-build.md`, "Snapshot and
accessibility tests".

Composite widgets (tabs, menus, listboxes) add arrow-key and Escape steps the same way.

---

## Layer 4: the assistive technology matrix

Test with the combinations people actually use. WebAIM's tenth screen reader survey
(December 2023 to January 2024, 1,539 responses, not a controlled sample) found primary
desktop screen readers to be JAWS 40.5%, NVDA 37.7% and VoiceOver 9.7%. The most common
pairings were JAWS with Chrome (24.7%), NVDA with Chrome (21.3%), JAWS with Edge (11.4%),
NVDA with Firefox (10.0%) and VoiceOver with Safari (7.0%). On mobile, 70.6% use VoiceOver on
iOS and 34.7% TalkBack
([WebAIM Survey #10](https://webaim.org/projects/screenreadersurvey10/)).

GOV.UK requires this set before public beta
([Testing with assistive technologies](https://www.gov.uk/service-manual/technology/testing-with-assistive-technologies)),
and it is the right full matrix for a design system:

| Assistive technology | With |
|---|---|
| JAWS (2019 or later) | Chrome or Edge |
| NVDA | Chrome, Firefox or Edge |
| VoiceOver on iOS | Safari |
| TalkBack | Chrome |
| Windows Magnifier or Apple Zoom | Any browser |
| Dragon (speech recognition) | Chrome |

**What `stable` requires** (enforced by the registry gate R4 in `starter/`): a keyboard pass,
one desktop screen reader pass (NVDA or JAWS) and one mobile pass (VoiceOver iOS or TalkBack),
none failed and none older than 12 months. Run the full matrix before 1.0 and before each
major. This is a deliberate floor for a team without an accessibility specialist; raise it,
never lower it.

### The checks in each pass

| Check | How | WCAG 2.2 |
|---|---|---|
| Name, role, state, value announced | Tab and arrow onto it in browse and focus mode; toggle it | 4.1.2 |
| Visible label is in the accessible name | Speak the label with Dragon or Voice Control | [2.5.3 Label in Name](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name) |
| Changes are announced | Errors, loading, toasts, counts: listen for a live region | 4.1.3 |
| Reading order matches visual order | Swipe through on mobile; read all on desktop | 1.3.2 |
| Text resize to 200% | Browser text-only zoom | [1.4.4](https://www.w3.org/WAI/WCAG22/Understanding/resize-text) |
| Reflow at 320 CSS px (400% zoom) | No horizontal scroll, nothing clipped | [1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow) |
| Text spacing override | Apply the 1.4.12 spacing bookmarklet; nothing overlaps | [1.4.12](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing) |
| Forced colors | Windows High Contrast; borders and focus still visible (`@media (forced-colors: active)`) | 1.4.11 |
| Target size | 24 by 24 CSS px minimum, or spacing | [2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum) |

### Record it

Each pass goes into the registry entry, so docs, the parity matrix and the gate read one
place:

```json
"a11y": {
  "role": { "web": "button" },
  "pattern": "https://www.w3.org/WAI/ARIA/apg/patterns/button/",
  "tested": [
    { "at": "keyboard", "with": "Chrome 131", "date": "2026-12-01", "result": "pass" },
    { "at": "NVDA", "with": "Firefox 133", "date": "2026-12-01", "result": "pass" },
    { "at": "VoiceOver iOS", "with": "Safari iOS 19", "date": "2026-12-01", "result": "pass-with-issues",
      "issues": ["Loading state announced twice; tracked in DS-412"] }
  ]
}
```

The component docs page shows this table, so product teams know what was tested and when.

---

## Who tests, and with whom

- **The system team runs layer 4**, not each product team. Rotate it inside the support
  rotation (`maintenance.md`) so the skill does not live in one person.
- **Agents can run layers 1 to 3 and cannot run layer 4.** No agent should mark a manual pass;
  the R4 gate trusts the record, so the record must come from a person.
- **Test with disabled people** on composed flows at least once a year. GOV.UK's
  accessibility team gives the reasons in
  [Why accessibility testing with real users is so important](https://accessibility.blog.gov.uk/2018/03/20/why-accessibility-testing-with-real-users-is-so-important/).
  Component passes do not replace this; a flow can fail with every component passing.

---

## Failure modes

- Treating a green axe run as "accessible". It is the 57% at best.
- Testing only VoiceOver on a Mac because it is the one on the desk. It is under 10% of
  primary desktop use in the WebAIM survey.
- A keyboard model invented per component instead of taken from the APG, so two composites
  in one system disagree on arrow keys.
- Passes recorded in a spreadsheet nobody reads, instead of the registry the gate reads.
- Marking a component `stable` because its stories pass, with no manual pass on record.

## Contested

- **How much of the matrix a small team can afford.** GOV.UK's list is for public services
  with a legal duty. The `stable` floor above is a judgment call: keyboard plus one desktop
  and one mobile screen reader catches the common failures at a cost a two-person team can
  carry.
- **Automation's real share.** Deque's 57% counts issues by volume; criteria-based counts
  are lower. Both agree the remainder needs a person.

## Items to re-verify

- WebAIM publishes a new screen reader survey every one to two years; update the shares.
- GOV.UK revises its required combinations; check the list before a 1.0.
