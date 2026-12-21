# CLAUDE.md: CASWJ Portal

Draft for Dillon's review. Full requirements live in docs/portal-handoff.md; read the relevant section before starting any task.

## Where things live

- Everything for this project lives in this repository. Project rules are in this file; requirements, decisions, the backlog, plans, task criteria, and design and build principles are in docs/. They were moved here from the CASWJ Admin Shared Drive (H:\Shared drives\CASWJ Admin\CASWJ Portal) on 2026-11-05 at Dillon's request. The Shared Drive folder now holds only a pointer note and an archive of the old copies (moved 2026-11-05); do not edit or rely on them.
- Add new docs, including design and build principles such as reel or video takeaways, to docs/ here, not to the Shared Drive.
- The backlog (ideas, later items, inputs needed) lives in GitHub Issues on caswj-admin/caswj-portal, with labels listed in docs/backlog.md. When Dillon says to backlog something, open an issue. Anything every session must follow stays in docs/ or this file.
- This repository is outside Google Drive on purpose: npm cannot install packages on the Drive filesystem (EBADF errors). Do not move it back.

## Project

CASWJ Portal (portal.wjarts.org) is the operations, information, and reporting platform for the Cultural Arts Society of West Jordan (CASWJ) and its artistic organizations (AOs). Stack: GitHub, Vercel, PostgreSQL. Sign-in is Better Auth in the auth app. Pilots: West Jordan Symphony (WJS) and West Jordan Youth Theatre (WJYT).

Accounts: GitHub and Vercel are owned by the organization account admin@wjarts.org, with two-factor sign-in enabled. Never use personal accounts for this project.

## Current scope

- Approved phases: Phase 0 (Inspect and define), Phase 1 (Live foundation), Phase 2 (Pilot reporting, approved 2026-11-05; tasks in docs/phases/phase-2-plan.md), Phase 4 (Annual review and monthly reporting, approved 2026-11-10; tasks in docs/phases/phase-4-plan.md, design in docs/annual-report-design-proposal.html), Phase 3 (Event operations, approved 2026-11-10 after Phase 4 in priority; docs/phases/phase-3-plan.md), Phase 5 (Operational expansion, approved 2026-11-10 after Phase 3; docs/phases/phase-5-plan.md), and Phase 6 (Connected marketing and festivals, approved 2026-11-10 after Phase 5; docs/phases/phase-6-plan.md). Phase 7 (ticketing and payments, docs/phases/phase-7-plan.md) is not approved. Put ideas for them in the backlog (GitHub Issues).
- Work one bounded task at a time. Define acceptance criteria before writing code.
- Inspect existing prototypes (Time Track, board agenda builder, marketing timeline) before rebuilding or merging anything.

## One step at a time (Dillon, 2026-11-12)

- docs/now.md is the "Now" block: the one step under "Now", the next few steps in order, and what is parked. Read it first in every session; update it before the session ends. docs/session-handoff.md is the log below it. docs/progress.md is the only status file (Session habits).
- Work only on the step under "Now". No parallel sessions, sibling sessions, or build-ahead branches unless Dillon asks for them by name.
- When Dillon asks for something new mid-step, write it under "Parked" (or a GitHub issue) and ask whether to switch. Push back, briefly, on requests that would start several things at once.
- A step ends at Checkpoint 3 (merged to main). The next step's session starts from main.
- Workspace (Dillon, 2026-11-12): only one caswj-portal working session is open at a time, the one for the step under "Now". One standing read-only session, "Review · Visual guides and progress · reference", also stays open for Dillon to check the Progress page, Style Guide, Design System, CASWJ Print and the wjarts.org mockups; it never builds, pushes or republishes, and it is not archived at a ship. When a step ships, Claude starts the next step's session from main and archives the finished one.
- Branches (Dillon, 2026-11-15): at most about 3 unmerged branches at once. Nothing goes on the dev database from a branch unless that branch is headed for main in the same step. Parked work is kept as an `archive/<branch>` tag with a backlog issue, not as a branch.
- Every decision or approval Dillon gives goes through the multiple-choice question window (AskUserQuestion): one question per decision, short options, the recommended one first. Never put a decision only in a chat message for him to find. Chat messages report what happened; they do not ask.

## Approvals: three checkpoints per task (adopted 2026-11-05)

1. Criteria: Dillon approves acceptance criteria and open decisions before any code.
2. Database (dev): one approval covers the dry run and the apply. If the dry run shows anything other than the expected migrations (seed data, roles, or an unexpected file), stop and ask. Verify read-only afterwards.
3. Ship: one approval covers merge to main and push. Group finished tasks, doc fixes, and style fixes into one push where practical. Before asking, run /code-review on the diff against main and put its findings in the checkpoint report.

No approval needed: read-only queries on dev, local commits on the working branch, and the administrator browser check. Ask Dillon to sign in as a sample person only when a non-administrator view needs checking (never enter codes). Keep checkpoint reports short.

Manual actions by Dillon (access, settings, connecting a service) are still given one step at a time; wait for confirmation before the next.

No production release, user invitations, notifications, production data migration, Ludus replacement, or live financial connections without that approval.

## Small-change lane (approved 2026-11-20, Dillon)

