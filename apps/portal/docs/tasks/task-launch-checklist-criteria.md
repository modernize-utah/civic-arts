# Task: Launch checklist (administrators)

Status: Approved by Dillon 2026-11-12 (Checkpoint 1), decisions 1 to 3 as recommended. Email reminders, which Dillon asked for at the same time, are a separate task (docs/tasks/task-email-reminders-criteria.md); the launch checklist gets a step for them once that is built.

Source: Dillon, 2026-11-12: "Build a launch checklist into the app that I can use to test features as an administrator and make all the imports. It should auto track my actions and check things off the list to prepare for announcement to the groups and send invites to all initial users. Check the email connection for reminders."

## What exists today (checked in the code, 2026-11-12)

- Email: sign-in codes go out through Supabase's email connection with portal@wjarts.org (set up on dev and production 2026-11-11). It works: Dillon signed in with emailed codes on both. The portal sends no other email.
- Reminders: shown only inside the portal (Home lists check-ins due). There are no email reminders, as decided on 2026-11-07 ("reminders in the portal first").
- Invitations: "inviting" someone means adding their email to the sign-in list. The sign-in list has an unused "invited" date. The portal sends no invitation email. The approved leaders import (docs/tasks/task-leader-import-criteria.md, Part C) says the agent drafts a welcome email and Dillon sends it himself.
- Records that already show progress: organizations, roles, positions, memberships, the sign-in list, reporting periods and report dates, budget imports and sheet links, volunteer imports, enrollment counts, venues, onboarding items, View as sessions, and the change history (audit_events).

## Scope

A Launch page for system administrators only, on production and dev. It lists every step before announcing the portal to the AOs. Steps tick themselves when the portal's own records show them done. The rest are ticked by hand, with who and when kept.

## Acceptance criteria

### The page
1. A new "Launch" page in the menu, visible only to system administrators. Access is enforced in the database, not only by hiding the link.
2. Steps are grouped into sections, each showing "N of M done". The page shows the overall count and what is left.
3. Each step shows its status: Done (automatic), Done (ticked by [name], [date]), Not done, or Needs attention (for example, an import that failed). It has a link straight to the page where the step is done.

### Steps that tick themselves (from existing records, no new tracking)
4. Setup: all ten organizations exist; the five roles exist; reporting periods for the current calendar and fiscal year exist; the 2026 report dates are set.
5. Imports, each shown per AO where it applies:
   - Leaders import done (people with memberships in each AO).
   - Budget imported or Budget & Actuals sheet linked for the current fiscal year.
   - Volunteer hours imported for the current year.
   - Enrollment counts entered for the current year.
   - Venues entered.
   - Onboarding items and groups set up.
   A failed import shows as Needs attention with its error.
6. Testing as administrator: each role viewed at least once with View as (AO leader, Contributor, CASWJ staff, Board reviewer). Ticked from View as sessions.
7. Sign-in list: every person with a membership has a sign-in email; nobody on the list lacks a membership. Shows the count.

### Steps ticked by hand
8. Feature checks a person must look at:
   - monthly check-in
   - annual report
   - budgets
   - volunteer hours
   - Help page
   - Privacy and Terms (effective date set)
   - phone width
   Each tick keeps who and when, can be unticked with a reason, and the history is kept.
9. Announcement: the welcome email is drafted and approved by Dillon; Dillon sends it himself and ticks "Announcement sent", with the date. Ticking it records the invited date on every sign-in list entry that existed at that moment.
10. Before launch: the first production database export is saved (production setup guide step 16), and the Help guides are current for the released version.
10a. Added 2026-11-16 (email reminders criterion 25), not built yet: "Reminder emails ready": on production, a scheduled run key is made and in Vercel, roles are ticked for check-in reminders, one test reminder reached Dillon, and Dillon gave the production go-ahead before reminder emails are switched On. The Personal reminders switch (email reminders Part 2, 0.27.0) is checked at the same time: it is On by default, so personal reminders start going out when reminder emails are switched On. Adding it to the page is a reviewed change to lib/launch.ts and the launch_ticks step list (its own small task).

