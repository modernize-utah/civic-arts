# Task 2.4: Events and rehearsals

Status: Approved 2026-11-06 by Dillon, with the decisions as proposed (criteria revised the same day with his questionnaire answers on tickets, rehearsals, classes, and enrollment). Phase 2 (docs/phases/phase-2-plan.md). A migration is expected.

This task adds dated items to the Reporting page built in Task 2.3: events (performances, classes, workshops, and the other activity types) and rehearsals, each with its own counts. It opens the per-event and per-rehearsal metrics that save_report_value refuses today (metric_not_entered). It records counts only, never people.

## Dillon's answers (2026-11-06)

- Tickets: Sold = paid at any price, discounts included. Complimentary = given at no charge; Insider seats count here. Issued = every ticket created (sold plus complimentary). Checked in = scanned or marked at the door. Attendance = everyone counted in the room, including walk-ins without tickets. All are kept as separate numbers.
- What counts as a rehearsal: full-group rehearsals, sectionals and small groups, tech and dress rehearsals, and ongoing classes or workshops for the group's own members.
- Classes: a class for the group's own members is a rehearsal; a class open to the public is a Class event and counts as an activity.
- Expected: track both numbers, those called to that rehearsal and those enrolled. The rate uses those called.
- Present counts performers and crew (cast, musicians, singers, stage crew, tech, student helpers), not directors or staff. Hours given by directors, AO leadership, and key volunteers are volunteer hours (Task 2.7), tracked individually for adults where the AO does so.
- Each rehearsal links to the production it prepares for.
- Enrollment data (age range, ZIP, residency, program, role) reaches reports as counts only. No names or individual rows are stored.

## Who

Same as Task 2.3; no new permission keys.

| Action | Administrator | AO leader (own AO) | Contributor (own AO) | CASWJ staff (every organization) | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See an organization's events, rehearsals, productions, and their counts | Y | Y | Y | Y | N |
| Add, change, cancel, or remove an event, rehearsal, or production (while not submitted) | Y | Y | Y | Y | N |
| Submit (locks events and rehearsals with the report, decision 4) | Y | Y | N | N | N |
| Reopen a submitted report | Y, with a reason | N | N | N | N |
| Keep the venue list (decision 3) | Y | N | N | N | N |

Uses reports.enter and reports.submit from Task 2.3 (CASWJ staff counting in every organization only through a CASWJ membership). Enforced in the database.

## What each item holds

