@AGENTS.md

# Building this design system

This repo is built with the `design-systems-playbook` skill in `.claude/skills/`.

## Start of every session or thread

1. Read `PROGRESS.md`, then `design/direction.md` once it exists. They hold every approved
   gate and decision. Chat history does not carry over.
2. If the gate your task depends on is not `passed` in `PROGRESS.md` on the main branch, stop
   and say so.

## Who writes what

- The lead session or thread is the only writer of `tokens/`, `registry/`, bindings and specs,
  generated files, names and `PROGRESS.md`.
- A component thread edits only its own files: `src/components/<id>/`,
  `specs/<id>.keyboard.json` and `preview/<id>.tsx`, which shows the real component; on native,
  its own source, preview and test files with their snapshots. Something missing is a gap to
  report, never a thing to invent.

## Before calling work done

- Run `npm run verify` and report its result. Repo hooks do not run in Claude Code Project
  cloud threads, so nothing runs it for you. It does not build Android or iOS: run those tests
  as well (`native/verify-mac.sh` holds the commands), and say so when one could not be built.
- Commit and push. Unpushed work can be lost when a cloud sandbox is reclaimed.
