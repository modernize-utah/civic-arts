# Task 2.8: Draft annual summary

Status: Approved 2026-11-06 by Dillon (Checkpoint 1), with every decision answered or accepted as proposed (see each decision; the Board sees the combined view, finance totals included). Phase 2 (docs/phases/phase-2-plan.md). One small migration expected (decision 10). Built together with the other approved Phase 2 tasks.

This task adds a read-only "Draft annual summary" for one organization and one year, and a combined CASWJ view adding every organization together. It gathers what Tasks 2.3 to 2.7 already hold: reported numbers, events and rehearsals, enrollment, goals and comparisons, budget and actuals, and volunteer hours. Gaps show as gaps. Every page says "Draft, not certified". It reaches the Phase 2 milestone: both pilots can produce a draft annual summary.

It does not certify, score, review, finalize, or make a PDF (Phase 4), and it adds no new numbers of its own beyond the ones listed here.

## What it pulls together

| Section | From | Period |
| --- | --- | --- |
| Programs: activities, fully free activities, rehearsals held, cancelled | Task 2.4, totals from Task 2.5 | Calendar year |
| Attendance: total, West Jordan, other, unknown, tickets (each its own number), free or discounted tickets used | Tasks 2.4 and 2.5 | Calendar year |
| Participants: total, West Jordan, other, percent from West Jordan | Task 2.3 | Calendar year |
| Enrollment counts and breakdowns | Task 2.4b | Calendar year |
| Volunteer hours, unique volunteers, entries, by month and task category | Task 2.7 | Calendar year |
| Goals and last year's comparison for every number above | Task 2.5 | Same as the number |
| Budget and actuals: totals by category, variance, version, Proposed budget for next fiscal year Complete or Incomplete | Task 2.6 | Fiscal year (decision 3) |
| Leadership compliance status | Phase 1 onboarding | Calendar year |
| Website figures (CASWJ only) | Tasks 2.3 and 2.5 | Calendar year |

## Who

| Action | Administrator | AO leader (own AO) | Contributor (own AO) | CASWJ staff (every organization) | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See an organization's draft summary | Y | Y | Y | Y | N |
| See its finance section | Y | Y | Only a current Treasurer of the AO | Y | N |
| See volunteer names (never shown in the summary, decision 7) | N | N | N | N | N |
| See the combined CASWJ view, read only | Y | N | N | Y | Y (decision 4) |

Decision 1 (Dillon 2026-11-06): the same people who see the organization's reports, with finance limited as in Task 2.6.

## Acceptance criteria

1. A new "Annual summary" page. With an organization and a calendar year chosen, it shows every section in the table above, in that order, read-only. Nothing on it can be typed or changed; each section links to the screen where its numbers are entered or imported.
2. Every page and section heading says "Draft, not certified", and the page shows when it was put together ("As of [date and time]"). The summary is worked out fresh each time it is opened; nothing is saved or frozen (decision 9).
3. Two kinds of years, each labeled: program, attendance, participant, enrollment, and volunteer numbers use the calendar year; budget and actuals use the fiscal year in decision 3, labeled "Fiscal year [July to June]" (Task 2.0 question 13).
4. Gaps are gaps: a number not entered reads "Not entered", a source not imported reads "Not imported", Incomplete and estimate labels from Task 2.5 carry over. A section with nothing in it says what is missing and where to add it. Nothing is shown as 0 unless it is a real 0.
5. A "What is missing" list at the top names every gap in the summary, so the AO can see at a glance what is left before the annual report.
6. Goals and comparisons follow the Task 2.5 rules unchanged, including "Not compared" reasons.
7. Every number shows its source in small text (typed, from events, from enrollment, "from AO sheet" with import date, from Clockify or the Volunteer Log with import date).
8. Finance is shown only to the people allowed in Task 2.6; for anyone else the section is left out with no blank rows. Volunteer names and emails are never shown in the summary, only totals.
9. Combined CASWJ view (decision 2, Dillon 2026-11-06): the same page with "All organizations" chosen adds the organizations together, with a per-organization table under each total. Rules for adding up (decision 5):
   - Counts and hours are added.
   - Percents are worked out again from the added numbers, never averaged.
   - Unique counts (unique volunteers, unique participants) are not added across organizations, since one person can belong to several; the combined view shows each organization's number and "Not added: people can be in more than one organization".
   - Finance: CASWJ Funding is CASWJ's allocation to each AO, so the combined view shows it once (decision 6).
   - An organization with a gap makes the combined total Incomplete, naming which organization.
