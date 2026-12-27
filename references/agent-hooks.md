# Agent hooks: making the gates run while the agent works

`ai-agents.md` ranks enforcement and says prose rules are the weakest gate.
`agent-context.md` says "only CI or a hook makes a step mandatory". This file covers the
hook: a script the coding agent runs at a fixed point in its loop (before an edit, after an
edit, before it finishes) whatever the model decides. It covers what to hook in each phase
of the build, starter scripts, the failure modes, and how to ship hooks for more than one
agent.

Researched December 2026. Hook APIs change often; see "Items to re-verify".

---

## The one rule: same checks as CI, sooner

A hook does not add a new rule. It runs a check that already exists in the verify command
(`build-architecture.md`, `native-build.md`) at the moment of the edit, and sends the result
back to the agent. That matters because enforcement here is reactive: agents get 46-65% of
rules right on the first try and 95-98% with feedback (`ai-agents.md`). A hook puts the
feedback in the same turn, instead of in a failed pull request an hour later.

- **Call the real linter.** A hook that re-implements a lint rule as a regex drifts from CI.
  A regex hook is fine on day one, before the lint rule exists; replace it once the rule ships.
- **CI stays the authority.** Hooks can be turned off, and some agents have none. A raw hex
  must still fail CI.
- **Hooks are cheap compared with a red PR.** They are not a substitute for making the
  violation impossible to compile, which still ranks first.

| Layer | When it runs | Who it catches | Can be skipped? |
|---|---|---|---|
| Compile-time (off-scale utilities, access control, `@available(*, unavailable)`) | Build | Everyone | No |
| Agent hook | Before or after each agent edit, and before the agent finishes | Agents that support hooks, where the session loads them (below) | Yes, by config |
| Git pre-commit (Lefthook or Husky) | Each commit | Humans and agents without hooks | Yes, with `--no-verify`; block that with a hook |
| CI verify command | Each push | Everyone | No: this is the gate |

