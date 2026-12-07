# Task 2.5: Goals and comparisons

Status: Approved 2026-11-06 by Dillon, with every decision answered (see each decision; decision 2 adds last year's goal and result, decision 4 adds yearly website figures, decision 16 was reworded before approval). Phase 2 (docs/phases/phase-2-plan.md). A migration is expected (decision 12).

This task adds three things to the Reporting page: per-period totals calculated from the numbers already entered (events, rehearsals, enrollment, and the Task 2.3 participant numbers), goals for an organization's numbers in a period, and comparisons with the equivalent earlier period. It follows the calculation rules in handoff §6: tickets are not attendance, missing is not zero, comparisons use equivalent periods and the same definition, and a zero baseline reads "New", never a divide by zero. Charts follow docs/chart-styles-proposal.html (approved 2026-11-05).

It does not set any goal values. Goals are typed in by the people allowed to set them (decision 1); until then they are blank (decision 2).

## What exists to build on

| From | Holds | Used here for |
| --- | --- | --- |
| Task 2.1 reporting periods | Calendar years, fiscal years (July to June), seasons per AO, grant and custom periods | Which items fall in a period; which earlier period is equivalent |
| Task 2.2 metric catalog | Metrics with numbered versions; calculated metrics carry a formula in plain words | The definition each total and goal uses; whether two periods share a definition |
| Task 2.3 report_values | One entered number per organization, period, and metric (12 per year for website figures), each tied to its version | Goals and comparisons for entered numbers; Total participants and Percent from West Jordan |
| Task 2.4 program_items and item_values | Events and rehearsals with dates, Cancelled and Removed marks, and per-item counts tied to the version on the item's date | Per-period totals (criteria 3 to 6) |
| Task 2.4b enrollment_counts | Per AO and calendar year: total enrolled and each breakdown | Year-over-year comparison of enrollment |

The catalog already defines these per-period calculated metrics, which nothing shows yet: Activities, Rehearsals held, Fully free activities, Uses of each named venue (Open), Total participants, Percent of participants from West Jordan, and Funding request growth (which already states "N/A (new) when last year's request was zero or missing"). Task 2.4 decision 9 left the per-period totals for 2.5 and 2.8.

## Who

| Action | Administrator | AO leader (own AO) | Contributor (own AO) | CASWJ staff (every organization) | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See totals, goals, comparisons, and charts | Y | Y | Y | Y | N |
| Set or change a goal (while the report is not submitted) | Y | Y | N | N | N |
| Goal history | Y | Y | Y | Y | N |

Proposed (decision 1): setting goals uses the existing reports.submit key, so the people who sign off on an AO's numbers also set its goals. No new permission key. Enforced in the database.

## Acceptance criteria

### Per-period totals

1. On the Reporting page, with an organization and a period chosen, a new "Totals, goals, and comparisons" section shows each per-period total for that organization and period, with its name, unit, and the definition of the version in effect (as in Task 2.3). Totals are calculated, never typed; there is no field to type them.
2. Items count for a period when their date is on or after the period's start and on or before its end. This works for every period type, since every item has a date (decision 5).
3. Removed items (entered in error) are left out of every total and every comparison. Cancelled items are left out of Activities, Fully free activities, Rehearsals held, and every summed count, and are shown as their own line: "Cancelled: N events, N rehearsals" (decision 6).
4. Counted totals (decision 3):
   - Activities: events in the period that are not cancelled, not removed, and not auditions (Task 2.0 question 16). Rehearsals, including member classes, are not activities.
   - Fully free activities: Activities marked free. Events with free or paid not yet said are shown as "N not marked free or paid", never counted as either.
   - Rehearsals held: rehearsals in the period that are not cancelled and not removed.
5. Summed totals (new catalog metrics, decision 3; each the sum of a confirmed per-event count over the period's Activities): Total attendance, West Jordan residents at events, Non-West Jordan residents at events, Residency unknown at events, Free or discounted tickets used, Tickets sold, Complimentary tickets, Tickets issued, Tickets checked in. Each stays its own number; none is added to or shown as another (tickets sold is not attendance).
6. Missing is not zero in totals: a summed total counts only events where that number is entered and says so, for example "1,240 from 8 of 10 events; 2 not entered". A total with any event missing is marked "Incomplete". A total with any estimated value is marked "Includes estimates". When no event has the number entered, the total shows "Not entered", not 0.
6a. Yearly website figures (CASWJ only, calendar years; Dillon 2026-11-06 wants annual web traffic figures; details waiting on decision 4): yearly site visits are the sum of the twelve monthly numbers, marked Incomplete while any month is not entered. Yearly unique visitors cannot be added up from months (the same visitor comes back in different months), so it is typed once a year from Wix's yearly report (decision 4, confirmed by Dillon 2026-11-06: Wix reports unique visitors).

### Metrics added later (decision 16)

6b. When an administrator adds a metric on the Metrics page (Task 2.2), they choose "How the number gets into the portal": People type it in; From an import (finance spreadsheet, volunteer hours); Worked out from events or enrollment; or Calculated from other numbers. A metric set to "People type it in" appears on the Reporting page as a box to fill in, for the organizations and period type it names, with autosave, history, goals, and comparisons, and no programming. "Website unique visitors, yearly" is added this way in the migration.
6c. Back-dating: a metric's first version applies from the start (Task 2.2), and administrators can already add earlier periods (for example calendar year 2024) on the Reporting periods page (Task 2.1). So numbers for a new metric can be typed for past periods, and comparisons and goals work for them like any other. Numbers typed for a past period are marked in their history with who typed them and when, as today.
6d. A new metric set to "Calculated from other numbers" or "Worked out from events or enrollment" still needs a small programming change, since its formula is written in plain words for people to read. The Metrics page says so when an administrator picks either one.
7. Total participants and Percent of participants from West Jordan are shown from the Task 2.3 numbers using their catalog formulas, with N/A when an input is missing or (for the percent) when there are no participants.
8. Every total and percent is calculated on the server from records the person may see; nothing is calculated from data another organization owns. The same calculation serves Task 2.8.

### Goals

9. Next to each eligible number (decision 4), a person who may set goals can type a goal for that organization, period, and metric, and choose "At least" (more is better) or "At most" (less is better). Goals autosave exactly as in Task 2.3: Saving, Saved with the time, Not saved with Retry, typing kept on the device until confirmed, leave warning, restored after an interruption, cleared on sign-out.
10. No silent overwrite: each goal save names the version it changes; a stale save shows "Changed by [name] at [time] to [value]. Keep theirs / Use mine." Nothing is merged.
11. A blank goal means no goal (not zero) and shows "No goal set". A goal follows the metric's unit rules (whole counts, dollars to 2 decimals, percent 0 to 100). Each goal can carry a note up to 500 characters with the hint "Do not enter names".
12. Every goal change keeps who and when; each goal's history is visible from the goal. A goal is tied to the metric version in effect for the period, like the number it measures.
13. Progress is shown as facts only: the number, the goal, and the share of the goal reached (for example "82 of 100, 82%"). Status words are factual: "Goal reached" or "Not reached yet" for "At least"; "Within goal" or "Over goal" for "At most"; "No goal set"; "Not entered". Each status has an icon and words, never color alone. No "on track" or "watch" judgment mid-period (decision 7).
14. Lock: once the organization's report for that period is submitted, its goals are read-only until an administrator reopens it (Task 2.3 lock).
14a. Last period's goal (Dillon 2026-11-06, decision 2): next to each goal, the equivalent earlier period's goal and its result are shown, for example "Last year: goal at least 100, result 92, not reached". When the earlier period had no goal it reads "No goal last year". This is shown even when the definition changed, with the same "definition changed" note as criterion 17.

### Comparisons

15. Each number and total in the section shows the equivalent earlier period's number beside it, and the change. Equivalent periods (decision 8): a calendar year with the previous calendar year; a fiscal year with the previous fiscal year; a season with the same organization's previous season. Grant and custom periods show no comparison ("No equivalent period").
16. For a period that has not ended, the comparison is "so far": the same span of days of the earlier period, up to today's date in Utah (for example Jan 1 to Nov 6 in both years), labeled "So far, compared with the same dates last year". Entered per-period numbers (Task 2.3) and enrollment counts have no dates inside the period, so for them a "so far" comparison shows the earlier period's full number, labeled "Full year".
17. Same definition only: a change is shown only when both numbers use the same metric version. When they differ, both numbers are shown with "Not compared: the definition changed on [date]" and a link to the metric's versions. When a period's own items use more than one version (a definition changed during the period), its total is marked "Definition changed during this period" and not compared (decision 9).
18. Baselines, never a divide by zero:
    - Earlier number missing or no earlier period: "No earlier number" (N/A).
    - Earlier number 0 and this number above 0: "New".
    - Both 0: "No change".
    - This number missing: "Not entered".
    - Either side marked Incomplete (criterion 6): both numbers shown, "Not compared: data incomplete" (decision 10).
    - Otherwise: the difference and the percent change, rounded to one decimal place (for example "+42, up 12.5%").
19. Percents are compared in percentage points, not as a percent of a percent (for example "62.0% to 65.5%, up 3.5 points").
20. Enrollment (calendar years only): the total enrolled and each breakdown row show last year's count and the change, using the same rules. Rows that exist in only one year (a new ZIP, for example) read "New" or "None this year".
21. Funding request growth uses its catalog formula and shows "New" when last year's request was zero or missing, as the catalog already says.

### Charts

22. The section has three charts that follow docs/chart-styles-proposal.html (decision 11):
    - Goals: one meter per goal, using the Goals style, with the factual status from criterion 13.
    - Attendance so far, this period compared with the equivalent earlier period: running total by month, two lines, labels at the line ends.
    - Change from the earlier period: one bar per number, pink below zero, gray at zero, teal above, "New" written for a zero baseline, and nothing drawn for "Not compared" rows (they appear in the table with the reason).
23. Every chart: a title that says what it shows, the approved palette in its fixed order, text in navy or gray (never the series color), missing data in hatched gray and never drawn as zero, hover and keyboard tooltips, a "Show table" view with the same numbers, a legend when there are two or more series, and no motion when the device asks for reduced motion.
24. One organization at a time. The organization and period chosen at the top of the Reporting page change every chart together (decision 11).

### Privacy, isolation, and checks

25. WJYT and every AO: goals, totals, and comparisons are numbers for the organization and period only. No new field holds a person's name, contact, age, or address. No table, form, or import for individual youth records.
26. Isolation, in the database: nobody sees or changes another organization's goals or totals unless the Who table allows it; ended, suspended, or revoked access stops on the next request. Board reviewers and signed-out visitors see nothing.
27. Catalog: the new summed metrics from criterion 5 are added at version 1 as calculated, per period, calendar year, with their formulas in plain words, and marked Confirmed only if Dillon approves decision 3; otherwise they are not added.
28. Checked at desktop and 375 px, keyboard only, with a slow and a failing network, and with two browser sessions editing the same goal, following the approved form, table, status label, chart, and problem styles (anything new is marked proposed for Dillon). The comparison check needs an earlier period: a 2025 calendar year is added on dev through the Reporting periods screen, with made-up sample numbers, events, and goals typed during the check.
29. Automated tests: goal setting allowed and refused for each role, cross-organization refusal, conflict refusal, blank goal versus zero, unit rules, lock and reopen, goal history; totals leave out removed and cancelled items and auditions; missing counts not treated as zero and marked Incomplete; each baseline case in criterion 18 (missing, zero, both zero, incomplete, normal) with no divide by zero; percentage points for percents; version mismatch refused; definition changed within a period; equivalent period chosen correctly for each period type, including no comparison for grant and custom; "so far" date spans, including February 29. Existing tests still pass.
30. Docs current (data dictionary, permissions matrix, decision log, Phase 2 plan, handoff). Version 0.10.0, release row in dev after the push.

## Out of scope

Combined "All AOs" totals and charts (decision 11); "on track" or "watch" status during a period (decision 7); goals for single months of the website figures (decision 4); Uses of each named venue and Days of activity at a location (decision 13); a period figure for rehearsal participation rate or capacity utilization (decision 14); finance totals and volunteer hours (2.6 and 2.7; their numbers get goals and comparisons through the same rules once they exist); the draft annual summary (2.8); board review, scoring, and PDF (Phase 4); the home page completion thermometer (backlog); hiding small counts in shared summaries (Task 2.4b decision 10, open for 2.8 and Phase 4).

## Open decisions (proposed answer for each)

1. Who sets goals. Proposed: AO leaders for their own AO and administrators for every organization (the reports.submit holders); contributors and CASWJ staff see goals but do not set them. No approval step by CASWJ or the board in Phase 2. Open: whether CASWJ should set or approve AO goals (for example as part of the funding request), which would be a later change. Answered by Dillon 2026-11-06: yes, as proposed.
2. Goal values for the pilots. Proposed: the portal starts with no goals; WJS and WJYT leaders (or Dillon) type them when ready. Dev gets only made-up sample goals typed during the browser check. Nothing is pre-filled from any file. Answered by Dillon 2026-11-06: yes, as proposed, and show the previous year's goal and result (criterion 14a).
3. New summed totals. Proposed: add the nine summed metrics in criterion 5 to the catalog as calculated per-period metrics, each "Sum of [the per-event count] over the period's activities". They are needed for the annual report's "Estimated total attendance" (Task 2.0 annual report map) and the KPI MASTER attendance column. Open: does Total attendance include auditions? Proposed: no, since auditions are not public activities. Answered by Dillon 2026-11-06: as proposed, auditions not included.
4. Which numbers can have a goal. Proposed: any per-period number shown in the section whose metric is Confirmed and whose unit is count, dollars, hours, or percent, for periods of the metric's period type. Not for Open metrics (no confirmed definition), the status metric, per-event or per-rehearsal counts, or the monthly website figures (unique visitors cannot be added across months). Open: a yearly goal for website site visits, if Dillon wants one. Dillon 2026-11-06: agreed, and he wants annual figures for web traffic. Confirmed 2026-11-06 (Wix reports unique visitors): a calculated "Website site visits, yearly" (sum of the twelve months, criterion 6a) and an entered "Website unique visitors, yearly" typed once a year from Wix's own yearly report, both CASWJ only, both new catalog metrics, both able to have a goal and a comparison.
5. Totals for fiscal years and seasons. Proposed: totals are calculated for whatever period is chosen, since items have dates, and labeled with the period. Goals follow the metric's period type (calendar year for program counts, fiscal year for finance). Answered by Dillon 2026-11-06: yes, totals show for whichever reporting period is selected on the Reporting page.
6. Cancelled items. Proposed: left out of activity counts and every summed total, listed as their own "Cancelled" count (handoff §6 lists cancellations under Programs). Counts typed on an item before it was cancelled stay in its history but are not totaled. Answered by Dillon 2026-11-06: as proposed.
7. Goal status. Proposed: factual status only (Goal reached, Not reached yet, Within goal, Over goal). The approved chart styles name "on track, watch, over", but calling a number "on track" in the middle of a year needs a rule (for example straight-line pace through the year) that CASWJ has not set. Open: Dillon defines that rule, or it stays out. Answered by Dillon 2026-11-06: not yet. Factual status only; no "on track" rule.
8. Equivalent periods. Proposed: same kind only (calendar with calendar, fiscal with fiscal, season with the same organization's previous season by start date). Grant and custom periods have no automatic comparison. Comparing a calendar year with a fiscal year is never offered. Answered by Dillon 2026-11-06: as proposed.
9. Definition changes. Proposed: any new version of a metric stops comparisons across it, with the reason shown. Note: the four rehearsal metrics moved to version 2 on January 1, 2026, so 2025 rehearsal numbers (if ever entered) will not be compared with 2026. Open: whether an administrator may mark a new version "comparable with earlier versions" (for example a rename only); proposed not in 2.5. Answered by Dillon 2026-11-06: no comparison across a definition change, and no "comparable" override.
10. Incomplete totals. Proposed: when either period's total has events with the number not entered, both numbers are shown but no change or percent is given, so a gap never looks like a drop. Estimates count as entered and are labeled. Answered by Dillon 2026-11-06: as proposed.
11. Charts and their scope. Proposed: the three charts in criterion 22, one organization at a time, drawn the same way as the approved proposal (no new chart library to install or maintain). The "All AOs" view in the proposal adds organizations together and is left for 2.8 or later. Answered by Dillon 2026-11-06: as proposed. Dillon 2026-11-06 also wants customizable dashboards by business area (marketing, finance, development, impact, and others) later; proposed: 2.5 builds each chart as a reusable piece so a later dashboard task can reuse it. Dashboards themselves are not in 2.5 (backlog).
12. Migration. Proposed: one migration that adds a goals table with history (row-level security; reports.submit to change, the Task 2.3 readers to read; locked with the report), the save-goal function with the conflict check, read functions for totals and comparisons that respect each person's access, and the catalog additions from decision 3. No seed data and no roles change. Dev dry run and apply at Checkpoint 2. Answered by Dillon 2026-11-06: as proposed (the catalog additions include the yearly website figures if decision 4 is confirmed).
13. Uses of each named venue. The metric is Open (its use types event, audition, and exhibit are not mapped to the portal's activity types). Proposed: leave it out of 2.5; settle the mapping in 2.8 together with "Days of activity at a location" (Task 2.4 decision 11), now that Dillon's six venues are on dev. Answered by Dillon 2026-11-06: left for later, as proposed.
14. Period rehearsal participation rate and capacity utilization. The catalog defines both per item only. A period figure needs a formula (for example total present divided by total called, or the average of each rehearsal's rate, which give different answers). Proposed: not in 2.5; per-item figures stay as they are. Open: Dillon picks a formula if a period figure is wanted (handoff §6 warns that seats filled at events are not venue use over time). Answered by Dillon 2026-11-06: left for later, as proposed.
15. Rounding. Proposed: percent change and percents to one decimal place (as utilization is shown today); counts as whole numbers; dollars to the cent. Answered by Dillon 2026-11-06: as proposed.
16. Adding metrics later (Dillon 2026-11-06: wants to add new metrics in the portal later, with back-dated periods). Today the Reporting page shows a fixed list of five numbers to fill in, so a metric an administrator adds on the Metrics page would not appear anywhere to type into. Proposed (reworded 2026-11-06 after Dillon found "Typed on the Reporting page" unclear): each metric gets a setting "How the number gets into the portal" with four choices: People type it in; From an import; Worked out from events or enrollment; Calculated from other numbers. Every existing metric is set to match how it works today (the five typed numbers and "Website unique visitors, yearly" are "People type it in"). The Reporting page then shows a box for every confirmed, not-retired "People type it in" metric that matches the organization and period type. Adding earlier periods already works (Task 2.1), so numbers can be typed for past years. Adds one setting to the catalog in the 2.5 migration. Approved by Dillon 2026-11-06 as reworded.

## Results (2026-11-06)

- Dry run showed only 20261106000004_goals_comparisons.sql (no seed, no roles); applied. Migration list: 19 of 19 match. Read-only check: 59 metrics (calculated 11, events 36, import 6, typed 6); 2 new functions (save_report_goal, item_totals); 2 read policies on the goal tables; no public table without row-level security; 13 total roles; 0 goals before the check.
- Tests: 194 database (9 new in tests/db/goals-comparisons.test.mjs; catalog counts in three earlier test files updated from 48 to 59) and 65 app (5 new in tests/app/compare.test.ts, 1 new in tests/app/reporting.test.ts); typecheck and production build pass.
- Browser, as administrator, on localhost against dev, with made-up values:
  - Calendar year 2025 added on Reporting periods. A sample 2025 event (Sample Spring Concert 2025, Apr 12, 2025: attendance 180, West Jordan 100, other 50, tickets sold 150) and a 2025 attendance goal (at least 300).
  - WJS 2026, so far (Jan 1 to Nov 6 in both years): Activities 1 against 1, "No change"; Attendance 250 against 180, "+70, up 38.9%"; Rehearsals held "Not compared: the definition changed on Jan 1, 2026"; Fully free activities "Not compared: data incomplete" (2025 event not marked free or paid); tickets with no 2025 number "No earlier number".
  - Goals typed in Set goals and autosaved: Activities at least 10 ("Not reached yet", 1 of 10, 10.0%), Attendance at least 200 ("Goal reached", 125.0%), Complimentary tickets at most 15 ("Over goal"; At most ticked with the keyboard). Last year's goal and result: "Last year: goal at least 300, result 180, not reached yet".
  - Charts: goal meters with status words; attendance running totals for 2026 and 2025 by month, with a keyboard-focus tooltip ("2025, May: 180"); change rows with teal bars and the reason for each row not compared; Show table on each.
  - Lock: submitting WJS 2026 made goals read-only with the notice; reopening (reason required) brought Set goals back.
  - CASWJ 2026: Website unique visitors, yearly appears as a box to type into (no special code), and the yearly rows show in the totals.
  - Enrollment "Compared with 2025" lists each count with 2025, 2026, and the change.
  - Metrics page: "How the number gets into the portal" on the add form, the label form, and the metric page.
  - 375 px: no sideways page scroll (the totals table scrolls inside its box), every control at least 44 px tall.
- Found and fixed during the check: goals did not show in the table because a Data API filter on two periods returned none on dev (now read by organization and filtered in code); row names used the column-heading style; the change chart's text was too small, so it is now drawn as rows; the 2025 attendance line was drawn as zero when nothing was entered (now not drawn, with a note); the "Definition" toggles were under 44 px.
- Not checked in the browser: a slow or failing network and two sessions on one goal (goals use the same entry code as Tasks 2.3 to 2.4b, which passed those checks; the conflict refusal is covered by a database test), non-administrator views (covered by database tests for each role), and fiscal-year and season comparisons with real earlier periods (covered by app tests).
- Dev now holds calendar year 2025, the sample 2025 event, and four made-up goals (three for WJS 2026, one for WJS 2025). The WJS 2026 report is reopened.
