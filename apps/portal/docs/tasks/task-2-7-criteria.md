# Task 2.7: Volunteer hours

Status: Approved 2026-11-06 by Dillon (Checkpoint 1), with every decision answered or accepted as proposed (see each decision). Phase 2 (docs/phases/phase-2-plan.md). A migration is expected (decision 12). Built together with the other approved Phase 2 tasks.

This task brings volunteer hours into the portal from an AO's Volunteer Hours sheet (the Volunteer Log tab) or straight from a Clockify export, following the Task 6 import pattern: upload, column mapping, preview, the same file blocked twice, and row failures listed. It fills the catalog's volunteer metrics: Volunteer hours (monthly), Unique volunteers, and Volunteer entries. The dollar value of volunteer time waits (decision 4).

## Sheet layout (read 2026-11-06, headings and lists only)

Read with Dillon's OK from Drive: "Volunteer Hours [Template]" (tabs Instructions, Volunteer Log, Volunteers, Lists & Settings, Summary) and the heading row of the "Clockify Import" tab in "2026 Volunteer Hours". No names, emails, or hours were copied.

- Volunteer Log columns: Date, Project / Event, Volunteer, Group / Organization, Task Category, Entry Method, Start Time, End Time, Manual Hours, Hours, Rate Type, Hourly Rate, In-Kind Value, Tags, Entered By, Date Entered, Notes, Volunteer ID.
- Clockify export columns (the raw part of the Clockify Import tab): Project, Client, Description, Task, User, Group, Email, Tags, Billable, Start Date, Start Time, End Date, End Time, Duration (h), Duration (decimal), Billable Rate (USD), Billable Amount (USD), Date of creation. The tab then cleans these into the Volunteer Log columns.
- Task categories (Lists & Settings): Administration; Artistic / Performance; Board / Governance; Event Setup; Event Cleanup; Front of House; Marketing / Communications; Production / Technical; Rehearsal; Teaching / Education; Fundraising; Community Outreach; Other.
- Groups / Organizations: CASWJ and eight AOs (Jordan River Chamber Orchestra is not in the sheet's list yet).
- Projects / Events: "General / No Specific Project" and "General - [AO]" for each AO, plus each group's own projects.
- Rate types: Utah Volunteer Rate and Professional Billing Rate, with the current Utah rate and its source year kept in settings.
- The instructions say: one entry per service, choose the organization that received the benefit, coordinators entering for others put their own name in Entered By.

## Who

| Action | Administrator | AO leader (own AO) | Contributor (own AO) | CASWJ staff (every organization) | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| Import a Volunteer Log or Clockify file (decision 3) | Y | N | N | N | N |
| See volunteer totals (hours, unique volunteers, entries, by month, category, and project) | Y | Y | Y | Y | N |
| See adult volunteer names and emails on entries (decision 6) | Y | Y | N | Y, read only | N |
| Import history and row failures | Y | N | N | N | N |

## Acceptance criteria

### Import steps (Task 6 pattern)

1. On a new "Volunteer hours" screen, an administrator chooses a calendar year and a CSV file: either the Volunteer Log tab exported from an AO's Volunteer Hours sheet, or a Clockify detailed time export (decision 1, Dillon 2026-11-06: either one). The portal tells which kind it is from the heading row and says so.
2. Limits: CSV only, 1 MB, 2,000 rows (as Task 6); a file that is not a CSV, is empty, has no heading row, or is over a limit is refused with a plain message. Volunteer files allow up to 5,000 rows (decision 11, Dillon 2026-11-06).
3. Column mapping: the portal guesses each needed column from the headings (date, organization, project or event, task category, volunteer name, volunteer email, hours or start and end time, entered by) and the administrator can change any match or leave a column unused. Unused columns are never stored. Rate, In-Kind Value, Billable Rate, and Billable Amount are never imported (decision 4).
4. Organization for each row: the Volunteer Log's Group / Organization column; for Clockify, the organization tag in Tags (decision 7, Dillon 2026-11-06). Names are matched to portal organizations by name; an unknown name is a row problem. The administrator can import every organization in the file at once (the CASWJ-wide log) or one organization.
5. Hours: the Volunteer Log's Hours column; for Clockify, Duration (decimal). Rows whose Hours is blank are worked out from start and end time when both are there. Hours must be more than 0 and at most 24 for one entry; otherwise a row problem.
6. Row checks: a date that is missing, not a real date, in the future, or outside the chosen calendar year; an unknown organization; an unknown task category (matched to the list above, which administrators maintain; for Clockify, a category tag; decision 14); hours as in criterion 5; a row that repeats another row exactly (same date, volunteer, organization, project, start time, and hours) in the same file. Each problem names the spreadsheet row number and the reason.
7. Preview never saves. It shows, per organization: entries ready, total hours, number of different volunteers, hours by month and by task category, and the problem rows. Nothing is saved until the administrator presses Commit.
8. Commit is all or nothing. Rows with problems are never saved silently; they are listed with their reason in the preview and the import history.
9. The same file is refused a second time (fingerprint of the content, so a renamed copy is still blocked), naming the earlier import. A failed or cancelled attempt can be retried; an unfinished preview reopens.
10. Later files: a new export for the same year replaces that year's entries for each organization in the file in one step (decision 8), and the earlier entries stay in history tied to their import. Entries are never added on top of an earlier import, so the same service is never counted twice.
11. Import history lists every attempt with file name, kind (Volunteer Log or Clockify), year, organizations, who, when, status, and counts; each attempt opens to its row results.
12. A blocked or failed action never looks like success.

### What is kept, and totals

13. Each entry keeps: organization, date, project or event (as text), task category, hours, volunteer name, volunteer email, entered by, source import, and row number (decision 2, Dillon 2026-11-06: name and email is fine). Notes, tags, rates, and in-kind values are not kept (decision 10).
14. Youth volunteers (decision 5, Dillon 2026-11-06): youth and adult entries are kept apart. Adults keep name and email. A youth volunteer is stored only as "Youth 1", "Youth 2", and so on, numbered within the organization and year, with no name, email, or age. The swap happens on the administrator's device during the preview, so a youth name or email never reaches the server. How a youth is recognized in the file is decision 13.
15. Totals, worked out on the server for any period: Volunteer hours (by month, and summed for the year), Unique volunteers (different volunteers in the period, by email when there is one, otherwise by name; decision 9), and Volunteer entries. Also by task category and by project or event. They appear in the Task 2.5 "Totals, goals, and comparisons" section with goals and comparisons by the same rules.
16. Missing is not zero: an organization with no import for a year shows "Not imported", not 0. A month with no entries after an import shows 0, since the log covers the whole year.
17. Every total says where it came from: "From [Volunteer Log or Clockify], imported [date] by [name]".
18. In-kind value of volunteer time stays Open and is not shown (decision 4, Dillon 2026-11-06: later), and is never added to the budget's in-kind.

### Privacy, isolation, and checks

19. Names and emails are seen only by the people in the Who table (decision 6), enforced in the database. Others see totals only.
20. Isolation, in the database: nobody sees another organization's entries or totals unless the Who table allows it; ended, suspended, or revoked access stops on the next request. Board reviewers and signed-out visitors see nothing.
21. Sample data only on dev: the browser check uses made-up files laid out like the real Volunteer Log and Clockify export, with made-up example.com names and emails. No real volunteer records before the production task and the retention rules.
22. Checked at desktop and 375 px, keyboard only, with a slow and a failing network, following the approved styles. Includes: each file kind, the same file refused (also renamed), a later export replacing the year, problem rows, and a WJYT file.
23. Automated tests: import allowed and refused for each role; names seen and refused for each role; cross-organization refusal and revoked access; each row check; all or nothing commit; replacement keeps history and never double counts; unique volunteers across months; WJYT entries without names; missing versus zero. Existing tests still pass.
24. Docs current (data dictionary, permissions matrix, decision log, Phase 2 plan, handoff). Version number set when the batch ships.

## Out of scope

The dollar value of volunteer time and its rate rule (decision 4); linking volunteers to portal people or contacts; a volunteer roster (the Volunteers tab); volunteers logging their own time in the portal; a live Clockify connection; mailing lists from volunteer emails (backlog #13 covers enrollment emails only).

## Open decisions (proposed answer for each)

1. Which file. Answered by Dillon 2026-11-06: either the Volunteer Log or the raw Clockify export.
2. What is kept. Answered by Dillon 2026-11-06: volunteer name and email may be kept on each entry.
3. Who imports. Answered by Dillon 2026-11-06: administrators only.
4. In-kind value of volunteer time. Answered by Dillon 2026-11-06: later. 2.7 brings in hours and counts only.
5. Youth volunteers. Proposed: WJYT entries without name or email. Answered by Dillon 2026-11-06: keep youth and adult data apart; import names for adults; youth appear as "Youth 1", "Youth 2", and so on (criterion 14).
6. Who sees names and emails. Proposed: administrators, CASWJ staff (read only), and the AO's own leaders; contributors see totals only. Answered by Dillon 2026-11-06: as proposed.
7. Clockify columns. Proposed: organization from Group. Answered by Dillon 2026-11-06: the organization comes from the Clockify tag (see decision 14 for how tags are read).
8. Later files. Proposed: each import replaces that year's entries for each organization in the file, since the log grows all year. Option: add only new entries (harder to keep from counting twice). Answered by Dillon 2026-11-06: replace the year, as proposed.
9. Unique volunteers. Proposed: one volunteer = one email; entries without an email count by name. Open: whether the Volunteer ID column should be used instead when present.
10. Notes and tags. Proposed: not kept (they are free text and may name people). Option: keep tags only.
11. File size. Proposed: raise the limit to 5,000 rows for volunteer files. Answered by Dillon 2026-11-06: as proposed.
12. Migration. Proposed: one migration adding volunteer entries and volunteer import attempts and row results, the task category list, row-level security, read rules for totals and for names (decision 6), and functions for preview and commit (fingerprint, all or nothing, replace for the year). No sample data, no role changes. Dev dry run and apply at Checkpoint 2, together with the other tasks in the batch.
13. How a youth is recognized. Open: the Volunteer Log and the Clockify export have no age column. Proposed: a "Youth" tag on the entry (Tags column in both files); the administrator can also mark a volunteer as youth on the preview before commit. Never an age or birth date column.. Dillon 2026-11-06: no preference, so as proposed.
14. Clockify task category. Proposed: Task. Answered by Dillon 2026-11-06: Tags. So in a Clockify export the Tags column carries the organization, the task category, and the Youth mark: a tag matching an organization name sets the organization, a tag matching a task category sets the category, and a "Youth" tag marks a youth volunteer. An entry with no organization tag, more than one, or no category tag is a row problem.

## Results (2026-11-06, built with Tasks 2.6 and 2.8 as version 0.11.0)

- Migration 20261106000006_volunteer_hours.sql: volunteers.names key (AO leader and CASWJ staff), 13 task categories, volunteer imports, entries, and the current import per organization and year; import_volunteer_hours and volunteer_totals. Applied to dev in the same approved push.
- Read and checked on the administrator's device; youth names and emails are replaced there and never sent. The youth-field safety tests have one named exception for the "Youth N" label (Dillon confirmed 2026-11-06 to keep it).
- Changes from the criteria: volunteer files may be up to 3 MB (not 1 MB) so that 5,000 rows fit; the Volunteer Log has no email column, so in Log files different volunteers are counted by name.
- Tests: 8 database (tests/db/volunteer-hours.test.mjs) and 5 app (tests/app/volunteers.test.ts).
- Browser, as administrator against dev, with a made-up Clockify file (example.com addresses): 5 entries ready, a row with no organization tag listed; WJYT shows 11 hours, 3 different volunteers, and entries as "Youth 1" and "Youth 2" with no names; WJS 2 hours. Reporting and the summary show the three volunteer numbers. 375 px checked on the summary.
- Not checked in the browser: a Volunteer Log file, a replacing file, non-administrator views, and a slow or failing network (database and app tests cover them).
- Dev now holds the sample 2026 Clockify import (WJYT and WJS).
