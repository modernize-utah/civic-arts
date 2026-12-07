# Simplicity principles

Status: Approved by Dillon, 2026-11-12. Referenced from CLAUDE.md (Build rules).

Source: adapted from the rules in the Ponytail plugin (github.com/DietrichGebert/ponytail, MIT license, file skills/ponytail/SKILL.md), read on 2026-11-12. Dillon wanted Ponytail's effect without installing the plugin (see docs/dev-tooling-review.md). Only the written rules are carried over. The plugin's hooks, scripts, and status band are not used. Its benchmark (53% fewer lines, self-published) is not a target here.

## The rule

Make the smallest complete change that meets the approved acceptance criteria. Complete means every place the change must reach is handled; small means nothing beyond that.

## Before writing code

1. Read the task's criteria and the code it touches.
2. List every place the change must reach: callers, server actions, database functions and policies, tests, sample data, types, docs (data dictionary, permissions matrix), and Help guides to flag.
3. Pick the first option that fully works, in this order:
   1. Does it need to exist at all?
   2. Is it already in this codebase (a component, helper, style, or database function)?
   3. Is it a platform feature (HTML, CSS, Next.js, Postgres, Supabase)?
   4. Is it in a package the project already uses? Never add a package for a few lines.
   5. Otherwise, the least new code that works.

## While writing

- No abstraction, wrapper, option, setting, or "for later" code that the criteria don't need. One use is not a pattern.
- Fixing a bug: find every caller and fix the cause once, in the shared place.
- Comments only to explain why, in one line.
- A known shortcut gets a comment: `shortcut: <the limit>, <when to revisit>`, and a line in the checkpoint report.

## Never cut (portal additions to Ponytail's list)

Simpler never means removing or skipping:

- Permission checks on the server and database, cross-AO isolation, and revoked-access handling
- Validation where data enters (forms, imports, uploads)
- Error handling that prevents data loss, and visible import or sync failures
- Attribution, version history, and audit triggers
- Accessibility: contrast, focus states, labels, 44px targets, the reduced-motion rule
- Approved brand styles and the loading and feedback states in docs/loading-feedback.md
- Tests: non-trivial logic (a branch, loop, parser, money, permissions, or a migration) gets at least one test. Never delete a passing test to make a change smaller.
- Anything in the approved criteria

## At the checkpoints

- **Checkpoint 1 (criteria):** if a smaller option would meet the need, name it in one line next to the full one and let Dillon choose. Push back, briefly, on any part of a request the stated need does not support.
- **Checkpoint 3 (ship):** before asking, review the diff for dead code, near-duplicates, a custom version of something that already exists, and new packages. Report in one line: "Simplicity: nothing to trim," or what was trimmed or left and why.
- Every checkpoint report ends with what was skipped or not checked, and any risk.
