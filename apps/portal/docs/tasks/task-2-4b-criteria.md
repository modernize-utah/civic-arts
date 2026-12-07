# Task 2.4b: Enrollment counts

Status: Approved 2026-11-06 by Dillon, with the decisions as proposed (after his heading row, email, and multiple-selection answers the same day). Phase 2 (docs/phases/phase-2-plan.md), proposed in Task 2.4 decision 10 and approved with those decisions. A migration is expected.

This task brings the Program Participant Enrollment form (wjarts.org/participant-enrollment) into reports as counts only. For each organization and calendar year, the portal holds how many people enrolled, broken down by age range, ZIP code, role, how they heard about the program, and West Jordan residency. It never stores a person: no names, emails, phone numbers, or one row per person. Dillon 2026-11-06: counts only; enrollment renews each January 1.

## What the form asks, and what this task uses

| Form question (export column) | Choices | Used here |
| --- | --- | --- |
| Program(s) participating in, select all ("Program(s) Participating In") | Jordan River Chamber Orchestra, Literary Arts Society, Sugar Factory Playhouse, Visual Arts Society, West Jordan Community Band, West Jordan Jazz Band, West Jordan Symphony, West Jordan Winds, West Jordan Youth Theatre, General Volunteer/Participant, Other | Decides which organization a person counts for (decision 4) |
| Participant role(s), select all ("Primary Participant Role(s)") | Musician, Actor, Visual artist, Writer, Crew or tech, Director or program leader, Volunteer, Other | Counts by role |
| I am a resident of West Jordan City ("West Jordan Resident (True/False)") | True or False | Counts of West Jordan and other residents |
| ZIP code ("Zip Code") | Typed | Counts by ZIP |
| Participant age range, choose one ("Age Range") | Under 13, 13 to 17, 18 to 24, 25 to 34, 35 to 54, 55 to 64, 65 and over | Counts by age range |
| How did you hear about your program or CASWJ?, select all, optional ("How Heard About CASWJ") | Friend or family, Another participant, Social media, CASWJ website, A CASWJ event, An audition or rehearsal, School, Other | Counts by source |
| Enrollment years ("Enrollment Years") | The years a person enrolled or renewed | Decides which year a person counts for (decision 5) |
| Record ID ("ID") and email ("Email Address") | One per person | Read on the device only, to count each person once (decision 3); never sent or stored in 2.4b (decision 14) |
| Every other column: names, phone, emergency contact, owner, internal notes, agreements and their dates, parent or guardian confirmation, opt-ins, renewal token and its expiration, military or veteran status, past programs, other program, feedback and sharing permission, fundraising interest, accessibility or accommodation needs, created, updated, and other dates | | Never read, stored, or counted (decision 13 for military or veteran status) |

## Who

| Action | Administrator | AO leader (own AO) | Contributor (own AO) | CASWJ staff (every organization) | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See enrollment counts and their history | Y | Y | Y | Y | N |
| Type or change counts while the calendar-year report is not submitted | Y | Y | Y | Y | N |
| Count from the form's CSV export (decision 2) | Y | N | N | N | N |

Same keys and lock as Tasks 2.3 and 2.4 (reports.enter, reports.submit; the calendar-year submission locks the counts). Enforced in the database.

## Acceptance criteria

