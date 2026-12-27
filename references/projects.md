# Running the build in a Claude Code Project

`orchestration.md` describes one session that holds every decision and starts its own
subagents. A Claude Code Project works differently: a project chat coordinates, and each piece
of work runs in its own **thread**, a separate session that starts fresh. This file says what
changes. Everything else in the playbook applies as written.

Read this only when the build runs in a Project, or is split across several cloud sessions.
Checked against the Claude Code docs in December 2026. Projects are in public beta, so see
"Items to re-verify".

---

## What a thread starts with

From the docs ([Projects](https://code.claude.com/docs/en/claude-projects)):

| In the repo or project | Does a cloud thread get it? | So |
|---|---|---|
| `CLAUDE.md` at the repo root | Yes, at the start | It imports `AGENTS.md` and points at `PROGRESS.md` |
| `.claude/skills/` | Yes, with exceptions for old threads and self-hosted environments | Commit this playbook and the generated skill there |
| Project instructions and project memory | Yes | Paste the instructions below |
| Hooks, permission rules and `env` in `.claude/settings.json` | **No** | CI is the gate (below) |
| `.mcp.json` servers | **No** | Use connectors on the claude.ai account, or run the server's checks as commands |
| The project chat and other threads | Not automatically | Write decisions in the repo |
| Another thread's unmerged branch | No: a thread starts from the default branch | A gate closes when its pull request merges. A thread that needs unmerged work follows "Merging in order" |

A thread running on the person's own computer through Remote Control is the exception: it uses
that machine's settings, hooks included, but starts without the project's memory files loaded.

---

## Setup, once

1. Create a repo for the design system with a README, so it has a main branch. An empty repo
   cannot take a pull request; if yours is empty, push a README to main first. Then
   install the Claude GitHub App on it, and add only that repo to the project.
2. Commit the playbook into it, so every thread uses the same version. Write the version in
   the commit message. Do not also upload it to the account, or there are two copies to keep in
   step:
   ```bash
   git clone --depth 1 https://github.com/kshnvagale/design-systems-playbook .claude/skills/design-systems-playbook
   git -C .claude/skills/design-systems-playbook rev-parse --short HEAD   # the version
   rm -rf .claude/skills/design-systems-playbook/.git
   ```
3. Set up the repo, then install, verify and commit everything:
   ```bash
   node .claude/skills/design-systems-playbook/starter/scripts/init-system.mjs . --name "Acme" --package @acme/ui --platforms web
   npm install && npm run verify
   ```
   It adds the tools, the example system, `CLAUDE.md`, `PROGRESS.md` and a GitHub Actions
   workflow (`starter/README.md`). It never overwrites a file. `--platforms` takes `web`, `ios`
   and `android`, comma-separated; leave it out for all three. With Android, add
   `--android-package com.acme.ds.tokens`. If discovery later changes the platforms, edit
   `system.platforms` in `registry/registry.json` and run `npm run tokens:build`. The Swift and
   Gradle projects come later: see "Native" below.
4. Open the setup pull request and prove the check works in that same pull request: push a
   commit with a raw hex in a file in `src/`, see `verify` fail, then push a commit that removes
   it and see `verify` pass. A gate nobody has seen fail proves nothing.
5. Merge it, then make the `verify` check required on the main branch in the repo's GitHub
   settings. GitHub offers this on public repos on every plan, and on private repos only on a
   paid plan
   ([protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)).
   Turn on **Require branches to be up to date before merging** with it, or two green pull
   requests can break main together. Without required checks, neither rule stops a merge: whoever
   merges looks for the green check and a branch that is not behind main.
6. Paste the project instructions below into Project settings. Do this before the first thread if
   threads are doing the setup.
7. Connect the reference sources the style board will use to the claude.ai account, because
   threads get connectors from there. Mobbin also needs a sign-in and three allowed hosts
   (`style-board.md`, "Setting up Mobbin").

### Project instructions to paste

```text
This project builds our design system in the repo <owner/repo>, following the
design-systems-playbook skill in .claude/skills/. Read its references/projects.md first.

Start of every thread
- Read PROGRESS.md and design/direction.md on main before doing anything. The setup pull request
  creates the first and the Direction gate creates the second. Until then, carry on without them.
- Setup and discovery depend on no gate. For any other task, if the gate it depends on
  is not passed in PROGRESS.md on main, stop and say so.

Who writes what
- One lead thread per phase. Only the lead edits tokens, the registry, bindings, specs,
  generated files, names and PROGRESS.md.
- A component thread edits only its own components' files: source, tests, keyboard script and
  preview page, on each platform it builds. If something is missing, report the gap and stop. Do
  not invent it.
- The lead adds each merged component to the designer library, if we chose one.
- Phases run one after another. Only components, their stories and research run in parallel,
  two threads at a time until I say otherwise.

Gates
- Publish each preview as an artifact and record its link in PROGRESS.md. Later threads update
  that link; they do not make a new one.
- Only I approve a gate, in the thread that published the preview.
- After I approve, record the gate, date, link and decisions in PROGRESS.md and open a pull
  request. The next phase starts when it is merged.

Finishing
- Hooks do not run in cloud threads. Run npm run verify and paste its result.
- Commit and push often. One pull request per thread. I merge.
- A branch that starts from another open pull request uses that branch as its base, and says so in
  the first line of its description.
- When main moves, merge it into your open branch, run npm run tokens:build and npm run verify,
  commit what changed and push. Say when the branch is ready to merge.
- Build only components in a group marked passed in PROGRESS.md on main.
- Cloud threads cannot build iOS. The verify-ios check does; do not call an iOS change done until
  it is green. If that check is not set up, say "iOS not built" in the pull request and add it to
  Open gaps in PROGRESS.md.
```

### Updating the playbook later

The repo holds two copies: the playbook in `.claude/skills/`, and the tools the setup command
copied to the root. Update both in one pull request, before new token or component work starts.
Do not rerun the setup command; it refuses, because the files exist.

1. Replace the skill folder with the latest version, and write the new version in the commit
   message:
   ```bash
   rm -rf .claude/skills/design-systems-playbook
   git clone --depth 1 https://github.com/kshnvagale/design-systems-playbook .claude/skills/design-systems-playbook
   git -C .claude/skills/design-systems-playbook rev-parse --short HEAD   # the version
   rm -rf .claude/skills/design-systems-playbook/.git
   ```
2. See what changed in the starter:
   ```bash
   git add -A .claude/skills/design-systems-playbook
   git diff --cached -- .claude/skills/design-systems-playbook/starter
   ```
3. Carry those changes to the root:
   - **Tools** (`scripts/`, `a11y/`, `mcp/`, `schemas/`, `eslint-plugin/`, `codemods/`,
     `coverage/`): copy each changed or new file over the root copy, except `init-system.mjs`
     and `add-native.mjs`, which run from the skill folder. If your team edited the root copy,
     such as the ramp tables in `scripts/lib/foundations.mjs`, apply the change by hand and keep
     the edit.
   - **Generated code can change shape** when `build-tokens.mjs` or its libraries do. Look at the
     diff in `build/`, and at each native component that calls the generated functions. A build that
     adds `Icons.xcassets` needs it beside `Colors.xcassets` in `Package.swift`.
   - **`templates/verify.yml`** and, with iOS, **`templates/verify-ios.yml`**: the same, to
     `.github/workflows/`.
   - **`package.json`**: install the changed dependency versions with `npm i -D`. Keep your
     scripts, and add new ones, such as `test`, to `verify` as `init-system.mjs` writes them. Its
     `vitest.config.ts` comes from `starter/example/`.
   - **`example/`**: never copy it over your tokens, specs or registry. Read the change and
     apply it only if it fixes something you still use from the example. The Gradle and Swift
     project files that `add-native.mjs` copied come from `example/native/`: carry fixes to those.
4. Run `npm run tokens:build`, `npm run verify` and `npm run a11y`, and commit the result.
   If `progress:check` says a component is in no approved group, add the "Component groups" table
   from `starter/templates/PROGRESS.md` and list the components the person has already approved,
   with the date and link of that approval. Ask about any you cannot find an approval for.
5. If "Project instructions to paste" changed, paste the new block into Project settings.

---

## Who is the orchestrator

The project chat starts threads and reports on them. It does not hold the token source or write
files in the repo. So **the orchestrator in `orchestration.md` is a lead thread**, one per
phase, and everything "the orchestrator never delegates" belongs to it. Between phases the role
passes through `PROGRESS.md`, not through anyone's memory of the chat.

A lead thread can still use subagents, for the preview sections for example. The cost rule is
the same: say what it will cost and get a yes. Each thread is a full session, so threads cost
more than subagents. Use threads for work the person wants to review separately.

## Splitting the work

| Phase | Threads | Merged before the next phase starts |
|---|---|---|
| Setup | 1 | The repo, and a CI run seen to fail on purpose |
| Discovery and style board | 1 | Direction gate, `design/direction.md`, the platforms in the registry, and the designer's tool if the person has chosen one |
| Tokens and Foundations preview | 1 | Foundations gate. If the designer's tool is still open, this thread asks again now |
| Core preparation | 1 lead | Two or three real screens mapped to the component list, with their gaps settled. Specs, bindings, registry entries and regenerated files for the core components. The preview, the gates and native code are all made from them. With native in scope, the native starter too ("Native" below) |
| Core preview, the mapped screens rebuilt, and core components on native | 1, or 1 per platform | Core gate, judged on the preview and, for native, on a device |
| System preview | 1 | System gate |
| Batch preparation | 1 lead | Specs, bindings, registry entries and regenerated files for every component in the batch |
| Component build, web core components first | 2, then 3-5 once the first pair merges cleanly | One pull request per thread |
| Batch close | The same lead | `PROGRESS.md` ticked after checking the files, and the merged components added to the designer library |

**Merge the shared files before the component threads start.** Every component touches the
registry, and the generated skill is rebuilt from it. In a test with the starter, two branches
that each added one component conflicted in the registry, the generated `SKILL.md` and its
component reference. Land those first and each component thread writes only its own files
(`src/components/<id>/`, `specs/<id>.keyboard.json`, `preview/<id>.tsx`, and on native its own
source, test and snapshot files), so there is nothing left to collide. The keyboard script waits for the component thread because the accessibility
check opens the page it names. A component thread that needs a registry change
reports it to the lead.

### Merging in order

Two pull requests can both be green and still break main: each was checked without the other, so
the generated files, or the code that uses them, no longer match. Merge one at a time:

1. **Order.** The lead's shared files first, then the component pull requests, then the batch
   close. A pull request based on another branch merges after that branch. The lead lists the
   order in its thread.
2. **Bring the next one up to date.** Its thread merges main into the branch, runs
   `npm run tokens:build` and `npm run verify`, commits what changed and pushes. If a generated
   file conflicts, never merge it by hand: resolve the source and rebuild.
3. **Merge when it is green, then wait for `verify` on main.** If main is red, fix that before
   merging anything else.

**Work that needs an unmerged pull request** branches from that pull request's branch and uses it
as the base, so the review shows only the new work. When the first one merges, change the base to
main and repeat step 2. A gate or group approved only on an unmerged branch still counts as not
approved: CI reads approvals from the default branch.

### Growing in groups after the System gate

The System gate approves the components in its preview, not every component added later. Each
later group repeats the last part of the build, without reopening the gates:

1. The lead adds the group to "Component groups" in `PROGRESS.md` as `in review`, prepares its
   specs, bindings and registry entries, and adds the components to the same preview.
2. The person approves the group in that thread. On native, a Device check follows its build.
3. The lead records `passed`, the date and the link. Once that is merged, component threads start.

`npm run progress:check` refuses code for a component that is neither a core component nor in a
passed group. If a group needs a new token or changes an approved component, say so in its review:
that is a change to approved work, not part of the group.

---

## Gates in a Project

1. The lead compares the preview with the approved board (`preview.md`), publishes it as an
   artifact with the list of differences, links it in the thread, and sets the gate to `in review`.
2. The person comments on the artifact and sends each comment to Claude (the **Send to Claude**
   box, or `@claude`). Claude can reply to and resolve only threads activated that way
   ([artifacts](https://code.claude.com/docs/en/artifacts)).
3. The person approves in the same thread. Permission prompts are answered there too: a yes in
   the project chat does not release a waiting thread.
4. The lead records the status, date, link and decisions in `PROGRESS.md` and opens a pull
   request. **The person's merge is the approval of record.**

Keep a gate in one thread until it passes. The watch on an artifact's comments can lapse after
several quiet hours; if comments go unanswered, the person writes "read my comments" in the
thread. When a new thread takes over a preview, it updates the link in `PROGRESS.md` rather
than publishing a second one.

## CI is the enforcement

`agent-hooks.md` still pays off for local sessions, and for threads on the person's computer.
In cloud threads it does nothing, silently. What replaces it:

- **`npm run verify`** in every thread, because the project instructions say so. This is
  advice, and a thread can skip it.
- **The same command in GitHub Actions**, required to merge. This is the gate. On a private repo
  without a paid GitHub plan it cannot be required, so the person checks it is green first.
- **`scripts/check-progress.mjs`**, which fails a pull request that contains component code
  before its gate has passed, or code for a component in no approved group. In CI it reads the
  approvals from the main branch, so one change cannot approve a gate and use it. It cannot tell who typed `passed`, which is why the person
  merges those pull requests themselves.

## Native

- **Add the native starter after the Foundations gate has merged.** The setup command does not
  copy it. Run it from the skill folder:
  ```bash
  node .claude/skills/design-systems-playbook/starter/scripts/add-native.mjs .
  ```
  It writes `Package.swift`, `native/ios/`, `native/android/`, `native/verify-mac.sh` and the iOS workflow for the
  platforms in the registry, renames the example packages to yours, and points the gate check at
  the native component folders. It never overwrites a file.
- **Core components are built before the Core gate on native,** and after it on web. The Core gate
  judges native on a device, so the code has to exist. The gate check allows exactly that.
- **iOS builds on a GitHub Mac.** With iOS in scope, `add-native.mjs` also installs
  `.github/workflows/verify-ios.yml`. It compiles the package and runs its tests when an iOS file
  changes, on the pull request and again on main. Make its `ios` job a required check beside
  `verify`; when no iOS file changed it is skipped, and GitHub counts that as passed.
  - **Cost:** free on a public repo. On a private one a macOS minute costs about ten times a Linux
    one ([$0.062 against $0.006](https://docs.github.com/en/billing/reference/actions-runner-pricing),
    December 2026), so tell the person in discovery.
  - **The first run fails on purpose:** there are no snapshot references yet. It attaches the ones
    it drew as `ios-snapshots`. Look at them and commit them. After a visual change you meant, run
    the workflow by hand with `record` on.
  - **To build before pushing,** run the thread on the person's Mac through Remote Control (the
    machine must stay awake and connected). A green build does not close the iOS Device check;
    a person holding the app does.
- **Android** builds in the cloud. In a December 2026 check it needed two things:
  - **`dl.google.com` allowed** in the project's environment. Google serves the Android SDK from
    there, and the default environment blocks it. `native/android/setup-sdk.sh` then installs the
    SDK.
  - **Google's Maven Central mirror.** Large files on Maven Central redirect to a host that is
    also blocked. The native starter lists the mirror first in Gradle, and sets it separately for
    Robolectric, which downloads its own Android images and ignores Gradle's list.

---

## Trial run first

Before the real build, run the smallest version of it in a throwaway repo: setup, a short
Foundations gate with a real comment and approval, batch preparation for two components, then
both built in parallel threads. Add one iOS build if iOS is in scope. It passes when:

- a new thread can say which gates have passed without being told,
- comments reach the thread and the preview keeps one link,
- both component pull requests merge without a conflict,
- CI blocks a raw hex, and blocks component code before its gate.

## Items to re-verify

- Which repo files cloud threads load. The docs changed this during 2026.
- Whether hooks bundled in a plugin on the account run in cloud threads. The docs say such
  plugins load but do not mention their hooks there. Assume they do not run.
- The hosts the default cloud environment allows.