A small change is one with no database migration, no permission or policy change, no new package, no new page or screen, and nothing touching the Data rules: for example a CSS fix, a wording change, or a bug fix inside one component. Dillon or Claude can call a change small; if either is unsure, it takes the full path.

- Checkpoint 1 is one question-window question with a plan of three to five lines (what changes, which files, how it will be checked), in place of a criteria doc. Build in the same session.
- Checks: unit tests, typecheck and build; /code-review at low effort; the administrator browser check only on the screens touched. No role checks unless a role sees the change differently.
- Checkpoint 3 is unchanged (one approval for merge and push).
- After shipping: a release row and one line in docs/progress.md. Republish the Progress page at the next full step, not for each small change. Offer Help guides only if a screen the guides describe changed.

## Data rules

- Phase 1 uses sample data only. No real participant, leadership, volunteer, financial, or agreement records.
- WJYT data is aggregate counts and city-of-residence breakdowns only. Never build tables, forms, or imports for individual youth records or youth names.
- Keep development/test data separate from production.
- Never store plaintext passwords or secret keys in the repository. Never expand QuickBooks access beyond the Finance Manager, Executive Director, and Treasurer.
- Retention rules: Decided 2026-11-10 (Dillon): 7 years is the standard, approved without the adviser review; details in docs/retention-rules.md. Follow them for any real records.

## Build rules

- Enforce permissions on the server and database, not only in the interface. Verify cross-AO isolation and revoked access.
- Individual accounts with invitation-only, email code login. No shared passwords and no self-registration.
- Autosave never replaces submit, approve, or finalize.
- Preserve attribution and version history. Prevent duplicate imports and show import or sync failures.
- Calendar weeks run Sunday through Saturday.
- Insider codes let the Insider choose their own seat at no charge.
- Never invent policies, metrics, formulas, deadlines, or source capabilities. Mark anything unconfirmed as open and ask.
- Make the smallest complete change that meets the approved criteria: existing code and platform features first, no new packages or abstractions the criteria don't need, and never cut permissions, validation, attribution, accessibility, or tests. Follow docs/simplicity-principles.md.

## Design

- docs/design-system.md gives every element style an ID (BTN-01, TBL-01, and so on) with its class and status; the Portal Style Guide page linked there shows each one live. When Dillon names an ID, use that exact class. All styles approved by Dillon 2026-11-11; new styles start as Proposed. Styles approved that day are not all in the code yet: put them in through bounded tasks with criteria.
- Follow docs/brand.md (colors, type, buttons, sidebar, logo files, approved states) and the approved classes in app/globals.css; Section 19 of docs/portal-handoff.md has the full detail. Never break: navy text on white at 4.5:1 or better; pink, gold and teal never as text on white; official logo files only. Propose anything new for Dillon's review before using it widely.
- Motion and responsive principles: docs/ui-ux-principles.md (draft). Use its motion tokens and keep the reduced-motion rule.
- Loading and feedback principles: docs/loading-feedback.md (draft). Follow it for any screen that loads data, imports, uploads, or submits.

## Session habits

- Read existing code and notes rather than regenerating the app.
- Keep docs/decision-log.md, docs/data-dictionary.md, docs/permissions-matrix.md, and docs/phases/phase-1-plan.md current, and keep backlog issues up to date (close them when done, with the PR or commit that finished them).
- End each session with a short handoff note in docs/session-handoff.md: what changed, what was verified, what is next.
- docs/progress.md is the only status file. It starts with a Progress line (live version, what shipped last, what is next). Update it and republish the CASWJ Portal Progress page from it at every Checkpoint 3 and before each new criteria draft; start each new criteria draft in its own session. Phase plans keep scope and decisions only and link to progress.md for status.
- When a decision changes a doc, write it over the old wording ("Decided 2026-11-10 (Dillon): …") rather than adding beside it. Git keeps the history. docs/decision-log.md stays a dated log.
- Criteria docs end with three sections: "What could go wrong", "How it will be checked, and as which roles", and "After shipping" (release row, Help guides, Progress page). In progress.md an item merged to main with its After shipping list not yet ticked is "Shipped, checks open"; it is Done only when the list is ticked.
- Standard skills: superpowers:verification-before-completion (show proof before calling anything done), and superpowers:brainstorming before drafting criteria, with its questions asked in the question window.
- Before a ship: /code-review and Playwright scripted role checks on dev. Where a role check would need a sign-in code, check that role in the database as a sample person instead, and say so.
- Session length: hand off to a fresh session from main and offer to archive the finished one at each ship, or when context passes about 40% or the 5-hour plan window passes about 70% (check get_usage).
- Name every session you create or rename with the phase or task first, then the work, then the kind of work: "P3.4 · Ticket scan · build", "P5.2 · Agreements · criteria", "Style batch 1 · criteria". Work outside a phase starts with Ops, Docs, or Review: "Ops · Launch checklist · dev apply". Keep it under 60 characters.

## Help guides

- The role guides in docs/guide/ are shown on the portal's Help page. Do not update them automatically with each push. At every Checkpoint 3, offer Dillon the chance to update them, listing what in the release changed screens or permissions the guides describe. If he declines, note the out-of-date sections in docs/session-handoff.md.
