# Task 2.6: Financial spreadsheet inputs

Status: Approved 2026-11-06 by Dillon, with the remaining decisions as proposed. His answers: finance figures seen by administrators, AO leaders, CASWJ staff, and the AO's current Treasurer (1); administrators import (2); the sheet layout read from the Drive folder (3); the CASWJ Board approves budgets annually (4); variance is Actual minus Projected (5); funding request stays typed (7); in-kind and volunteer hours settled later (8); only the General Operating block is the AO budget (16); CASWJ Funding is the allocation CASWJ approves (17); grant budget categories moved out of 2.6, to design later (issue #18). Negative amounts (9) stay Open: refused on dev, checked again before real figures. Phase 2 (docs/phases/phase-2-plan.md). A migration is expected (decision 14).

This task brings each AO's budget and actual figures into the portal from a CSV export of the AO's Google Sheet (the Budget Template, "[AO] YYYY-YYYY Budget & Actuals"). It follows the Task 6 import pattern: upload, column mapping, preview, the same file blocked twice, and row failures listed. It keeps budget versions (Proposed, Projected, Approved, Amended) with history, labels actuals "from AO sheet", and keeps in-kind apart. Grant budget categories (for example the West Jordan City grant form) are designed later by Dillon and are not in 2.6.

It does not connect to QuickBooks, does not change who sees QuickBooks, and does not connect to Google Sheets live. QuickBooks stays the authoritative record of actuals (Task 2.0 question 11). Dev holds made-up sample figures only; Dillon's real sheets are read for layout only, as in Task 2.0.

## What exists to build on

| From | Holds | Used here for |
| --- | --- | --- |
| Task 2.0 inputs (docs/phase-2-inputs.md) | Budget Template layout: revenue and expense lines with Proposed, Projected, Actuals, Variance; general operating, consolidated event, and up to five events; in-kind kept separate; budget notes required. Answers to questions 8 to 13 | The shape of the import; version names; city mapping; actuals label |
| Task 2.1 reporting periods | Fiscal years, July 1 to June 30 | Every budget belongs to one organization and one fiscal year |
| Task 2.2 metric catalog | Finance metrics: Total earned income, Total public support, Total private support, Total operating expenses, In-kind donations (all "From an import"); Total operating revenue and Funding request growth (calculated); CASWJ funding request (typed); Contributed revenue and Self-generated revenue (Open) | Which totals the import fills, and their definitions |
| Task 2.3 report submission | Submit locks an organization's numbers for a period; an administrator reopens with a reason | The fiscal-year submission locks that year's budget figures |
| Task 2.5 goals and comparisons | Goals, equivalent-period comparisons (fiscal year with previous fiscal year), baseline rules, charts | Finance totals get goals and comparisons by the same rules once they exist |
| Task 6 contact import | Upload, mapping, preview, commit all or nothing, fingerprint check, import history | The import steps and their checks |
| Phase 1 positions | Chair, Vice Chair, Treasurer, and others, held in one organization | One option for who may see finance figures (decision 1) |

## Sheet layout (read 2026-11-06, layout and labels only)

Read with Dillon's OK from the "CASWJ Portal Phase 2" folder: the Budget Template (one tab, "2026-2027 Budget & Actuals", blank) and City Report Calculations (tabs "2023-2024 Budget & Actuals", "2023-2024 Community Impact", "June 2025-2026 Budget"; category labels only, no amounts read into this doc).