1. On the Reporting page, with an organization and a calendar-year period chosen, a new "Enrollment" section shows the counts for that organization and year: total enrolled, then each breakdown (age range, ZIP, role, how they heard, West Jordan residency) as a short table. Other period types show a note that enrollment is counted by calendar year.
2. Typing counts: each count autosaves exactly as in Task 2.3 (Saving, Saved with the time, Not saved with Retry; typing kept on the device until confirmed; leave warning; restored after an interruption; cleared on sign-out). ZIP rows are added by typing a 5-digit ZIP; age range, role, and source rows are the form's fixed choices.
3. No silent overwrite: each save names the version it changes; a stale save shows "Changed by [name] at [time] to [value]. Keep theirs / Use mine." Nothing is merged.
4. Missing is not zero: an empty count is stored as no number and shown "Not entered"; 0 is a real zero.
5. Rules, enforced in the database: every count is a whole number 0 or more; age range counts add up to no more than the total enrolled; ZIP counts add up to no more than the total; West Jordan plus other residents add up to no more than the total (each only when the numbers are entered). Role and source counts may add up to more than the total, since people pick several; the screen says so.
6. Counting from the CSV (administrators): choose the organization and year, choose the CSV exported from the form. The file is read on the administrator's device and never sent to the server. The screen shows a preview of the counts only (no names), the rows that counted, and the rows not counted with the reason and spreadsheet row number (other organization, date outside the year, missing age range, ZIP not 5 digits, not enrolled for this year, repeat of an earlier row). Nothing is saved until the administrator presses "Save these counts".
7. Saving from the CSV replaces that organization's counts for the year in one step, keeps the earlier counts in history, and records who, when, how many rows counted and skipped, and a fingerprint of the file (not the file). The same file is refused a second time for the same organization and year, with a link to when it was used (decision 6).
8. The CSV must have the export's column headings (the heading row Dillon supplied 2026-11-06: "CASWJ Program Participants" export from the website); if a needed column (ID, Age Range, West Jordan Resident (True/False), Primary Participant Role(s), Zip Code, Program(s) Participating In, Enrollment Years, How Heard About CASWJ) is missing or renamed, nothing is counted and the screen names the column. Extra columns are ignored. Limits as in Task 6: CSV only, 1 MB, 2,000 rows.
9. Every change, typed or from a CSV, keeps who and when, and each count's history is visible.
10. Lock: once the organization's calendar-year report is submitted, its enrollment counts are read-only until an administrator reopens it, as in 2.4.
11. Isolation, in the database: nobody sees or changes another organization's counts unless the Who table allows it; ended, suspended, or revoked access stops on the next request; board reviewers and signed-out visitors see nothing.
12. Privacy: no table holds a name, email, phone, address, free text from the form, or accessibility information, and no table has one row per person. Age range and ZIP are separate breakdowns, never crossed (no "ZIP by age" counts), so small groups of youth cannot be picked out. WJYT: totals only, as for every AO.
13. Catalog: the new metrics in decision 7 are in the catalog after the migration, with their definitions, source (enrollment form), and version 1.
14. Checked at desktop and 375 px, keyboard only, with a slow and a failing network, and with two browser sessions editing the same count. The CSV check uses a made-up file of sample rows (made-up names and emails), created for the check and not committed.
15. Automated tests: each role allowed and refused, cross-organization refusal, conflict refusal, missing versus zero, the sum rules in criterion 5, replace-from-CSV keeping history, same file refused twice, lock and reopen, no person columns in any new table; app tests for the CSV counting (multi-program rows, repeats by email, bad ZIP, missing age range, wrong headings, other organizations' rows skipped). Existing tests still pass.
16. Docs current (data dictionary, permissions matrix, decision log, Phase 2 plan, handoff). Version 0.9.0, release row in dev after the push.

## Out of scope

Replacing the Google Form with a portal form (backlog issue #9); storing any person, email, or contact from the form; mailing lists and Mailchimp export (decision 14); ages or ZIP codes crossed with each other or with roles; enrollment for years before 2026; comparisons and goals (2.5); the draft annual summary (2.8); adding Jordan River Chamber Orchestra to the portal (Dillon: not yet).

## Open decisions (proposed answer for each)

1. Calendar year only. Proposed: enrollment counts belong to the calendar-year period, since enrollment renews each January 1. No fiscal-year or season counts.
2. Who counts from the CSV. Proposed: administrators only, as with the Task 6 contact import, because the export holds every organization's people. AO leaders and contributors can type counts by hand.
3. Counting each person once. The export is one record per person (an ID column). Proposed: each ID counts once, and two records with the same email (ignoring case and spaces) also count once (Dillon 2026-11-06: reading emails is preferred); repeats are listed as not counted. The ID and email are read on the device only and never sent or stored in this task.
4. Which organization a row counts for. Proposed: a row counts for every organization it lists (a person in two groups counts in both). "General Volunteer/Participant" counts for CASWJ. "Other" counts for no organization and is listed as not counted. Rows for Jordan River Chamber Orchestra count for it (added to dev 2026-11-06).
5. Which rows count for a year. Answered by the export (2026-11-06): it has an "Enrollment Years" column. Proposed: a person counts for a year when that year is listed in Enrollment Years; dates such as Created date are not used.
6. Replacing versus adding. Proposed: a CSV replaces the whole year's counts for that organization (the export is the full member list), with the earlier counts kept in history. Re-counting later in the year means exporting again; the new file has a new fingerprint, so it is allowed.
7. Catalog metrics. Proposed new metrics, each "each AO", per calendar year, source "Participant enrollment form", status confirmed from the form: Participants enrolled; Enrolled participants by age range; Enrolled participants by ZIP code; Enrolled participants by role; Enrolled participants by how they heard; Enrolled participants who live in West Jordan; Enrolled participants from other communities.
8. Enrollment versus the Task 2.3 participant numbers. "Participants who live in West Jordan" and "Participants from other communities" (Task 2.3) count everyone who took part, enrolled or not. Proposed: keep them separate; the Enrollment section shows its own residency counts and a "Use these for the participant numbers" button that copies them into the Task 2.3 fields through the normal save (with the usual conflict check). Open: Dillon confirms whether enrolled and participating should ever differ.
9. Residency from ZIP. Proposed: residency comes only from the "resident of West Jordan City" checkbox; the portal does not guess residency from a ZIP code.
10. Small counts. Proposed: counts are shown as they are to the people in the Who table. Open, for 2.8 and Phase 4: whether small counts are hidden in summaries shared outside the organization.
11. ZIP outside Utah or not valid. Proposed: any 5-digit ZIP is counted under that ZIP; anything else is counted under "Not given or not valid" (the form requires a ZIP, so this should be rare).
12. The export's column headings. Answered 2026-11-06: Dillon supplied the heading row only (41 columns, no answers). Dillon confirmed 2026-11-06 that programs, roles, and how they heard each allow several choices (as criteria 5 and decision 4 assume). Answered 2026-11-06 (Dillon, from a live export): several choices are written as a bracketed list, for example ["West Jordan Community Band","West Jordan Symphony","West Jordan Winds"]. The portal reads that form, and a plain comma list as a fallback; the browser check uses a made-up file in that layout. Answers that are not among the form's choices are listed on the preview, not guessed.
13. Military or veteran status. The export has this column, but it is not on the public form text and nobody asked for it in reports. Proposed: not read or counted. Dillon says if it should be counted later (a separate decision).
14. Emails for Mailchimp lists. Dillon 2026-11-06: reading emails is preferred, so that lists can be exported to Mailchimp later. Proposed: 2.4b reads emails on the device only, to count repeats once, and stores none. Keeping emails for mailing lists is a separate later task, because CLAUDE.md requires retention rules to be approved before real participant records are imported, the export includes youth (Under 13 and 13 to 17) whose emails must not be kept, it should honor the opt-in columns, and Mailchimp is Phase 6. It would most likely build on the Task 6 contacts (adults only). Proposed: a backlog issue for it.

## Results (2026-11-06)

- Dry run showed only 20261106000003_enrollment_counts.sql (no seed, no roles); applied. Migration list: 18 of 18 match. Read-only check: 48 metrics, 7 with frequency "From the enrollment form"; 7 breakdown roles; row-level security on all 3 new tables (3 policies) and no public table without it; signed-out visitors cannot read counts, and signed-in people cannot write the tables directly; 2 functions; no counts before the check.
- Tests: 185 database (14 new in tests/db/enrollment-counts.test.mjs) and 59 app (7 new in tests/app/enrollment.test.ts); typecheck and build pass.
- Browser, as administrator, on WJS 2026, with a made-up export built in the page (the 41 real headings, eight sample rows with made-up names and emails; never saved to disk or committed):
  - Preview: 4 counted; 4 not counted (repeat email in different capitals, Youth Theatre only, 2025 only, no age range). A person in three bands counted for WJS. ZIP+4 counted under its 5-digit ZIP; a bad ZIP under "Not given or not valid". "Conductor" listed as not one of the form's choices.
  - Save these counts: the counts appeared; "Counted from a file (1)"; history marked "counted from a file". The same file a second time was refused with the plain message. A newer export with one ZIP changed replaced the year: the old ZIP went to 0, the new one appeared.
  - A file with "Enrollment Years" renamed was refused, naming the missing column.
  - Typing: Under 13 = 3 refused ("The age ranges add up to more than the participants enrolled"); back to 0 saved. Add a ZIP code refused while ZIPs already equalled the total, then added after the total was raised to 5.
  - Copy into participant numbers: the hint showed the current values first; both participant numbers were saved through the normal save, with the earlier values kept in history.
  - Lock: submitting WJS 2026 made the counts read-only and hid the file and ZIP forms; reopening (reason required) restored them.
  - Two tabs: the stale tab was refused with "Changed by Dillon Workman at ... to 1" and Keep theirs / Use mine; Keep theirs took the other tab's value.
  - 375 px: no sideways scroll; every control at least 44 px tall.
- Found and fixed during the check: after a save added new ZIP rows, the entry area kept its old field list and failed to draw; it now starts afresh when its rows change. The success message after saving a file was hidden in the closed panel; the panel now stays open.
- Not checked in the browser: a slow or failing network and keyboard only (the shared entry screen passed both in Tasks 2.3 and 2.4), CASWJ's General Volunteer/Participant count (covered by an app test), and non-administrator views (covered by database tests for each role).
- Known limit: Copy into participant numbers saves the two numbers one after the other; if the second meets a conflict, the first stays saved and the message says to reload.
- Dev now holds made-up enrollment counts for WJS 2026 (total 5) from two sample files, and WJS 2026 participant numbers of 2 and 2 copied from them. The WJS 2026 report is reopened.