| Item | Fields |
| --- | --- |
| Production | Organization; name (for example "Spring Concert 2026" or "Annie"). Groups events and rehearsals; optional on an event, optional on a rehearsal (decision 5) |
| Event | Organization; date (one day; a festival or series is one item per day, since each session counts once); name; activity type; venue; production; free or paid; Cancelled mark (decision 6) |
| Event counts (entered) | Attendance per event; West Jordan residents at the event; Non-West Jordan residents at the event; how residency was known (ticketing, sign-in, or estimate); Venue capacity for the event (starts from the venue's capacity, changeable per event); Free or discounted tickets used; Tickets sold; Complimentary tickets; Tickets checked in |
| Event counts (shown, calculated) | Residency unknown (attendance minus the two residency counts); Capacity utilization (attendance divided by capacity, N/A when capacity is missing); Tickets issued (sold plus complimentary) |
| Rehearsal | Organization; date; name; kind (full group, sectional or small group, tech or dress, class or workshop for members); production; venue (optional) |
| Rehearsal counts | Participants present (performers and crew); Participants called to the rehearsal; Participants enrolled; Rehearsal participation rate shown (present divided by called, N/A when none were called) |
| Venue | Name; street, city, ZIP, county (Utah only; a place of activity, never a home address); usual capacity; retired or active |

Activity types (phase-2-inputs Guide 6 and question 16): class, festival or conference day, performance, film or lecture, workshop, venue or exhibition day, virtual-live, audition, rehearsal. Auditions and rehearsals do not count toward public activities. A class or workshop open to the public is a Class or Workshop event; one for the group's own members is a rehearsal of kind "class or workshop".

## Catalog changes in the migration (from Dillon's answers)

Each is a catalog change under the Task 2.2 rules: new metrics are added at version 1; changed meanings get a new version with the reason "Dillon's rehearsal and ticket answers, 2026-11-06".

| Change | Metric | Definition | Unit, E or C, frequency, period | Status |
| --- | --- | --- | --- | --- |
| New | Tickets sold | Tickets paid for at any price, discounted tickets included | Count, E, per event, calendar year | Confirmed |
| New | Complimentary tickets | Tickets given at no charge, Insider seats included | Count, E, per event, calendar year | Confirmed |
| New | Tickets issued | Every ticket created for the event | Count, C (sold plus complimentary), per event, calendar year | Confirmed |
| New | Tickets checked in | Tickets scanned or marked at the door. Attendance stays separate, since it includes walk-ins | Count, E, per event, calendar year | Confirmed |
| New | Participants enrolled for a rehearsal | Performers and crew enrolled in the production or group the rehearsal belongs to. A count only; no names | Count, E, per rehearsal, any | Confirmed |
| Version 2 | Participants expected at a rehearsal, renamed "Participants called to a rehearsal" | Performers and crew called to that rehearsal. A count only | Count, E, per rehearsal, any | Confirmed |
| Version 2 | Participants present at a rehearsal | Performers and crew present (cast, musicians, singers, stage crew, tech, student helpers); not directors or staff. A count only | Count, E, per rehearsal, any | Confirmed |
| Version 2 | Rehearsal participation rate | Share of those called who were present | Percent, C (present divided by called; N/A when none were called), per rehearsal, any | Confirmed |
| Version 2 | Rehearsals held | Full-group rehearsals, sectionals and small groups, tech and dress rehearsals, and classes or workshops for the group's own members | Count, C (count of rehearsal records), per period, calendar year | Confirmed |

## Acceptance criteria

1. On the Reporting page, after choosing an organization and a period, a new "Events and rehearsals" section lists that organization's items whose date falls inside the period, newest first, each with its date, name, type or kind, production, venue, and main counts. A filter by production. Empty states say what to do next.
2. A person who may enter adds an event, rehearsal, or production with an explicit "Add" step once the required fields are filled in. After that, its counts and details autosave exactly as in Task 2.3: Saving, Saved with the time, Not saved with Retry; typing kept on the device until confirmed; a leave warning; restored after an interruption; cleared on sign-out.
3. No silent overwrite: each save names the version it changes; if someone else saved first, the field shows "Changed by [name] at [time] to [value]. Keep theirs / Use mine." Nothing is merged.
4. Missing is not zero: an empty count is stored as no number and shown "Not entered"; 0 is a real zero. Calculated counts show N/A when an input is missing, never a guess.
5. Count rules, enforced in the database: every count is a whole number 0 or more; West Jordan plus non-West Jordan residents cannot be more than attendance; free or discounted tickets used cannot be more than attendance; tickets checked in cannot be more than tickets issued (each rule applies only when both numbers are entered). Allowed, with a visible note rather than a refusal: attendance above capacity (utilization above 100%), present above called (walk-ins), and checked in above attendance (different counting methods).
6. Each count can carry the Estimate mark and a note (up to 500 characters), as in Task 2.3.
7. Every add, change, cancel, and remove keeps who and when, and each item's history (each earlier value, who, when) is visible from the item.
8. Each count is tied to the metric version in effect on the item's date (decision 7).
9. Duplicates: adding an event, rehearsal, or production with the same organization, date (not for productions), and name as an existing one is refused with a link to the existing item (decision 8).
10. Removing: an item entered in error can be removed with a reason; it disappears from lists and counts but stays in history. Nothing is deleted from the database. A Cancelled item stays on the list, marked Cancelled, and does not count as an activity (decision 6).
11. Lock: once the organization's report for the calendar year containing the item's date is submitted, its events and rehearsals are read-only for everyone until an administrator reopens it (decision 4).
12. Venues: administrators add, change, and retire venues on a Venues screen; a retired venue stays on past items. When adding an item, a person picks a venue from the list or "Not listed" with a typed venue name, which an administrator can later match to a list venue (decision 3).
13. Catalog: the changes in the table above are in the catalog after the migration, with their versions and reason; earlier versions stay readable on each metric's page.
14. Isolation, in the database: nobody sees or changes another organization's items unless the Who table allows it; ended, suspended, or revoked access stops on the next request. Board reviewers and signed-out visitors see nothing.
15. WJYT and every AO: items and counts describe the organization's activity only. No field holds a person's name, contact, age, or address; rehearsal counts are totals; the note fields carry the hint "Do not enter names". No table, form, or import for individual youth records.
16. The per-period screen from Task 2.3 is unchanged. Per-period totals from events and rehearsals (Activities, Rehearsals held, Fully free activities, Uses of each named venue, ticket totals) are not calculated here; they come with 2.5 and 2.8 (decision 9).
17. Checked at desktop and 375 px, keyboard only, with a slow and a failing network, and with two browser sessions editing the same count, following the approved form, table, status label, and problem styles (anything new is marked proposed for Dillon).
18. Automated tests: each role in the Who table (allowed and refused), cross-organization refusal, conflict refusal, missing versus zero, count rules in criterion 5, duplicate refusal, remove with reason and kept history, cancelled items excluded from activities, lock after submit and reopen, version in effect on the item's date, venue changes by administrators only, catalog changes present with their versions, and that save_report_value still refuses per-event metrics on the per-period screen. Existing tests still pass.
19. Docs current (data dictionary, permissions matrix, decision log, Phase 2 plan, handoff). Version 0.8.0, release row in dev after the push. Items and counts typed during browser checks are made-up sample values; sample venues and productions are added by hand during the check, not by the migration.

## Out of scope

Enrollment counts (decision 10, proposed as Task 2.4b); CSV import of events (decision 2); per-period totals, goals, and comparisons (2.5); budgets (2.6); volunteer hours, including directors, AO leadership, and key volunteers (2.7); the draft annual summary (2.8); event scheduling, times, building bookings, marketing milestones, and the 45-day promotion check (Phase 3); ticketing exports from Ludus, BuyYourTix, or Zeffy (Phases 6 and 7); "Days of activity at a location" (decision 11); any individual participant or audience record.

## Open decisions (proposed answer for each)

1. Ticket and rehearsal definitions. Answered by Dillon 2026-11-06 (see Dillon's answers); the catalog changes above follow from them.
2. CSV import of events. Proposed: hand entry only in 2.4; an event import (Task 6 pattern) goes in the backlog for later if the pilots ask for it.
3. Venue list. The catalog marks the venue list Open. Proposed: administrators keep a shared list (name, street, city, ZIP, county, usual capacity), empty until Dillon supplies the venues; "Not listed" with a typed name covers gaps. Dev gets only sample venues typed during the browser check.
4. Which report locks an item. Items have one date but can fall in several periods (calendar year, fiscal year, season). Proposed: the calendar-year report locks them, since program data runs on the calendar year (phase-2-inputs question 13). Items can be added only for dates inside an existing, not-archived calendar-year period.
5. Productions. Proposed: a simple production record per organization (name only), added by anyone who can enter for that AO, picked on events and rehearsals. No dates, budget, or cast on it in Phase 2.
6. Cancellations. Proposed: a Cancelled mark keeps the item visible and in history; cancelled items are not activities and their counts are not entered. Removing (criterion 10) is only for items entered in error.
7. Version in effect for an item. Proposed: the newest metric version starting on or before the item's date (Task 2.3 used the period start; an item has its own date). The version 2 changes above start on January 1, 2026, so they cover the sample year on dev.
8. Duplicate rule. Proposed: same organization, date, and name (ignoring case and spaces) is refused; two different events on the same day are fine. Production names are unique within an organization.
9. Per-period totals. Proposed: 2.4 stores and shows per-item counts and the per-item calculations (residency unknown, utilization, tickets issued, rehearsal rate). Totals per period are calculated in 2.5 and shown in 2.8.
10. Enrollment counts. Dillon 2026-11-06: counts only. The enrollment form (wjarts.org/participant-enrollment) asks program, role, West Jordan resident, ZIP, and age range (Under 13, 13 to 17, 18 to 24, 25 to 34, 35 to 54, 55 to 64, 65 and over), and how the person heard about the program. Enrollment renews each January 1, which matches the calendar-year period. Proposed: a separate Task 2.4b, with its own criteria and checkpoints, right after 2.4: per AO and calendar year, counts by age range, by ZIP, by role, and by how they heard, plus West Jordan and other residents (the existing participant metrics), typed in or counted from a CSV export that the portal adds up and does not keep. Age range and ZIP are reported separately, never crossed, so small groups of youth cannot be picked out. Kept apart from 2.4 because it is a different source (one row per person) and needs its own privacy checks.
11. Days of activity at a location (UA&M). It is an entered per-period metric, but one number per location, which the per-period screen cannot hold. Proposed: leave it out of 2.4; the venue addresses make a location list possible later. Open: in 2.8, Dillon confirms whether it can be counted from distinct item dates at each venue.
12. Where the section lives. Proposed: on the Reporting page under the per-period numbers, not a separate menu item, so one place holds an organization's report.
13. Groups on the enrollment form that the portal does not have. The form lists Jordan River Chamber Orchestra and "General Volunteer/Participant", which are not among the nine reporting groups in docs/phase-2-inputs.md. Answered by Dillon 2026-11-06: Jordan River Chamber Orchestra is its own AO (a tenth reporting group). It is not in the portal yet; an administrator adds it like any other AO. Still open: how "General Volunteer/Participant" is counted (settle in 2.4b).

## Results (2026-11-06)

- Dry run showed only 20261106000002_events_rehearsals.sql (no seed, no roles); applied. Migration list: 17 of 17 match. Read-only check: 41 metrics, 4 still Open; the 4 rehearsal metrics at version 2; "Participants expected at a rehearsal" renamed; 8 count roles; row-level security on all 6 new tables (8 policies) and no public table without it; signed-out visitors cannot read items; 10 new functions; 0 items, venues, and productions before the check.
- Tests: 171 database (18 new in tests/db/events-rehearsals.test.mjs) and 52 app (6 new in tests/app/items.test.ts); typecheck and build pass.
- Browser, as administrator, with made-up values on WJS 2026:
  - Venues: Sample Hall A (capacity 300) and Sample Studio B added; "sample hall a" refused as a duplicate; Studio B retired and no longer offered on new items.
  - Production Sample Spring Concert added. Event Sample Concert Night (Performance, Sample Hall A) added; capacity filled in as 300 from the venue.
  - Counts autosaved and kept after a reload. Calculated: residency unknown 40, capacity utilization 83.3%, tickets issued 200.
  - Count rules: checked in 250 against 200 issued, and West Jordan residents 300 against attendance 250, each refused with a plain message in the pink problem bar and Retry.
  - Details autosave (Paid, residency by Ticketing) with history lines for each change.
  - Two tabs: the stale tab was refused with "Changed by Dillon Workman at ..." and Keep theirs / Use mine; Keep theirs took the other tab's name.
  - Rehearsal Sample Full Run (Full group, "Not listed" venue Sample Church Hall): present 42, called 48, enrolled 55; participation rate 87.5%.
  - Duplicate: "  sample   concert EVENING " on the same date refused, with a link to the existing event.
  - Production filter shows only that production's items.
  - Cancel and restore, then remove with a reason: off the list, history shows Added, Cancelled, Restored, and Removed with the reason.
  - Lock: submitting WJS 2026 made the event read-only with the notice; reopening (reason required) unlocked it.
  - Failing network (server stopped): "Not saved. ... Your typing is kept." with Retry; the typing was kept in the browser and saved once the server was back.
  - Keyboard only: logical order through the details and counts, with a visible 2 px focus outline.
  - 375 px: item page, Reporting page, and Venues page have no sideways scroll, and every control is at least 44 px tall.
- Not checked in the browser: a slow network (the Task 2.3 check covers the shared entry screen) and non-administrator views (covered by database tests for each role).
- Dev now holds sample venues (Sample Hall A; Sample Studio B, retired), production Sample Spring Concert, event Sample Concert Evening, rehearsal Sample Full Run, and the removed Sample Open Workshop, all made-up. The WJS 2026 report is reopened (not locked).