### Data and safety
11. One new table for the hand ticks (step key, ticked by, ticked at, unticked by, unticked at, reason). Change history through the existing audit trigger. Row-level security: system administrators only. No change to any other table.
12. The page sends no email and imports nothing itself. It only reads records and stores ticks.
13. Step names and their checks are listed in code, so adding a step is a reviewed change.

## Out of scope (each needs its own approval)
- Sending invitation or reminder emails from the portal. If wanted later, that is a new task: a sender (Supabase's email connection only sends sign-in emails), templates, an opt-out, and a log of what was sent. Recommended: a backlog issue, after launch.
- Running real imports. The leaders import is agent-run with Dillon's approval of a dry run (already approved). Budget, volunteer and enrollment imports are done by administrators on their pages, as today.

## Open decisions
1. Should page visits tick the feature checks in item 8 automatically? That would mean a new log of which pages each administrator opens. Recommended: no. One click per check is clearer, and it does not record browsing.
2. Should the checklist also run on dev for rehearsal? Recommended: yes. Same page and steps; dev shows "dev" in the title. The real checklist is the one on production.
3. Which items count as "initial users"? Recommended: everyone imported by the leaders import plus CASWJ staff and Board reviewers that Dillon adds by hand. Not AO members (Contributors) beyond the leaders CSV.

## Checkpoints
- Checkpoint 2: one migration (the ticks table and its security), dry run then apply on dev.
- Checkpoint 3: ship; then a separate production migration approval, as before.

## How it will be checked
Database tests: only system administrators can read and write ticks; another role is refused even with a direct query; unticking keeps history. App tests for each automatic check. Browser check on dev as administrator, and a View as Contributor check that the page and menu link are absent.

## Built (2026-11-12, branch claude/progress-audit-2026-11-12; not shipped, migration not applied)

- Migration supabase/migrations/20261112000007_launch_checklist.sql: table launch_ticks (row-level security, administrators read only; audit and View-as triggers; one open tick per step), functions tick_launch_step, untick_launch_step, and launch_facts (all refuse non-administrators). Not applied to dev or production: Checkpoint 2 is next.
- Steps listed in lib/launch.ts (26 steps in 7 sections: Setup 4, Imports 6, Testing as administrator 4, Sign-in list 1, Feature checks 7, Before launch 2, Announcement 2). Page app/(portal)/launch, menu link "Launch" (administrators only, Rocket icon), messages in lib/admin/messages.ts. Help: a draft "Launch checklist" section in docs/guide/administrators.md (version 1.4 draft, for Dillon's review at Checkpoint 3), needed because every menu page must have a guide section (tests/app/help.test.ts).
- Tests: 6 database tests (tests/db/launch-checklist.test.mjs) and 8 app tests (tests/app/launch.test.ts). All 287 database and 124 app tests, typecheck, and the production build pass.
- Checked without signing in: the page's markup rendered in Chromium with the real app/tokens.css and app/globals.css at 1280 and 375 px: no sideways scroll, buttons 44 px tall. A long "ticked by" badge overflowed at 375 px; the name and date now sit on their own line under "Done (ticked)".
- Not checked: the real page signed in on dev (needs the migration on dev and Dillon's sign-in), and a View as Contributor check that the page and link are absent (criterion "How it will be checked").

Choices made while building, for Dillon's review (none changes an approved decision):
1. "Done" for per-organization steps (leaders, budgets, enrollment) means every active artistic organization has it; the detail names the ones still missing. Open: whether some AOs are exempt from a step (for example enrollment for an AO with no enrollment form).
2. Volunteer hours is done when an import exists for this calendar year (the Clockify file covers all AOs at once); the detail lists AOs with hours.
3. Needs attention: the last budget import for an AO, or the last volunteer import, had rows with problems. Failed contact imports are not a launch step.
4. "Ten organizations" is checked as at least one CASWJ organization and nine active AOs (production start script). Dev has fewer, so it shows Not done there.
5. Report dates use the newest report year. Ticking "Announcement sent" skips revoked sign-in entries, and unticking it keeps the invited dates already recorded.
6. The page reads facts through one administrator-only function instead of many table reads, so the checks run under the database's own rules.