Budget Template:
- One tab per fiscal year. Rows 1 to 3 are headings. Row 1 names the blocks; row 3 names each block's columns: Proposed Budget, Projected Budget, Actuals, Variance (over)/under.
- Seven blocks side by side, four columns each: General Operating Budget (columns E to H), Consolidated Event Budget (J to M), and five "[Event Name] Budget" blocks (N to AG). Line names are in columns C and D, on the left, shared by every block.
- Rows: REVENUE with three groups (Earned Income, Public Support, Private Support), each ending "Total ..."; Total Operating Revenue; EXPENSES with nine groups (Artistic & Professional Services; Travel & Lodging; Facility; Storage & Moving; Royalties, Licensing Fees, Scripts, Music; Production/Program, including a "Cast & Artist expenses" sub-list; Marketing; Concessions & Merchandise Costs; Office Expenses), each ending "Total ..."; Total Operating Expenses; IN-KIND (In-kind services, In-kind goods, Total In-kind Donations, with a note that in-kind is kept out of revenue and expenses); BUDGET NOTES (Required) as one free-text block at the bottom.
- Each group has an "Other (please itemize)" line followed by blank rows where the AO types its own items.
- In-kind has an amount only in the first column (General Operating, Proposed); there are no in-kind columns for Projected, Actuals, or the event blocks.
- Two template lines are misspelled ("Paricipant Fees/Tuition", "Buisness/Individual Donations"); the import matches the sheet's spelling and the portal shows the corrected name.

Template lines (the starting line list for criterion 20):

| Group | Lines |
| --- | --- |
| Earned Income | Ticket Sales; Participant Fees/Tuition; Merchandise/Concessions Sales; Cast DVD & T-Shirt Sales; Other |
| Public Support | CASWJ Funding; City; State; County; Other |
| Private Support | Business/Corporate Donations or Grants; Event Program Advertising/Sponsorship; Business/Individual Donations; Fundraising Events; Other |
| Artistic & Professional Services | Honorariums, artists, contracts (as paid on 1099) |
| Travel & Lodging | Travel & Lodging |
| Facility | Facility Rental/Mortgage; Facility Operations & Maintenance |
| Storage & Moving | Moving Expenses (U-Haul or Trailer); Storage Expenses |
| Royalties, Licensing Fees, Scripts, Music | Royalties & Licensing Fees; Scripts; Sheet Music |
| Production/Program | Costumes; Stage Props; Equipment Rental; Set building materials/rentals; Set purchases; Printing Scripts & Music; Printing Programs; New Instruments & Instrument Repairs; Cast & Artist expenses: Gifts, Meals/Food/Drinks, Appreciation Event, T-Shirts, DVDs, Other |
| Marketing | Printing Posters & Signs for advertising; Facebook & IG Ads; Other Advertising |
| Concessions & Merchandise Costs | Food & Drinks for Concessions Sale; Merchandise for Sale |
| Office Expenses | Hot Spot/Internet; Other Office Supplies; Other Supplies (misc); Postage; Books, subscriptions, references; Printing; Other |
| In-kind | In-kind services; In-kind goods |

City Report Calculations (West Jordan City arts grant, excludes in-kind; columns Budget, Actual, Difference). The numbered categories change between years:

| | 2023-2024 tab | June 2025-2026 tab |
| --- | --- | --- |
| Revenue | Program service revenue; Other earned income; West Jordan Arts Grant; SL County ZAP Grant; Private contributions; Other public contributions (federal, state, local); Other revenue | The same, plus Utah Arts and Museums and Insiders Program |
| Expenses | Salaries and benefits; Independent contractor fees; Program expenses; Royalties/licensing fees; General administrative/office; Travel and housing; Marketing and public relations; Development/fundraising; Facilities; Accounting and legal; Liability Insurance; Other expenses; Concessions; Storage | The same first twelve, plus New West Jordan Arts Building; no Concessions or Storage rows |

Items marked ¹ on the city form need an explanation in the budget narrative. Several city categories (Salaries and benefits, Development/fundraising, Accounting and legal, Liability Insurance, Insiders Program, New West Jordan Arts Building) have no AO template line; they come from CASWJ's own budget.

## Who

Decisions 1 and 2 answered by Dillon 2026-11-06.

| Action | Administrator | AO leader (own AO) | Contributor (own AO) | CASWJ staff (every organization) | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See the organization's budget, actuals, variances, versions, and history | Y | Y | N, unless they hold the Treasurer position in that AO | Y, read only | N |
| Upload, map, preview, and commit a budget CSV | Y | N | N | N | N |
| Mark a version Approved, or record an Amended version | Y | N | N | N | N |
| See and change the Budget Template line list | Y | N | N | N | N |
| See import history and row failures | Y | Same as "See the budget" | N | Same as "See the budget" | N |
| Any QuickBooks access | No change. The portal has no QuickBooks access of any kind | | | | |

