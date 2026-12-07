# Developers

Published: November 10, 2026
Last Revised: November 10, 2026
Version: 1.0
Reviewed for portal version: 0.17.0
Owner: CASWJ Executive Director

## Purpose

How the CASWJ Portal is built and changed, so every developer and Claude session works the same way. CLAUDE.md in the project root is the rulebook; this guide is the map.

## Scope

Anyone changing the portal's code, database, or documents. Shown in the portal to administrators only.

## Prerequisites

- Access to the GitHub and Vercel accounts owned by admin@wjarts.org (two-factor sign-in). Never personal accounts.
- The repository checked out outside Google Drive (npm cannot install on the Drive filesystem).
- Node and npm.

## How work is approved

Three checkpoints per task, each Dillon's call:

1. **Criteria**: acceptance criteria and open decisions approved before any code (docs/tasks/task-*-criteria.md).
2. **Database (dev)**: one approval covers the dry run and the apply. If the dry run shows anything other than the expected migrations (seed data, roles, an unexpected file), stop and ask. Verify read-only afterwards.
3. **Ship**: one approval covers merging to main and pushing. Group finished tasks and doc fixes into one push.

No approval is needed for read-only queries on dev, local commits on the working branch, and the administrator browser check. Production, invitations, notifications, real data, and live financial connections each need their own approval.

## Where things live

| What | Where |
| --- | --- |
| Rules for every session | CLAUDE.md |
| Requirements | docs/portal-handoff.md |
| Phase plans and task criteria | docs/phases/phase-*-plan.md, docs/tasks/task-*-criteria.md |
| Decisions | docs/decision-log.md |
| Tables and fields | docs/data-dictionary.md |
| Who can do what | docs/permissions-matrix.md |
| Session notes | docs/session-handoff.md (a short note at the end of each session) |
| These guides | docs/guide/*.md, shown on the portal's Help page; screenshots in public/guide-images/ |
| Backlog | GitHub Issues on caswj-admin/caswj-portal (labels in docs/backlog.md) |
| Brand and design | docs/brand.md, docs/ui-ux-principles.md, docs/loading-feedback.md, app/globals.css |

## Stack

Next.js (App Router, server actions) on Vercel; PostgreSQL; sign-in through Better Auth in the auth app; file storage through the portal data client; @react-pdf/renderer for the final report PDFs; lucide-react icons. New packages need Dillon's approval.

## Database rules

1. Every permission is enforced in the database (row-level security and security-definer functions), not only on screen. Pages call functions such as my_access and the task functions; writes go through functions that check every rule again.
2. app.current_person_id() is where every rule starts. It answers with the viewed identity while an administrator uses View as (app.real_person_id() is the person behind the sign-in).
3. Every table in the public schema has the zz_view_as_guard trigger (writes refused during a read-only View as) and an audit trigger. Add both to every new table; tests/db fail if one is missing.
4. Nothing is deleted: rows are ended, retired, or archived, and history tables keep every change.
5. Dev holds sample data only. WJYT data is counts only, never youth records or names.
6. Migrations live in sql/migrations/. Database tests apply every file in that folder, in name order, onto an in-memory Postgres.

## Tests and checks

1. `npm test` runs the database tests (tests/db, an in-memory Postgres with every migration and the seed) and the app tests (tests/app).
2. `npm run typecheck` and `npm run build` must pass before any commit that ships.
3. Browser check as an administrator on the dev server (started from a shell on port 3000). Sign in through the auth app. Use View as to check other roles. Never type sign-in codes.

## Releases

1. Bump the version in package.json, run the checks, commit, fast-forward main, and push (after the Checkpoint 3 approval).
2. Confirm the Vercel build succeeded.
3. Add the release row on dev (Releases page) with the version, commit, and plain-language notes.
4. Offer the guide update (next section) and add a handoff note.

## Keeping the guides current

The guides are not updated automatically with each push. At every Checkpoint 3 (push), offer Dillon the chance to update them (Help task, decision 3): list what changed in the release that the guides describe, and ask whether to update them now. If he says yes:

1. For every page, permission, or button that changed in the release, update the guide sections that mention it. Each section starts with a `<!-- page: /path -->` marker for the page it covers; "Help for this page" uses these.
2. Retake screenshots that no longer match (dev, sample data only) into public/guide-images/ with the same file names.
3. Raise "Last Revised", "Version", and "Reviewed for portal version" at the top of each changed guide and add a row to its revision history; set "Reviewed for portal version" on unchanged guides too.
4. Write guides in the SOP style: numbered steps, one action each, exact on-screen names in bold (the name, never the verb), no em dashes, plain words. Describe only what the portal does today; never invent rules or dates.
5. tests/app/help.test.ts fails if a menu page has no guide section.
6. If he says not now, note in the handoff which guide sections are out of date.

## Revision history

| Version | Date | Changed by | Summary of changes |
| --- | --- | --- | --- |
| 1.0 | November 10, 2026 | CASWJ Executive Director (drafted with Claude) | Initial version, portal 0.14.1 |
