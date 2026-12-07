# Task: Step 6. Lock the five old tables still writable with the public key

Status: shipped as 0.27.1 on 2026-11-16 (Checkpoint 3 approved by Dillon; run on production and verified). Criteria approved at Checkpoint 1, 2026-11-16.

Source: GitHub issue #43 (backlogged by Dillon at Task 5.1 Checkpoint 3, 2026-11-15). Chosen as Step 6 by Dillon on 2026-11-16 (docs/now.md).

## The problem

Production (caswj-portal-prod) still holds five tables from the old tools project that came before the portal: `events`, `event_tasks`, `performances`, `settings`, `template_tasks`. Each has row-level security on, but its only policy is "Allow all" (every command, using true, check true), and anon (signed out) and authenticated (signed in) hold every table privilege. These grants come from supabase/production/tools-access.sql (2026-11-10). So anyone holding the public key, which ships in the portal's own pages, can add, change, delete or empty these tables.

Known facts (read-only checks of production, 2026-11-12 and 2026-11-15; docs/session-handoff.md): 2 events, 36 event tasks, 2 performances, 91 template tasks, settings empty. The portal's own code does not read or write any of them (searched app, lib, components, supabase on 2026-11-16). They look like the old intern event-planning prototype (docs/phases/agenda-builder-inspection.md). They exist only on production. Dev has no copy.

## Decisions (Dillon, question window, 2026-11-16)

1. Lock level: read-only, the same as the agenda tables in Step 2 (supabase/production/agenda-tables-lock.sql). Rows are kept. They may be inspected later for Phase 3 events or the Phase 6 marketing timeline.
2. Still in use: Dillon knows of no tool that still saves to these tables. If something does break, the undo script puts access back.
3. Release: patch 0.27.1, with a release row in docs/progress.md, as for every ship. No app code changes.

Approach (Claude's call, following the Step 2 pattern): one production-only script that revokes the write privileges, plus an undo script. Not chosen: removing all access (Dillon chose read-only) and deleting the tables (cannot be undone; rows could still matter for Phase 3 or 6). The "Allow all" policies are left in place. Without insert, update or delete privileges a policy cannot allow a write, so changing the policies would add risk and gain nothing.

## Acceptance criteria

1. A read-only look at production, just before the script is written, lists for each of the five tables: row count, row-level security on or off, its policies, and the privileges anon and authenticated hold. It also lists any grants to PUBLIC and any triggers. If anything differs from the problem described above (another table, different privileges, rows written since 2026-11-15, or a grant to PUBLIC), stop and ask Dillon before going on.
2. A new production-only script, supabase/production/old-tables-lock.sql, written like agenda-tables-lock.sql: a comment with the before state from criterion 1, the after state, what is not changed, and the undo file name. It runs in one transaction.
3. The script revokes insert, update, delete, truncate, references and trigger on `events`, `event_tasks`, `performances`, `settings` and `template_tasks` from anon and authenticated. Select stays. No rows, policies, triggers, other tables, other roles (service_role, postgres) or dev are touched.
4. An undo script, supabase/production/old-tables-lock-undo.sql, grants back exactly the privileges criterion 1 found, and nothing more.
5. No migration file and no dev change. These tables exist only on production, so Checkpoint 2 (dev) has nothing to apply. The production run is approved at Checkpoint 3.
6. package.json goes to 0.27.1, and docs/progress.md gets a 0.27.1 release row ("old tools tables events, event tasks, performances, settings, template tasks made read-only for the public key; no screen changes").
7. After the run, verified on production (criteria 8 and 9). Issue #43 is closed with the commit that shipped it.

## What could go wrong

- An unknown tool still saves to these tables (for example a copy of the intern prototype). Its saves would fail with "permission denied". Mitigation: criterion 1 looks for rows written since 2026-11-15, and the undo script puts access back in one run.
- The script touches more than the five tables, or removes select so old data can no longer be read. Mitigation: the table list is written out in full, criterion 8 checks select still works, and the code review checks the script.
- The privileges differ from what was seen on 2026-11-15, so the undo would not restore the true before state. Mitigation: criterion 1 records the live state, and the undo script is written from it.
- The script runs on dev by mistake. Harmless (these tables do not exist there, so it fails without changing anything). The run is still checked against the project name caswj-portal-prod first.
- Signed-in portal users lose something. The portal does not use these tables (checked in code), so nothing visible changes.

## How it will be checked, and as which roles

8. Database, as the roles the public key acts as (anon and authenticated), on production after the run: each of the five tables shows only select for both roles in the privilege list. A read of `events` with the public key returns 200 and the same row count as before. An update or delete on each table, with a filter that matches no row, is refused with 42501 permission denied. This is how Step 2 was checked.
9. Row counts for all five tables are the same before and after.
10. Portal, as an administrator: the signed-in Home page and one other page still load on portal.wjarts.org after the run (smoke check; the portal does not use these tables). No Playwright role checks are needed because no screen or permission in the portal changes. Non-administrator roles are not checked, for the same reason.
11. Before Checkpoint 3: /code-review on the diff against main, and the supabase-postgres-best-practices skill applied to the script (grants and privileges).

## After shipping

- [x] Release row 0.27.1 in docs/progress.md; Progress line updated; CASWJ Portal Progress page republished.
- [x] Decision log entry: the five old tables are read-only for the public key (Dillon, 2026-11-16), with the script and undo names.
- [x] Help guides: no screens or permissions the guides describe change, so there is nothing to update. Offer it anyway at Checkpoint 3, as CLAUDE.md requires.
- [x] Issue #43 closed with the commit.
- [x] docs/now.md: Step 6 moved to Done; docs/session-handoff.md note.