Decision 1: a new permission key, finance.read, so finance figures can be narrower than other report numbers, plus a current Treasurer position in an AO (Phase 1 positions, with start and end dates) opening that AO's finance figures for reading. Enforced in the database. This is the first time a position, not a role, opens access; ending the position ends the access.

## Acceptance criteria

### Import steps (Task 6 pattern)

1. On a new "Budget and actuals" screen, a person who may import chooses the organization and a fiscal-year period (Task 2.1), then a CSV file exported from the AO's Google Sheet (File, Download, Comma-separated values, one tab at a time).
2. Limits as in Task 6: CSV only, 1 MB, 2,000 rows. A file that is not a CSV, is empty, has no heading row, or is over a limit is refused with a plain message.
3. Column mapping: the portal reads the block names in row 1 and the column names in row 3 (see Sheet layout) and shows its guess for the General Operating block's Proposed, Projected, and Actuals columns. The person can change any match or leave a column unused. The Consolidated Event and event blocks are planning tools only (decision 16, Dillon 2026-11-06): they are never imported, and the preview says so. The sheet's Variance columns are never imported; the portal works variance out itself (criterion 16). Unused columns are never stored. A file whose rows 1 to 3 do not look like the Budget Template is refused with a plain message naming what is missing.
4. Line matching: each row's line name (columns C and D) is matched to the Budget Template line list (criterion 20). The preview shows each row as one of: a group heading, a matched line, an itemized "Other" line, a "Total" row, a blank row, the budget notes, or "Not recognized". Rows the AO typed under an "Other (please itemize)" line are kept as itemized lines of that group's Other, with the name the AO typed; one with amounts but no name is listed as "Other, not itemized". The person can match a "Not recognized" row to a template line or mark it "Not used". Nothing unmatched is stored.
5. Preview never saves figures. It shows, per section: each line with its Proposed, Projected, and Actual amounts; how many rows are ready; and every problem row with the spreadsheet row number and a plain reason.
6. Row checks: an amount must be a number with at most 2 decimal places (a dollar sign and thousands commas are accepted); text in an amount column, a negative amount (decision 9), a line matched twice in the same section, and an in-kind line with an amount in a revenue or expense column are problems. A blank amount is "Not entered", never zero; 0 is a real zero.
7. Subtotal and total rows in the sheet are not stored. The preview compares each with the portal's own sum of the lines above it and shows "Sheet total differs from the sum of its lines by $X" when they differ, so a broken sheet formula is visible. The portal's sum is the one used (decision 10).
8. Commit saves all ready rows in one step, or none: if the save fails partway, nothing from the file is kept and the attempt shows as failed with the reason. Rows with problems are never saved silently; they are listed on the preview and in the import history with their reason.
9. The same file cannot be imported twice for the same organization and fiscal year. The check uses the file's content (a fingerprint), not its name, so a renamed copy is still blocked; the refusal names the earlier import (date and who). A failed or cancelled attempt can be retried. Uploading the same file while its earlier preview is unfinished reopens that preview.
10. A new file for the same organization and fiscal year (for example a later month's export) replaces the current Projected and Actual figures in one step. Earlier figures stay in the history, each tied to the import it came from.
11. Import history lists every attempt for the organization with file name, fiscal year, who, when, status, and counts; each attempt opens to its row-by-row results.
12. A blocked or failed action never looks like success.

### Budget versions

13. Each organization and fiscal year has one budget with these figures per line, kept apart (Task 2.0 questions 8 and 9):
    - Proposed: the request at budget time, from the sheet's Proposed column.
    - Approved: the Proposed figures an administrator marks Approved, with the date of the CASWJ Board meeting that approved it and a note, once the Board approves the budget (each year; decision 4).
    - Amended: a later approved change to the Approved figures, recorded by an administrator with a date and a required reason; each amendment is a new numbered version and the earlier ones stay.
    - Projected: the AO's current forecast during the year, from the sheet's Projected column, updated by each import.
    - Actual: from the sheet's Actuals column, labeled "from AO sheet" everywhere it appears (criterion 15).
14. Once a budget is Approved, an import never changes the Approved or Amended figures. If the file's Proposed column differs from the approved figures, the preview says "Proposed differs from the approved budget on N lines" and those Proposed amounts are not stored over the approved ones. Changing an approved budget is done only by recording an Amended version.
15. Every actual figure, total, and chart built from actuals carries "Actuals from AO sheet, imported [date] by [name]" and a short note that QuickBooks is the official record. The portal never calls them audited, reconciled, or final.
16. Variance per line and per total is worked out by the portal as Actual minus Projected, matching the sheet's own Variance column (decision 5, Dillon 2026-11-06), and labeled "compared with Projected". A line with no Projected figure shows "No projection", not a variance. Shown as "over" or "under" in words, never color alone. A line with no actual shows "Not entered", not a variance.
17. Version history: every import, approval, and amendment keeps who, when, and what changed. Any line's history can be opened from the line. Nothing is deleted.
18. The annual report item "Proposed budget for next fiscal year, Complete or Incomplete" (Task 2.0 annual report map) reads Complete when the organization has a Proposed budget imported for the next fiscal year, and Incomplete otherwise.

### In-kind

19. In-kind lines are their own section, with whatever amounts the sheet has (today only the first column; decision 18). They are never added into revenue, expenses, operating totals, or variances against revenue or expense. In-kind donations shows as its own total. How in-kind relates to volunteer hours is settled later (decision 8, Dillon 2026-11-06); until then the two are shown apart and never added together.

### Line list

20. Budget Template line list: an administrator-maintained list of the template's revenue, expense, and in-kind lines, each with its category (earned income, public support, private support, operating expense, in-kind) and its group (for example Facility). It starts from the template lines listed under Sheet layout; nothing invented. Each line can carry the sheet's own spelling as another name to match. Lines can be added, renamed, or turned off, never deleted; a line that has figures keeps them.
21. Grant budget categories are not in 2.6 (Dillon 2026-11-06: he will design them later). These are the rows a grant report asks for, such as the West Jordan City arts grant form, and the matching of Budget Template lines to them. See decisions 6 and 17. The line list keeps each line's category and group so later work can build on it.
22. (Moved out with criterion 21.)
23. (Moved out with criterion 21.)

### Finance totals and the metric catalog

24. The finance metrics marked "From an import" (Total earned income, Total public support, Total private support, Total operating expenses, In-kind donations) are worked out on the server from the imported lines by category for the fiscal year, for each of Proposed, Approved or Amended, Projected, and Actual. Total operating revenue uses its catalog formula. None is typed.
25. In the Task 2.5 "Totals, goals, and comparisons" section, for a fiscal year, the finance totals appear with the Actual figure (labeled "from AO sheet") and the budget figure beside it. Goals and comparisons with the previous fiscal year follow the Task 2.5 rules unchanged (same definition only, missing is not zero, zero baseline reads "New"). A total with any line not entered is marked "Incomplete" and is not compared.
26. CASWJ funding request stays typed (decision 7). The budget's CASWJ Funding line is the allocation CASWJ approves (Dillon 2026-11-06). Its Proposed amount is shown beside the typed request, with "Differs from the proposed budget" when the two differ; once the budget is Approved, its Approved (or Amended) amount is shown as "CASWJ allocation approved". Funding request growth is unchanged.
27. Contributed revenue and Self-generated revenue stay Open and are not shown or worked out until Dillon supplies their formulas (Task 2.0 question 12).

### Locks, privacy, isolation, and checks

28. Lock: once the organization's fiscal-year report is submitted (Task 2.3), imports, approvals, and amendments for that fiscal year are refused until an administrator reopens it with a reason.
29. Finance figures are seen only by the people in the Who table (decision 1), enforced in the database. Where finance.read is narrower than the report readers, finance rows are left out of the Totals section, charts, and later the draft summary (2.8) for people without it, with no blank rows that hint at amounts.
30. No QuickBooks: the portal stores no QuickBooks credential, has no QuickBooks connection, and no screen, role, or key changes who sees QuickBooks. QuickBooks access stays with the Finance Manager, Executive Director, and Treasurer only.
31. Isolation, in the database: nobody sees or changes another organization's budget, imports, or row failures unless the Who table allows it; ended, suspended, or revoked access stops on the next request. Board reviewers and signed-out visitors see nothing.
32. Names: no field holds a person's name, contact, or address. The budget notes block, if imported (decision 11), is limited to 2,000 characters and the import screen says "Do not include names". WJYT budgets are organization figures only; nothing about individual youth.
33. Sample data only on dev: the browser check uses a made-up CSV laid out like the real sheet, with made-up amounts. No real AO or CASWJ figures are imported before the production task (Phase 2 plan, decision 1) and the retention rules.
34. Checked at desktop and 375 px, keyboard only, with a slow and a failing network, following the approved form, table, status label, chart, and problem styles (anything new is marked proposed for Dillon). Includes: the same file refused (also renamed), a new export replacing Projected and Actual with history kept, a sheet total that differs from its lines, an unrecognized line matched by hand, approve and amend, and lock and reopen.
35. Automated tests: import allowed and refused for each role; finance read allowed and refused for each role (per decision 1), including cross-organization refusal and revoked access; same file refused, including renamed; all or nothing commit; each row check in criterion 6; blank versus zero; subtotal rows not stored and differences flagged; Approved and Amended never changed by an import; variance labels; in-kind never in revenue or expense totals; lock and reopen. Existing tests still pass.
36. Docs current (data dictionary, permissions matrix, decision log, Phase 2 plan, handoff). Version 0.11.0, release row in dev after the push.

## Out of scope

Any QuickBooks connection or change to QuickBooks access; a live Google Sheets connection (Phase 2 plan, decision 3; a later item with cost and upkeep shown); grant budget categories, matching budget lines to them, and any grant report, including the West Jordan City arts grant (decisions 6 and 17; Dillon designs these later; GitHub issue #18); CASWJ's past fiscal years from the Budget & Actuals Document (decision 12); the Consolidated Event and event blocks, which are planning tools only (decisions 13 and 16); Contributed and Self-generated revenue until their formulas are supplied; financial documentation from Google Forms, receipts, and stipends (Phase 4 narratives, later phases); the draft annual summary (2.8); board review and PDF (Phase 4); real figures (production task).

## Open decisions (proposed answer for each)

1. Who in each AO may see its finance figures (Open until Dillon answers). Proposed: a new key finance.read, held by administrators, AO leaders in their own AO, and CASWJ staff (every organization, read only, through a CASWJ membership as in Task 9). Contributors do not see finance figures. Option: also give it to anyone holding the Treasurer position in that AO, even as a contributor. Open: should contributors see them, and should the Treasurer position count? Answered by Dillon 2026-11-06: yes, as proposed, and a current Treasurer of the AO also sees its figures.
2. Who imports. Proposed: administrators only in Phase 2, as for contacts (Task 6) and enrollment (Task 2.4b), so CASWJ checks every file before it lands. Option: AO leaders import for their own AO, or CASWJ staff import for every AO (Phase 2 plan, decision 2 lets staff enter data). Answered by Dillon 2026-11-06: yes, administrators only. He also noted that a QuickBooks connection could later help produce statements of activity and budget versus actuals. That stays out of Phase 2 (no QuickBooks connection, and no change to who sees QuickBooks); proposed as a backlog item for a later phase, with its own approval.
3. Sample sheet layout. Needed before building: one copy of the Budget Template tab (blank or with made-up numbers) and the City Report Calculations category list, so the line list (criterion 20), the city categories (criterion 21), and the column guesses (criterion 3) come from the real layout, not a guess. Proposed: Dillon shares a blank Budget Template copy and the city category list, or confirms the agent may read them from the "CASWJ Portal Phase 2" Drive folder for layout only, as in Task 2.0. Answered by Dillon 2026-11-06: read them from the folder. Done the same day; see Sheet layout. That raised decisions 16 to 18.
4. Who approves a budget, and when. Proposed: CASWJ approves budgets outside the portal (for example at a board meeting); an administrator records it as Approved with the date and a note. Open: Dillon confirms who approves AO budgets and whether an AO can have more than one Amended version in a year (proposed yes, numbered). Answered by Dillon 2026-11-06: the CASWJ Board approves the budgets annually. More than one Amended version a year stays as proposed unless Dillon says otherwise.
5. What variance compares against. Proposed: Actual minus Approved (or Amended) when one exists, otherwise Actual minus Proposed, always labeled. Open: Dillon confirms which column the sheet's own Variance uses today (Proposed or Projected), so the portal matches what AOs are used to. Answered by Dillon 2026-11-06: Projected. Variance is Actual minus Projected (criterion 16).
6. City report scope. Proposed: one organization at a time in 2.6, as in Task 2.5. A combined CASWJ-wide city report (all AOs added together, plus the community impact block) goes to 2.8 or the backlog. Dillon 2026-11-06: he will design the grant budget categories later, so no grant or city report is built in 2.6.
7. CASWJ funding request. Proposed: stays typed (as today), with the imported Proposed CASWJ funding line shown beside it and differences flagged. Option: take it from the imported Proposed budget and stop typing it. Answered by Dillon 2026-11-06: as proposed.
8. In-kind and volunteer hours. Open: does the sheet's in-kind section include the value of volunteer hours, which Task 2.7 brings from Clockify? Proposed: shown apart and never added together until Dillon answers, so the same hours are not counted twice. Answered by Dillon 2026-11-06: in-kind and volunteer hours are settled later. In 2.6, in-kind lines from the sheet are imported and shown as their own section only (criterion 19); how they relate to volunteer hours is decided with or after 2.7.
9. Negative amounts. Proposed: refused as a row problem, since refunds and corrections belong in QuickBooks. Open: Dillon confirms the sheets never use negative lines (for example discounts or refunds). Dillon 2026-11-06: not sure yet. Still Open; the proposal stands for building on dev, and is checked against the sample layout (decision 3) and again before any real figures are imported. Answered by Dillon 2026-11-10: negative amounts are not allowed (refused, as built).
10. Sheet totals. Proposed: the portal always uses its own sum of the lines and flags any sheet subtotal that differs. The sheet's subtotal is never stored.
11. Budget notes. The template has one required "BUDGET NOTES" block at the bottom (not a notes column per line). Proposed: import it as one note for the budget, up to 2,000 characters, shown to finance readers, with "Do not include names" on the import screen; the preview says "Budget notes are empty (the template requires them)" when blank, without blocking. Option: do not import notes.
12. CASWJ's own budget and past years. Proposed: the same import works for CASWJ when its sheet uses the Budget Template; past fiscal years from the Budget & Actuals Document (2021-22 onward) are not imported in 2.6 (backlog), since that file has a different layout.
13. Event sections. Proposed: kept as named budget sections (Consolidated event, Event 1 to 5, with the sheet's event name). Linking a section to a portal event or production (Task 2.4) is later. Settled by decision 16: the event blocks are planning tools only and are not imported.
14. Migration. Proposed: one migration that adds the finance.read key and gives it per decision 1 (administrators, AO leaders, CASWJ staff through a CASWJ membership), plus the read rule for a current Treasurer position in the AO; tables for the Budget Template line list, budget versions and their line figures, and finance import attempts and row results, each with row-level security and history; functions for preview, commit (fingerprint check, all or nothing, lock check), approve, amend, and the finance totals. The line list is added from the Sheet layout section (names only, no amounts). No sample figures, no other roles changed. Dev dry run and apply at Checkpoint 2.
15. Rounding. Proposed: dollars to the cent; variance percents to one decimal place, as in Task 2.5.
16. Which blocks make the AO's totals (new from the sheet layout). The template has a General Operating block, a Consolidated Event block, and five event blocks. Open: is the AO's whole budget General Operating plus Consolidated Event, with Consolidated Event being the sum of the five event blocks? Proposed: yes; the finance totals (criterion 24) and the city view add General Operating and Consolidated Event, the event blocks are shown as detail and never added a second time, and the preview flags any Consolidated Event line that differs from the sum of the event blocks (criterion 7). Answered by Dillon 2026-11-06: the AO budget is the General Operating revenue and expense columns only; the event columns are planning tools only. So only the General Operating block is imported (criterion 3), and every total, variance, and the city view use it alone.
17. Starting city mapping. Moved out of 2.6 (Dillon 2026-11-06: he will design the grant budget categories later); kept here only as a starting point for that later work. Proposed, from the line and category names only:
    - Program service revenue: Ticket Sales; Participant Fees/Tuition.
    - Other earned income: Merchandise/Concessions Sales; Cast DVD & T-Shirt Sales; Earned Income Other.
    - Private contributions: Business/Corporate Donations or Grants; Business/Individual Donations; Fundraising Events; Private Support Other.
    - Other public contributions (federal, state, local): Public Support Other.
    - Independent contractor fees: Honorariums, artists, contracts.
    - Travel and housing: Travel & Lodging.
    - Facilities: Facility Rental/Mortgage; Facility Operations & Maintenance.
    - Royalties/licensing fees: Royalties & Licensing Fees.
    - Program expenses: every Production/Program line (including Cast & Artist expenses); Scripts; Sheet Music.
    - Marketing and public relations: every Marketing line.
    - General administrative/office: every Office Expenses line.
    - Other expenses: Moving Expenses; Storage Expenses; Food & Drinks for Concessions Sale; Merchandise for Sale.
    - CASWJ Funding: Dillon 2026-11-06, it is the allocation CASWJ approves. Proposed: "Not reported to the city" at the AO level, since the money is already in CASWJ's own figures and counting it again in a CASWJ-wide city report would count it twice. Dillon confirms on screen with the rest of the mapping.
    - Open, no proposal from the names alone (left unmapped in the Draft, for Dillon to set when he confirms the mapping on screen): City (West Jordan Arts Grant?); State (Utah Arts and Museums or Other public contributions?); County (SL County ZAP Grant or Other public contributions?); Event Program Advertising/Sponsorship (Private contributions or Other earned income?).
18. In-kind columns. The template has in-kind amounts only in the first column (General Operating, Proposed). Proposed: import in-kind from whatever columns hold amounts, and show "Not entered" for the rest. Open: whether AOs should also report in-kind actuals (a template change, Dillon's call; not needed for 2.6).

## Results (2026-11-06, built with Tasks 2.7 and 2.8 as version 0.11.0)

- Migration 20261106000005_budgets.sql: finance.read key (AO leader and CASWJ staff), app.can_see_finance (also a current Treasurer of the AO), the 59-line Budget Template list, budget imports and their lines, approvals and amendments, and import_budget, approve_budget, amend_budget, my_finance_orgs, finance_people. Applied to dev with Dillon's OK after a dry run that showed only the three batch migrations (no seed, no roles).
- Built as: the file is read and checked on the administrator's device (like enrollment, Task 2.4b), then saved in one all-or-nothing call. So there is no stored "unfinished preview" to reopen (criterion 9): the preview lives on the screen until Import or Cancel, and a refused file leaves nothing behind. Rows with problems and rows left Not used are stored with the import.
- Tests: 8 database (tests/db/budgets.test.mjs) and 7 app (tests/app/budget.test.ts, using the real template layout).
- Browser, as administrator on localhost against dev, with a made-up WJS FY 2026-2027 file laid out like the template: event blocks named and left out; "Paricipant Fees/Tuition" matched; a typed line under Other kept as an itemized line; a row not recognized matched by hand to Facility: Other; a negative amount refused with its row; a sheet total that differed from its lines flagged; notes imported. Same file renamed: refused. Board approval recorded (sample date Jun 15, 2026): Approved column shown, later file previews say how many Proposed lines differ. Reporting totals for the fiscal year show the six finance totals with "Actual from AO sheet" and the budget beside them. 375 px: no sideways scroll, controls at least 44 px.
- Found and fixed during the check: the import panel kept the earlier file's messages after the page reloaded (now resets); in-kind was marked Incomplete although the template has no in-kind actual column (decision 18; now not a gap).
- Not checked in the browser: an amendment, the fiscal-year lock, non-administrator views (contributor, Treasurer, board), and a slow or failing network. Each is covered by database tests.
- Dev now holds the sample WJS FY 2026-2027 budget, approved.
