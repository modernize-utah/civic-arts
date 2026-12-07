# Task 2.2: Metric catalog

Status: Approved by Dillon 2026-11-05, decisions as proposed. Built; migration 20261105000007 (with the starting list) applied to caswj-portal-dev and verified; browser-checked 2026-11-05. Phase 2 (docs/phases/phase-2-plan.md).

The catalog says what each reported number means before anyone enters one. Later tasks attach numbers to a metric and a reporting period (2.3 to 2.8). This task stores definitions only; it adds no numbers and calculates nothing.

## What each metric holds

| Field | Meaning |
| --- | --- |
| Name and area | For example "Attendance per event", area Attendance (areas: Programs, Attendance, Participation, Volunteers, Finance, Locations, Venues, Compliance, Website) |
| Definition | Plain words, from the CASWJ files or Dillon's guide; nothing invented |
| Unit | Count, Percent, Dollars, Hours, or Status (Complete, In progress, Incomplete) |
| Entered or calculated | Entered numbers come from people or imports; calculated ones have a formula in plain words (calculated in later tasks) |
| Reported by | Each AO, or CASWJ only (for example the website figures) |
| Source | Where the number comes from today (for example the AO event attendance sheet, Clockify, Wix reports) |
| Frequency | Per event, per rehearsal, monthly, or per period |
| Period type | Calendar year, fiscal year, season, or any |
| Status | Confirmed or Open (an open metric can be seen but is marked "definition not confirmed") |
| Version | Starts at 1; a new version each time the meaning changes |

## Acceptance criteria

1. The starting list (Appendix) is in the catalog after the migration, each metric with its status from docs/phase-2-inputs.md. No metric outside that list.
2. Everyone signed in can open a new Metrics page and see the catalog grouped by area, with unit, entered or calculated, reported by, frequency, period type, status, and current version. A filter by area and by status.
3. Administrators can add a metric, change it, and retire or restore it. Metrics are never deleted.
4. Changing the definition, unit, formula, entered or calculated, or period type creates a new version with a short reason (required) and the date it takes effect. Earlier versions stay readable on the metric's page, so numbers entered under an old definition keep it. Name, area, source, frequency, reported by, and status changes are kept in the history but do not create a version.
5. Only administrators change the catalog, enforced in the database; everyone else (AO leaders, contributors, CASWJ staff, board reviewers) is refused, including direct database calls. Signed-out visitors see nothing.
6. The database refuses: an empty name or definition; a duplicate name; a unit or area outside the lists; a calculated metric without a formula; a new version without a reason.
7. No metric records anything about an individual person. WJYT stays counts only (every metric is a count or total for an organization and period).
8. Every change is in the history with who and when.
9. Checked at desktop and 375 px, keyboard only; follows the approved form, table, and status label styles.
10. Automated tests for criteria 1 and 3 to 8; existing tests still pass. Docs current (data dictionary, permissions matrix, decision log, Phase 2 plan, handoff). Version 0.6.0, release row in dev after the push.

## Out of scope

Entering numbers (2.3), events and rehearsals (2.4), goals and comparisons (2.5), budget lines (2.6, see decision 5), the volunteer task and activity type lists (2.4 and 2.7), and running any formula.

## Open decisions (proposed answer for each)

1. Starting list in the migration. Proposed: yes. The migration adds the Appendix list (definitions only, no personal data), like the onboarding starting lists in Task 5b. The dry run will show this migration only; the list is expected data, not a surprise.
2. What makes a new version. Proposed: as in criterion 4 (meaning changes make a version; labels do not).
3. Open formulas (KPI MASTER revenue split, venue use list, in-kind rate source). Proposed: listed with status Open and the question in the definition; not calculated anywhere until Dillon confirms.
4. Who sees the catalog. Proposed: everyone signed in; definitions are not sensitive and help people enter the right numbers.
5. Budget lines. Proposed: the catalog holds the totals (earned income, public support, private support, operating revenue, operating expenses, in-kind); the individual Budget Template lines come with the budget import in 2.6.
6. Name of the page. Proposed: "Metrics" in the main menu for everyone.

## Appendix: starting list

From docs/phase-2-inputs.md (Metric list), definitions in plain words. E = entered, C = calculated. All reported by each AO unless marked CASWJ.

