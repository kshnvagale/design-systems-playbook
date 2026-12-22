# Maintain: after launch

The build phases end at v1. This file covers what comes after: how the system changes
without breaking its adopters, how drift is caught before it spreads, and how support and
contribution run day to day. `governance.md` explains why these things matter (team model,
adoption, coverage, why systems die). This file is the mechanisms.

**When to read it.** After v1 ships, or when a team asks how to version, deprecate, migrate,
measure drift or run support. It is not a v1 gate. Two pieces start earlier because they are
cheap and v1 already needs them: the lint rules from the Enforcement phase, and the coverage
instrumentation in the v1 definition of done. Everything below builds on those.

Researched December 2026. Tool names and plan limits change; see "Items to re-verify".

---

## 1. Every breaking change ships with its migration

A deprecation note asks every adopter to do the same work by hand. Mature systems ship the
work instead.

- **Atlassian** puts deprecation and migration into one ESLint plugin.
  Deprecation rules are in the recommended config: `no-deprecated-imports` autofixes,
  `no-deprecated-design-token-usage` offers a suggestion. Migration rules (moving off Emotion
  and styled-components, the Lozenge/Badge/Tag labelling migration) ship **off by default**,
  and teams turn them on one phase at a time. `use-heading` and `use-primitives-text` rewrite
  raw elements into system components.
  ([README](https://unpkg.com/@atlaskit/eslint-plugin-design-system@16.13.6/README.md))
- **Shopify Polaris** shipped `@shopify/polaris-migrator`, "codemod transformations to help
  upgrade your Polaris codebase", next to `@shopify/stylelint-polaris`, rules that "promote
  Polaris Design System adoption and coverage".
  ([migrator](https://github.com/Shopify/polaris/tree/main/polaris-migrator),
  [stylelint](https://github.com/Shopify/polaris/tree/main/stylelint-polaris))

**The rule.** A pull request that deprecates a token, prop or component contains:

1. **A lint rule** that flags the old usage. It lands as `warn` and becomes `error` in the
   release that removes the old API.
2. **A codemod** for anything mechanical (a rename, a prop move, a token swap). Only
   changes that need judgment are left to people.
3. **The alias** that keeps the old name working until removal (`governance.md`, change
   management).
4. **A changelog entry** with before and after code (section 2).

Ship multi-step migrations as rules that are off by default, so each team turns on one phase
when it is ready, and the system team can count who has.

**Native.** Android: `@Deprecated` with `ReplaceWith` so the IDE fixes call sites
(`native-build.md` rule 10), plus a custom lint check in `:ds-lint`, which reaches consumers
through `lintPublish`. iOS: `@available(*, deprecated, renamed:)` gives a compiler warning and
a fix-it; add a custom SwiftLint rule for token usage the compiler cannot see.

## 2. A versioning policy that covers visual change

Semver tells adopters when the *API* breaks. A design system can also break them with no API
change at all. Nathan Curtis, from his work on the Morningstar system
([Visual Breaking Change in Design Systems](https://medium.com/p/1e9109fac9c4)):

- Removing `margin-bottom` from form controls collapsed the spacing in 38 adopter forms.
- Bolding tab labels made adopters' tabs wrap.
- Darkening an interactive blue made a Ghost button fail contrast on an adopter's background.

His test: a change contained inside the component's own box (padding inside a Menu) is not
breaking. A change that can alter an adopter's contrast or layout is, so hold it for a major.
The structural lesson: avoid margins outside a component's boundary, because they make every
spacing change a layout change for someone else.

Write the policy down before 1.0. A starting table:

| Change | Release |
|---|---|
| Bug fix that restores documented behavior | patch |
| New component, prop, variant or token | minor |
| Visual change contained inside the component (internal padding, icon swap, radius) | minor |
| Token value change that keeps every pairing passing the contrast audit | minor |
| Prop or token renamed or removed (after its alias window) | major |
| Changed default variant, size or behavior | major |
| Change to size, spacing or text metrics that can reflow an adopter's layout | major |
| Change that can make an adopter's foreground/background pair fail contrast | major |

**Changelogs are written for consumers.** Adobe Spectrum Web Components writes one changeset
per user-facing change, labelled Added, Changed, Deprecated, Removed or Fixed. It names the
component, says what changed and why, and gives before and after code for breaking changes
([writing changesets](https://opensource.adobe.com/spectrum-web-components/guides/writing-changesets/)).
On web, Changesets in the repo does this. On native, the same entries go into the release
notes on the app train (`native-build.md`).

## 3. Lifecycle stages with entry criteria

Use the registry's `status` values (`native-build.md`, parity matrix), so docs, the parity
matrix and lint all read one field. The values after launch:

| Status | Means | Enter when |
|---|---|---|
| `beta` | Usable, API may still change in a minor | It meets GOV.UK's proposal tests (below) and has a story or preview per variant and state |
| `stable` | Long-term support; breaking changes only in a major, with a migration | It meets GOV.UK's publication tests, passes the a11y gate including recorded keyboard and screen reader passes (`accessibility.md`), and has a docs page |
| `deprecated` | Still works, being removed | The replacement exists, the docs say what to use instead, **and consumers see a warning** |
| removed | Gone | The deprecation window is over and usage instrumentation shows no consumer left |

- **Primer** (GitHub) runs Experimental → Ready → Deprecated. Ready means long-term support,
  with breaking changes only in a major release with a migration path. A deprecation must be
  documented with its alternative, and consumers get a warning when they use it.
  ([Component status](https://primer.style/guides/component-lifecycle)) Primer publishes no
  numeric thresholds.
- **GOV.UK** tests a proposal for being **Useful** and **Unique**, and a finished component,
  before publication, for being **Usable**, **Consistent** and **Versatile**.
  ([Contribution criteria](https://design-system.service.gov.uk/community/contribution-criteria))

The warning is what makes a deprecation real. Web: the lint rule from section 1 plus a
dev-only console warning. iOS and Android: the compiler deprecation, which every build shows.

## 4. Catch drift at three layers

Drift is any gap between the system and what ships: raw values, overrides, detached design
components, old versions. Catch it at three layers and put them on one dashboard.

**Webflow's Spring system** is the clearest published example of all three
([Observability tooling for design systems](https://webflow.com/blog/design-system-observability)):

- **On every pull request, changed lines only.** "DS Watch", a GitHub Action, flags hard-coded
  colors instead of tokens and style overrides in the lines a PR changed. Violations are
  logged, and a design-system engineer reviews them daily and follows up with the author.
- **Scheduled scans of main.** Static analysis (jscodeshift) runs several times a day and
  feeds an adoption dashboard. Spring adoption in Webflow's Designer went from 0% to 64.08%
  over three years.
- **Per-component prop dashboards.** Which props and values each component is used with.
  Example: 32 Buttons passed the default `solid` variant explicitly, so they could be cleaned up.
- **At runtime.** An in-app inspector outlines each piece of UI by origin (Spring, legacy,
  override), and sends snapshots as a second adoption measure.

The layers, mapped to this playbook:

| Layer | What runs | Where it is described |
|---|---|---|
| At the edit | Agent hooks running the CI linters | `agent-hooks.md` |
| At the pull request | CI lint (blocks), plus a **diff-only** drift report with a human triage loop | Here |
| Scheduled | Coverage (`governance.md`), prop usage (react-scanner or equivalent), **which system version each app is on** | Here, `governance.md` |
| Runtime | Coverage overlay (Blade's extension, Uber's Base Counter on native) | `governance.md`, `native-build.md` |
| Design files | Figma: insertions and detachments per component, token parity between variables and `tokens.json`. Elyx: drift gate and `elyx diagnostics` on every pull request | Here, `designer-library.md` |

**Why diff-only.** A check on the changed lines does not block a team on legacy debt it did
not write, so it can be strict from day one. Legacy debt is tracked by the scheduled scan.

**Version skew.** `governance.md` names a token package that has fallen behind the component
package as a common cause of visual drift. Record each consuming app's installed system
version in the scheduled scan (from the lockfile on web, the resolved package version on
native) and show it beside coverage. This is a judgment: no published primary source
describes how teams measure it.

**Design files.** On Elyx the files are in the repo, so the pull request checks cover them. On
Figma, Library Analytics reports insertions and detachments per component,
style and variable, by team, on Organization and Enterprise plans; the REST API for it is
Enterprise-only (`library_analytics:read`)
([help](https://help.figma.com/hc/en-us/articles/360039238353-Track-library-and-component-usage),
[API](https://developers.figma.com/docs/rest-api/library-analytics-endpoints)). It gives raw
counts, so compute the detach rate yourself. Read it as a question, not a failure: Figma notes
a high detach count "isn't always negative", and athenahealth reads detaches as a possible
bug, an enhancement request or an unexpected combination
([Design systems 104](https://www.figma.com/blog/design-systems-104-making-metrics-matter/)).
For token parity, Figma's example GitHub Actions sync Variables to token JSON and back
through pull requests; they need a full seat in a Figma Enterprise org
([example](https://github.com/figma/variables-github-action-example)). `tokens.json` stays the
source of truth (`tokens.md`); the sync opens a PR, it never writes to main.

## 5. Run support as a rotation

ServiceTitan's Anvil team puts **two people on a weekly on-call** for the
`#ask-designsystem` Slack channel and office hours (several bookable slots a week). Each quarter
it assigns design technologists to product workflow groups. It ranks work by "Impact to the
user", "Impact across multiple product teams" and "Repeated support requests"
([How we work](https://anvil.servicetitan.com/docs/resources/playbook/how-we-work)).

- A rotation gives the rest of the team focus time, and spreads knowledge of how the system
  is really used.
- Tag every support question by component and type (bug, missing variant, how-to, request).
  A question asked three times is a docs gap or a missing feature: put it on the backlog.
- Office hours are already in `governance.md` (Blade). The rotation is who staffs them.

## 6. Lead contribution with priorities

GOV.UK changed its contribution model in 2023. Instead of waiting for teams to submit
proposals, the system team announces what it will work on next and invites the community to
co-design it. Most major additions to the GOV.UK Design System now come from outside the core
team ([Iterating the contribution model](https://designnotes.blog.gov.uk/2023/05/31/iterating-the-gov-uk-design-system-contribution-model/)).
This sits beside the positions in `governance.md` "Contested": Curtis's scepticism of
contribution, and Atlassian accepting fixes only.

## A small team's order

What to set up first after v1, cheapest and highest return first:

1. A lint rule with an autofix or codemod for every deprecation (section 1).
2. The versioning table and consumer changelog (section 2).
3. The diff-only drift report, reusing the hook scripts (section 4).
4. One person on support each week, even on a team of three (section 5).
5. Figma library analytics, if the plan includes it.

Leave for later: contribution programs, runtime inspectors, per-component dashboards.

## Items to re-verify

- Atlassian rule names (README for version 16.13.6 was used).
- Figma plan limits for Library Analytics and the Variables REST API.
- Webflow's figures come from one self-reported blog post.
- The Polaris docs site now redirects to shopify.dev, since Polaris moved to web components;
  the migrator and Stylelint packages are cited from the repository.