**Where Claude Code does not run repo hooks.** Cloud threads in a Claude Code Project ignore the
hooks, permission rules and `env` in `.claude/settings.json`, and so do cloud sessions started
with several repositories ([settings](https://code.claude.com/docs/en/settings)). Nothing warns
you. Local sessions, single-repo cloud sessions, and Project threads run on your own computer do
run them. If any of the build happens in a Project, make the CI job required and use
`starter/scripts/check-progress.mjs` for the gate check (`projects.md`).

---

## Who already does this

- **Impeccable** (Paul Bakaus, open source). Installs hooks for Claude Code, Codex, Cursor,
  GitHub Copilot, Gemini and others: one shared runtime, one thin manifest per agent. After
  each edit it runs a design detector on the changed UI file; at Stop it reviews every UI
  file touched in the session. Findings ask the agent to fix, record a narrow exception, or
  ask the user. It blocks a write only for a confirmed issue, fails open when its own
  runtime breaks, and labels findings new or pre-existing using working-tree snapshots.
  ([docs](https://www.greptile.com/grepository/pbakaus/impeccable/docs/agent-hook-workflow),
  [interview](https://latent.space/p/skill-engineering-design)) The most complete public
  example, and the pattern to copy for multi-agent shipping.
- **A PreToolUse block on raw values.** *Claude Code for Designers*, chapter 6: a
  `PreToolUse` hook on `Edit|Write`, limited to `src/components/**`, rejects hex colors and
  raw px on margin, padding and gap, exits 2, and names the token file to use instead. It
  calls hooks "deterministic enforcement" and CLAUDE.md "advisory".
  ([source](https://piazr.github.io/claude-code-for-designers/chapters/06.html))
- **Lint after every edit.** Mimacom (2026): a `PostToolUse` hook runs Prettier,
  `eslint --fix` and `tsc` on the changed file and feeds errors back; path-scoped rules
  carry the token and rem/px conventions. Their split: rules are context, hooks are
  enforcement. ([source](https://www.mimacom.com/blog/claude-code-hooks-and-rules))
- **The checks a hook should call.** An Adobe EDS recipe (Nov 2026) has no hooks, but its
  gates are exactly what one should run: Stylelint, ESLint and Node tests failing on
  hard-coded colors, undefined CSS variables, hand-edited generated CSS, disabled lint
  rules, and failing contrast. Its token-mapping skill stops after 3 failed attempts and
  flags values it cannot map as design decisions rather than guessing.
  ([source](https://experienceleaguecommunities.adobe.com/ai-recipe-library-224/design-token-guardrails-for-eds-enforced-while-claude-code-writes-your-css-253632))

No controlled measurement of how much hooks raise design-system compliance was found. The
case rests on the feedback numbers above plus these practitioner accounts (inference).

---

## What to hook, by phase of the build

Per-edit hooks should finish in about two seconds; anything slower goes in the Stop hook.

| When | Event (Claude Code name) | Check | Playbook link |
|---|---|---|---|
| Session start, resume, after compaction | `SessionStart` (matchers `startup`, `resume`, `compact`) | Print the current phase, open gate and next batch from `PROGRESS.md`. Plain stdout is added to context; keep it short (injected context is capped at 10,000 characters). | `handoff.md`: a fresh session resumes from one file |
| Before an edit | `PreToolUse`, matcher `Edit\|Write` | Deny edits to generated files (`tokens.css`, generated Swift and Kotlin, generated `references/`, binding code) with "edit `tokens.json` or the bindings file and run the build". | Token drift gate; generated skill "cannot drift" |
| Before an edit | `PreToolUse` on component paths | Deny component code while `PROGRESS.md` records no approval for the gate in force (Core gate for the core components, System gate and an approved group for the rest). | `SKILL.md`: full component build does not start before the System gate |
| Before a shell call | `PreToolUse`, matcher `Bash`, `if: "Bash(git *)"` | Deny any git command with `--no-verify`. | Keeps the pre-commit layer real |
| After an edit | `PostToolUse`, matcher `Edit\|Write` | Run the CI linters on that one file and return violations with rule ID and fix: ESLint and Stylelint on web, SwiftLint on `.swift`, Android Lint or detekt on `.kt`. | Gate 3 hard-coded value audit; `validate` in `agent-context.md` |
| After a token or bindings edit | `PostToolUse`, same matcher, path check in the script | Run the token build, binding gates and contrast audit. | Gates 2 and 2a |
| Before the agent finishes | `Stop` | Run the whole-change checks: tests for changed components (for example `vitest --changed` with Storybook's Vitest addon), registry and generated-skill drift (regenerate and diff), `PROGRESS.md` touched when components changed. Block with the reason. | Verify command; `handoff.md` |
| Subagent done | `SubagentStop` | Run the batch checks before the orchestrator ticks `PROGRESS.md`. | `orchestration.md`: verification after every batch |
| Native, before finishing (optional) | `Stop` | Render changed previews and compare with golden screens. Slow: run only when native UI files changed. | Render-and-compare loop in `agent-context.md` |

**Advisory vs blocking.** Block only what is certain: edits to generated files, raw hex in
component files, component work before approval. Return everything else as feedback the
agent must answer (fix, exception, or ask), as Impeccable does.

---

## Starter files (Claude Code)

`.claude/settings.json`, committed so every session that loads repo hooks gets it (not Project
cloud threads, see above):

```json
{
  "hooks": {
    "SessionStart": [
      { "matcher": "startup|resume|compact",
        "hooks": [{ "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.ds/hooks/session-start.sh" }] }
    ],
    "PreToolUse": [
      { "matcher": "Edit|Write",
        "hooks": [{ "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.ds/hooks/pre-edit.sh" }] },
      { "matcher": "Bash",
        "hooks": [{ "type": "command", "if": "Bash(git *)",
                    "command": "jq -r .tool_input.command | grep -q -- '--no-verify' && { echo 'Do not skip git hooks. Fix the failure instead.' >&2; exit 2; }; exit 0" }] }
    ],
    "PostToolUse": [
      { "matcher": "Edit|Write",
        "hooks": [{ "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.ds/hooks/post-edit.sh" }] }
    ],
    "Stop": [
      { "hooks": [{ "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.ds/hooks/stop.sh", "timeout": 300 }] }
    ]
  }
}
```

`.ds/hooks/pre-edit.sh`, blocking edits to generated output (exit 2 sends stderr to the agent):

```bash
#!/usr/bin/env bash
f=$(jq -r '.tool_input.file_path // empty')
case "$f" in
  */generated/*|*/tokens.css|*/DesignTokens.swift|*/DesignTokens.kt)
    echo "$f is generated. Edit tokens.json or the component's bindings file, then run the token build." >&2
    exit 2 ;;
esac
exit 0
```

`.ds/hooks/post-edit.sh`, running the same linters CI runs on the one changed file. Swap
the commands for your verify command's per-file targets:

```bash
#!/usr/bin/env bash
f=$(jq -r '.tool_input.file_path // empty')
case "$f" in
  *.ts|*.tsx)  out=$(npx eslint --max-warnings 0 "$f" 2>&1) ;;
  *.css)       out=$(npx stylelint "$f" 2>&1) ;;
  *.swift)     out=$(swiftlint lint --strict --quiet "$f" 2>&1) ;;
  *.kt)        out=$(./gradlew -q :ds-lint:lint 2>&1) ;;   # or detekt on the file
  */tokens.json|*.bindings.json) out=$(npm run --silent tokens:check 2>&1) ;;
  *) exit 0 ;;
esac
[ $? -eq 0 ] && exit 0
# Exit 2 on PostToolUse cannot undo the edit; it shows stderr to the agent to fix now.
printf '%s\n' "Design-system check failed for $f. Fix it before continuing:" "$out" >&2
exit 2
```

`.ds/hooks/stop.sh`, the whole-change check. Claude Code overrides a Stop hook that blocks
eight times in a row, and passes `stop_hook_active` so the script can avoid looping:

```bash
#!/usr/bin/env bash
input=$(cat)
[ "$(echo "$input" | jq -r '.stop_hook_active')" = "true" ] && exit 0
out=$(npm run --silent verify:changed 2>&1) && exit 0
printf '%s\n' "Verify failed. Fix these before finishing:" "$out" >&2
exit 2
```

---

## Failure modes

1. **Enforcing a dimension before the tokens can answer it.** Agents invent token names
   when a rule forces a question the token set cannot answer (`ai-agents.md`). Turn on the
   color hook first; add spacing and type only when those scales are complete.
2. **No exception path.** Without a narrow, written exception (per rule, value or file, with
   a reason), the agent fights the hook or games it. Keep exceptions greppable, as with the
   escape hatch in `build-architecture.md`.
3. **Brownfield noise.** On an existing codebase, report findings the edit introduced, not
   every old violation in the file, or the agent drowns. Impeccable separates new from
   pre-existing.
4. **Slow per-edit hooks.** A full build after every edit stalls the agent. Per-file lint
   after edits, the full verify command at Stop.
5. **A hook that never fired.** As with lint rules, keep a fixture edit per hook and check
   the deny or the feedback actually happens. A hook nobody has seen fail proves nothing.
6. **Hooks as the only gate.** They are a speed-up. CI still has to fail.

---

## Shipping hooks with the system

The generated agent package (`handoff.md`, `agent-context.md`) ships hooks next to the skill
and `AGENTS.md`:

- **One script folder, thin manifests per agent.** All three main agents support hooks with
  similar events but different names and files: Claude Code `.claude/settings.json`
  ([reference](https://code.claude.com/docs/en/hooks)), Codex `.codex/hooks.json`
  ([docs](https://learn.chatgpt.com/docs/hooks)), Cursor `.cursor/hooks.json` with events such
  as `afterFileEdit` and `stop` ([docs](https://docs.grok.com/build/agents-window/hooks), which
  also say it can load Claude Code hooks). All three block with exit code 2 or a JSON deny.
  Keep the logic in `.ds/hooks/` and generate the manifests, so a fix lands everywhere.
- **Claude Code plugin.** A plugin can bundle the skill, its hooks and an MCP server in one
  install, which suits a system consumed by several product repos.
- **Skill-scoped hooks.** Claude Code also lets a skill declare hooks in its frontmatter,
  active only while the skill runs. Other agents ignore them, so treat this as an extra,
  never the main path.
- **Git pre-commit.** A Lefthook or Husky pre-commit running the same per-file checks covers
  humans and agents without hook support.

---

## Related tools

- **Storybook MCP** (`@storybook/addon-mcp`): `stories-changed` lists stories affected by
  uncommitted changes and `test-run` runs story tests with a11y checks
  ([docs](https://storybook.js.org/docs/ai/mcp/overview)). The agent can call these itself;
  the Stop hook makes the same tests mandatory.
- **Figma's agent skills** (`figma-generate-library`, `figma-code-connect`) keep the Figma
  library and code mapping in step from the agent side.
- **Anthropic's frontend-design skill** pushes agents toward a distinctive look
  ([blog](https://claude.com/blog/improving-frontend-design-through-skills)). Useful before a
  system exists; once tokens and recipes exist it can pull against them, so turn it off or
  make the system's skill win.

---

## Contested

- **Block or advise?** Hard blocks are clear but cause loops on judgment calls; Impeccable
  chose advice for most findings. This file blocks only certain violations (inference).
- **Hooks vs an MCP `validate` tool.** A tool the agent may call is optional; a hook is not.
  Use both: the tool for checking before writing, the hook to make sure it happened.

## Items to re-verify

- Which Claude Code cloud sessions load repo hooks (`projects.md`).
- Hook event names and JSON fields in Codex and Cursor, which change often.
- Whether Cursor still loads Claude Code hooks, and how.
- Storybook MCP tool names (taken from the Storybook 11 docs).
- Claude Code's per-event behaviour of exit code 2 on `PostToolUse` (feedback only, cannot
  undo) and the Stop-hook override count.
