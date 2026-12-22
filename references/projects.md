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
| Another thread's unmerged branch | No: a thread starts from the default branch | A gate closes when its pull request merges |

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
   `--android-package com.acme.ds.tokens`.
4. Open the setup pull request and prove the check works in that same pull request: push a
   commit with a raw hex in a file in `src/`, see `verify` fail, then push a commit that removes
   it and see `verify` pass. A gate nobody has seen fail proves nothing.
5. Merge it, then make the `verify` check required on the main branch in the repo's GitHub
   settings. GitHub offers this on public repos on every plan, and on private repos only on a
   paid plan
   ([protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)).
   Without it, a red check does not stop a merge: whoever merges looks for the green check.
6. Paste the project instructions below into Project settings. Do this before the first thread if
   threads are doing the setup.
7. Connect the reference sources the style board will use (`style-board.md`) to the claude.ai
   account. Threads get connectors from there.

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
- A component thread edits only its own components' folders, keyboard scripts and preview pages. If something is missing, report the
  gap and stop. Do not invent it.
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
- If iOS cannot be built here, say so and leave the pull request in draft.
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
     `coverage/`): copy each changed file over the root copy, except `init-system.mjs`. If your
     team edited the root copy, such as the ramp tables in `generate-foundations.mjs`, apply the
     change by hand and keep the edit.
   - **`templates/verify.yml`**: the same, to `.github/workflows/verify.yml`.
   - **`package.json`**: install the changed dependency versions with `npm i -D`. Keep your
     scripts.
   - **`example/`**: never copy it over your tokens, specs or registry. Read the change and
     apply it only if it fixes something you still use from the example.
4. Run `npm run tokens:build`, `npm run verify` and `npm run a11y`, and commit the result.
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
| Discovery and style board | 1 | Direction gate, `design/direction.md` |
| Tokens and Foundations preview | 1 | Foundations gate |
| Core components and System preview | 1 | Core and System gates |
| Batch preparation | 1 lead | Specs, bindings, registry entries and regenerated files for every component in the batch |
| Component build | 2, then 3-5 once the first pair merges cleanly | One pull request per thread |
| Batch close | The same lead | `PROGRESS.md` ticked after checking the files |

**Merge the shared files before the component threads start.** Every component touches the
registry, and the generated skill is rebuilt from it. In a test with the starter, two branches
that each added one component conflicted in the registry, the generated `SKILL.md` and its
component reference. Land those first and each component thread writes only its own files
(`src/components/<id>/`, `specs/<id>.keyboard.json`, `preview/<id>.html`), so there is nothing
left to collide. The keyboard script waits for the component thread because the accessibility
check opens the page it names. A component thread that needs a registry change
reports it to the lead.

If a generated file does conflict, never merge it by hand. Resolve the source, run
`npm run tokens:build`, and commit the result.

---

## Gates in a Project

1. The lead publishes the preview as an artifact, links it in the thread, and sets the gate to
   `in review`.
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
  before its gate has passed. In CI it reads the approvals from the main branch, so one change
  cannot approve a gate and use it. It cannot tell who typed `passed`, which is why the person
  merges those pull requests themselves.

## Native

- **iOS** needs a Mac. Either run the thread on the person's Mac through Remote Control (the
  machine must stay awake and connected), or build on a GitHub macOS runner. Decide in
  discovery: a build nobody can run leaves the pull request in draft.
- **Android** builds in the cloud need the Android SDK. In a December 2026 check, the default
  cloud environment blocked `dl.google.com`, where Google serves it. Allow the host in the
  project's environment.
- Pass each native component folder to the gate check: `--native ios/Sources/DSComponents`.
  Core components may be built once Foundations passes, because the Core gate judges them on a
  device.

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