10. Printing: the browser's own print gives a clean page (no sidebar or buttons, "Draft, not certified" on every page). No PDF file is made (Phase 4).
11. WJYT and youth: the summary shows only counts. Youth volunteers appear only inside totals. No names anywhere.
12. Isolation, in the database: the summary reads only through the existing access rules; nobody sees another organization's summary unless the Who table allows it. Board reviewers see only the combined view (decision 4); signed-out visitors see nothing.
13. Checked at desktop and 375 px, keyboard only, and printed, following the approved styles. Includes an organization with gaps, one with everything filled, and the combined view.
14. Automated tests: each section reads only what the person may see; finance left out for people without it; combined adding rules (counts added, percents recomputed, unique counts not added, Incomplete carried); gaps not shown as zero. Existing tests still pass.
15. Docs current. Version number set when the batch ships.

## Out of scope

Certification, the acknowledgment, staff and board review, scoring, final snapshots, and PDF (Phase 4); narrative answers (Phase 4); the home page completion thermometer (backlog #12); dashboards by business area (backlog #15); grant reports (backlog #18).

## Open decisions (proposed answer for each)

1. Who sees it. Answered by Dillon 2026-11-06: the same people who see the organization's reports.
2. Combined view. Answered by Dillon 2026-11-06: both a single-organization view and a combined CASWJ view.
3. Which fiscal year goes with a calendar year. Proposed: the fiscal year that ends in that calendar year (for calendar 2026, FY July 2025 to June 2026), plus the "Proposed budget for next fiscal year" status for the fiscal year that starts in July of that year. Open: Dillon confirms which fiscal year the annual report pairs with. Answered by Dillon 2026-11-06: as proposed, the fiscal year ending in that calendar year.
4. Who sees the combined view. Proposed: administrators and CASWJ staff only. Answered by Dillon 2026-11-06: administrators, CASWJ staff, and the Board of Directors (the Board reviewer role). This is the first thing board reviewers can see (until now they saw nothing until board review is built in Phase 4). The combined view's finance totals are shown to the Board too (Dillon 2026-11-06: yes), since the Board approves the budgets; board reviewers still see no single-organization summary, no names, and nothing they can change.
5. Adding rules. Proposed as in criterion 9.
6. CASWJ Funding in the combined finance. Proposed: shown once as "CASWJ allocations to AOs", not added into combined revenue, so the same money is not counted twice. Answered by Dillon 2026-11-06: as proposed.
7. Volunteer names. Proposed: never in the summary, totals only.
8. Small counts. Proposed: shown as they are (the summary is internal); hiding small counts is decided before anything is shared outside CASWJ (Phase 4).
9. Saved copies. Proposed: no saved copy in 2.8; the summary is always worked out fresh. Frozen snapshots come with certification in Phase 4.
10. Migration. Proposed: one small migration in the batch, giving the Board reviewer role read access to the combined view only (decision 4) through a read function; no table changes.

## Results (2026-11-06, built with Tasks 2.6 and 2.7 as version 0.11.0)

- Migration 20261106000007_annual_summary.sql: summary.combined key (Board reviewer), app.can_see_combined (administrators, CASWJ staff, Board), combined_summary, org_budget_summary, my_access with sees_finance and sees_combined; item_totals now calls an unchecked copy used only by combined_summary (same calculation). Applied to dev in the same approved push.
- Changes from the criteria: participants and enrolled people are not added across organizations (they are different people per organization), so the combined view shows no combined percent from West Jordan, only each organization's; leadership compliance status is not worked out yet and is listed under "What is missing".
- Tests: 4 database (tests/db/annual-summary.test.mjs) and 4 app (tests/app/combine.test.ts).
- Browser, as administrator against dev: WJS 2026 summary with the missing list, totals with last year and goals, enrollment, volunteer hours, and "Proposed budget for FY 2026-2027: Complete"; combined view with counts added, Incomplete naming JRCO and WJYT, participants not added. 375 px: no sideways scroll. Privacy and Terms pages show the approved text.
- Found and fixed: numbers from the volunteer file were labeled "Typed on Reporting" (now labeled by each metric's setting).
- Not checked in the browser: a board reviewer's view (needs Dillon to sign in as a sample board reviewer; covered by database tests), printing, and a fiscal year ending in the summary year (dev has none yet).