| Area | Metric | Unit | E or C | Frequency | Period | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Programs | Activities (each session counts once; a 12-week class is 12) | Count | C (from events, 2.4) | Per period | Calendar year | Confirmed |
| Programs | Rehearsals held | Count | C (from rehearsals, 2.4) | Per period | Calendar year | Open |
| Programs | Participants present at a rehearsal | Count | E | Per rehearsal | Any | Open |
| Programs | Participants expected or enrolled for a rehearsal | Count | E | Per rehearsal | Any | Open |
| Programs | Rehearsal participation rate (present divided by expected) | Percent | C | Per rehearsal | Any | Open |
| Attendance | Attendance per event (every attendee each time, no de-duplication) | Count | E | Per event | Calendar year | Confirmed |
| Attendance | West Jordan residents at the event | Count | E | Per event | Calendar year | Confirmed |
| Attendance | Non-West Jordan residents at the event | Count | E | Per event | Calendar year | Confirmed |
| Attendance | Residency unknown (attendance minus the two counts) | Count | C | Per event | Calendar year | Confirmed |
| Attendance | Venue capacity for the event | Count | E | Per event | Any | Confirmed |
| Attendance | Capacity utilization (attendance divided by capacity) | Percent | C | Per event | Calendar year | Confirmed |
| Attendance | Fully free activities | Count | C (from events) | Per period | Calendar year | Confirmed |
| Attendance | Free or discounted tickets actually used | Count | E | Per event | Calendar year | Confirmed |
| Participation | Participants who live in West Jordan (unique people) | Count | E | Per period | Calendar year | Confirmed |
| Participation | Participants from other communities (unique people) | Count | E | Per period | Calendar year | Confirmed |
| Participation | Total participants | Count | C | Per period | Calendar year | Confirmed |
| Participation | Percent of participants from West Jordan | Percent | C | Per period | Calendar year | Confirmed |
| Volunteers | Volunteer hours | Hours | E (import, 2.7) | Monthly | Calendar year | Confirmed |
| Volunteers | Unique volunteers | Count | C | Per period | Calendar year | Confirmed |
| Volunteers | Volunteer entries | Count | C | Per period | Calendar year | Confirmed |
| Volunteers | In-kind value of volunteer time (hours times rate) | Dollars | C | Per period | Calendar year | Open (rate source each year) |
| Finance | Total earned income | Dollars | E (budget, 2.6) | Per period | Fiscal year | Confirmed |
| Finance | Total public support | Dollars | E (budget, 2.6) | Per period | Fiscal year | Confirmed |
| Finance | Total private support | Dollars | E (budget, 2.6) | Per period | Fiscal year | Confirmed |
| Finance | Total operating revenue | Dollars | C | Per period | Fiscal year | Confirmed |
| Finance | Total operating expenses | Dollars | E (budget, 2.6) | Per period | Fiscal year | Confirmed |
| Finance | In-kind donations (kept apart from revenue and expenses) | Dollars | E (budget, 2.6) | Per period | Fiscal year | Confirmed |
| Finance | CASWJ funding request | Dollars | E | Per period | Fiscal year | Confirmed |
| Finance | Funding request growth (N/A when the earlier request is zero) | Percent | C | Per period | Fiscal year | Confirmed |
| Finance | Contributed revenue | Dollars | C | Per period | Any | Open (which lines count) |
| Finance | Self-generated revenue | Dollars | C | Per period | Any | Open (formula) |
| Locations | Days of activity at a location | Count | E | Per period | Fiscal year | Confirmed |
| Venues | Uses of each named venue | Count | C (from events) | Per period | Calendar year | Open (venue list) |
| Compliance | Leadership compliance status (Complete only when every key volunteer has every item) | Status | C (from onboarding) | Per period | Calendar year | Confirmed |
| Website | Site visits (CASWJ) | Count | E | Monthly | Calendar year | Confirmed (Wix report name open) |
| Website | Unique visitors (CASWJ) | Count | E | Monthly | Calendar year | Confirmed (Wix report name open) |

## Results (2026-11-05)

- Dry run showed only 20261105000007_metric_catalog.sql (no seed, no roles); applied. Read-only check: 15 of 15 migrations; 36 metrics, 36 versions, 8 Open (the four rehearsal metrics, in-kind value, contributed revenue, self-generated revenue, venue uses); 5 policies. (Checkpoint 1 said 7 Open; the list itself always had 8.)
- Tests: 138 database (5 new in tests/db/metric-catalog.test.mjs) and 40 app (3 new in tests/app/metrics.test.ts); typecheck and build pass.
- Browser, as administrator: Metrics in the menu; catalog of 36 in nine areas; Open filter shows the 8; Website filter shows the two CASWJ-only metrics; Capacity utilization page shows version 1, its formula, and its version list; retire, restore, and an unchanged label save worked, each with its message, and stayed at version 1; history shows the three changes by Dillon Workman. No new version or metric was added to dev.
- 375 px: no sideways page scroll (wide tables scroll inside their frame); every field labeled; every button at least 44 px.
- Not checked in the browser: a non-administrator view (covered by database tests; the forms render only for administrators).
