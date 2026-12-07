# Task 2.1: Reporting periods

Status: Approved by Dillon 2026-11-05, decisions as proposed. Built; migration 20261105000006 applied to caswj-portal-dev and verified; browser-checked 2026-11-05. Phase 2 (docs/phases/phase-2-plan.md).

Every Phase 2 number belongs to a period: program data to a calendar year (January to December), budgets to a fiscal year (July 1 to June 30), and some AOs report by artistic season or by grant period (docs/phase-2-inputs.md, handoff §6). This task adds the list of periods that later tasks (2.3 to 2.8) attach numbers to. It adds no reporting data.

## Who and what

- Administrators add, edit, and archive periods on a new Reporting periods page (in the menu for administrators only).
- Everyone signed in can see the periods (they are not sensitive, and entry screens need them later).
- Sample data only in tests. In dev, nothing is seeded: Dillon adds the real periods through the page after the build (calendar years, fiscal years, the pilots' seasons). These are settings, not personal records.

## Period types

| Type | Belongs to | Dates | Overlap rule |
| --- | --- | --- | --- |
| Calendar year | All organizations | Exactly January 1 to December 31 | One per year |
| Fiscal year | All organizations | Exactly July 1 to June 30 | One per fiscal year |
| Season | One organization | Any start and end the administrator enters | Seasons of the same organization cannot overlap |
| Grant period | CASWJ or one organization, with the grant's name | Any start and end | May overlap (several grants run at once) |
| Custom | CASWJ or one organization | Any start and end | May overlap |

## Acceptance criteria

1. An administrator can add a period of each type. Calendar and fiscal years are added by choosing the year; the dates and name fill in (names "2026" and "FY 2026-2027").
2. The database refuses: an end date before the start date; a calendar or fiscal year with other dates; a second calendar or fiscal year for the same year; overlapping seasons for one organization; a season or grant period for an inactive organization.
3. An administrator can edit a period's name and dates (same rules) and archive or restore it. Periods are never deleted. Archived periods are hidden from choices later but stay in lists, marked Archived.
4. Every add, edit, archive, and restore is in the history with who and when (existing audit trigger).
5. Only administrators can change periods, enforced in the database. AO leaders, contributors, CASWJ staff, board reviewers, and signed-out visitors are refused, including direct database calls. Everyone signed in can read them.
6. The page lists periods grouped by type, newest first, with organization, dates, and status, and a filter by organization. Problem messages use the approved problem style and say which rule was broken in plain words. Saving shows a busy state; the button cannot be pressed twice (docs/loading-feedback.md).
7. Dates are plain calendar dates (no time of day), shown like "Jul 1, 2026". "Today" is Utah time, as elsewhere in the portal.
8. Checked at desktop and 375 px, keyboard only; no sideways scroll.
9. Automated tests: each refusal in criterion 2; administrator changes allowed and recorded; every other role refused; everyone signed in can read; archive and restore. Existing tests still pass.
10. Docs current: data dictionary, permissions matrix, decision log, Phase 2 plan, handoff. Version 0.5.0, release row in dev after the push.

## Out of scope

Entering any numbers (2.3 onward), goals (2.5), week-by-week views (weeks will run Sunday to Saturday when a screen needs them), locking a period after a report is submitted (Phase 4), and reminders or deadlines.

## Open decisions (proposed answer for each)

1. Who manages periods. Proposed: administrators only. CASWJ staff enter data (Phase 2 decision 2) but do not change setup.
2. Calendar and fiscal years: one shared set for all organizations, or per organization? Proposed: one shared set; seasons and grant periods carry the organization.
3. Overlap. Proposed: as in the table. The Phase 2 plan said "no overlap within the same type"; grant and custom periods are the exception because several grants can run at once.
4. Fiscal year name. Proposed: "FY 2026-2027" (the budget files use "2026-2027" and "FY27"; the long form avoids confusion).
5. Editing dates later. Proposed: allowed now, with history. When numbers attach to periods (2.3), changing dates of a period that has numbers is reconsidered in that task's criteria.
6. Season dates for the pilots. Proposed: Dillon enters WJS and WJYT seasons in dev through the page after the build, or sends the dates and an administrator session enters them during the browser check with his OK.

## Results (2026-11-05)

- Dry run showed only 20261105000006_reporting_periods.sql (no seed, no roles); applied. Read-only check: 14 of 14 migrations, row-level security on, 3 policies, table empty before the check.
- Tests: 133 database (4 new in tests/db/reporting-periods.test.mjs) and 37 app (2 new in tests/app/periods.test.ts); typecheck and build pass.
- Browser, as Dillon Workman (test) (CASWJ staff and WJS contributor): no menu item; /periods says only administrators can open it.
- Browser, as administrator, with Dillon's OK: added 2026 and FY 2026-2027 (names and dates filled in); a second 2026 was refused with "That year is already on the list" and nothing saved; FY 2026-2027 archived and restored; 2026 saved. History shows all five changes by Dillon Workman.
- 375 px: no sideways scroll; every field labeled; every button at least 44 px. Seasons not added: they wait for Dillon's WJS and WJYT dates.
- Dev now holds two real periods: 2026 and FY 2026-2027.
