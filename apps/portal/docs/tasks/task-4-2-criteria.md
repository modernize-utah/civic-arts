# Task 4.2: Annual report questions

Status: Approved by Dillon 2026-11-10 (Checkpoint 1). Every decision answered by Dillon on 2026-11-10 except the migration (9), which comes back at Checkpoint 2. Phase 4 (docs/phases/phase-4-plan.md, approved 2026-11-10). No code yet. A migration is expected (decision 9). Built together with 4.1 and 4.3, decisions first.

Each AO answers its annual report in the portal instead of a Google Doc. The sections and questions come from the Master Annual Report template (read 2026-11-10, structure only); the screens follow the approved design (docs/annual-report-design-proposal.html). Numbers the portal already has are shown beside the questions they relate to, so AOs do not retype them. Approving sections and submitting the report are Task 4.3.

## Sections and questions (from the template)

| Section | Contents | Factor |
| --- | --- | --- |
| Cover and instructions | Year, organization, due date, progress; the template's introduction | |
| Initial data tracking | A checklist of the portal records the report relies on, each with its status from the portal: volunteer hours (2.7), event attendance (2.4), committee roles as of January 31 (Phase 1), event locations (2.4), next year's events (2.4), CASWJ Corner building requests (link out) | Wellness, attendance Impact |
| Volunteer leadership compliance | The AO's compliance table and status, read only, from the CASWJ-wide compliance list (decision 7) | Wellness |
| Organizational reflection | Questions 1 to 19 (below) | Each marked |
| Financial compliance and stewardship | Budget alignment and financial discipline; financial documentation and timeliness; compensation, stipends, and role clarity (two parts) | Wellness |
| Financial planning and budget | Budget completion status (from Task 2.6: the next fiscal year's proposed budget, Complete or Incomplete), budget alignment and realism, financial sustainability planning | |
| Photos | As in the monthly check-in | |
| Agreement and submit | Task 4.3 | |

Organizational reflection, questions 1 to 19: data and materials submission (with "how many times did you submit materials at least 45 days before an event", now 45 per Dillon); attendance and volunteer tracking; event attendance overview (estimated total, with the portal's total beside it); capacity awareness (per venue); high-demand events; lower-attendance events; planning and adjustment; data collection challenges; continuous improvement; CASWJ guidance and support; access and inclusion efforts; success stories and testimonials (up to three); organizational growth and evolution; goal achievement (with the year's goals and results from 2.5 beside it); goal gaps and learning; partnerships (up to three, or one partner for next year); cross-organization collaboration this year (list, then how); cross-organization collaboration next year; use of CASWJ funding.

## Who

| Action | Administrator | AO leader (own AO) | Contributor (own AO) | CASWJ staff (every organization) | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See the AO's annual report | Y | Y | Y | Y | During board review only (4.5) |
| Write answers while a section is not locked | Y | Y | Y | Y | N |
| Edit the question list for a year | Y | N | N | N | N |

## Acceptance criteria

### The report page

0. Report year dates (decision 1): before Opens, AO members can read the year's questions but not answer; between Opens and the Deadline, they answer; after the Deadline the report is closed and read only, whether submitted or not.
1. A new "Annual report" page. Choosing an AO and a report year opens that AO's report in the approved design: the cover (gradient, wordmark, year, organization, due date, progress), the section menu on the left with each section's status, and the sections in order.
2. The report year is a calendar year; the finance sections use the fiscal year ending in it and the next fiscal year's proposed budget (Task 2.8 decision 3).
3. Each question shows its Wellness and Impact factor tags, as in the template.
4. Numbers beside questions come from the portal, read only, with links to where they are entered: total attendance and events at or near capacity (question 3, 4, 5, 6), volunteer hours (question 2), this year's goals and results (questions 14 and 15), the budget figures (financial sections). Missing numbers say "Not entered", never 0.

### Answers

5. Written answers save on their own exactly as in Task 2.3 and 4.1: Saving, Saved with time and name, Not saved with Retry, kept on the device until confirmed, leave warning, restored after an interruption, cleared on sign-out; no silent overwrite ("Keep theirs / Use mine"); every change keeps who and when, with history.
6. Some answers are not free text (decision 3): the 45-day count is a whole number; the estimated total attendance is a whole number shown beside the portal's total; capacity awareness is one row per venue used that year (from events) with "Sold out or reached capacity", "Approached capacity", or "Fell below expected"; success stories, partnerships, and this year's collaborations allow up to three entries each.
7. Each answer allows up to 3,000 characters (as in 4.1), with a counter near the limit. Boxes that may mention people show "Do not name youth participants".
8. A section shows "Needs attention" (pink flag) while any required answer is empty, "Draft" once something is saved, and "Not started" before that. Required answers are decision 4.

### Question list

9. The questions live in the portal as a list for each report year, kept by administrators: wording, order, section, factor tags, answer type, and required or not. A new year starts as a copy of the previous year's list. Changing a question after AOs have started answering keeps both versions; existing answers stay tied to the wording they answered (decision 5).
10. The 2026 report starts from the Master Annual Report template's questions, with "30 days" changed to "45 days" (Task 2.0 question 14).

### Privacy, isolation, and checks

11. Isolation in the database: nobody sees another AO's report unless the Who table allows it; board reviewers see nothing until board review (4.5); ended, suspended, or revoked access stops on the next request.
12. No field holds youth names. Sample data only on dev.
13. Checked at desktop and 375 px, keyboard only, with a slow and a failing network, and two sessions editing the same answer; the section menu opens with the keyboard.
14. Automated tests: writing allowed and refused per role; cross-AO refusal; conflict refusal; answer types (whole numbers, per-venue choices, up to three entries); required answers drive "Needs attention"; question versions keep old answers on their wording; numbers beside questions never show missing as zero. Existing tests pass.
15. Docs current.

## Out of scope

Approving sections, the acknowledgment, and submitting (4.3); staff review comments (4.4); board scoring (4.5); the PDF (4.6); importing earlier years' answers (the report page links to each AO's 2025 Google Doc instead, decision 8).

## Open decisions (proposed answer for each)

1. Report year and due date. Proposed: one report per AO per calendar year, due February 14 of the next year at 11:59 pm Utah time (from the template), stored as a setting administrators can change. Changed by Dillon 2026-11-10: each report year has its own dates, set by administrators: Created (prepared by CASWJ), Opens (AOs can start answering; before it they can read the questions only, Dillon 2026-11-10), and Deadline (the report closes: no additions or changes after it). Also, per Dillon 2026-11-10: the board review window (start and end), the board meeting date, and the finalized date, used by 4.5 and 4.6.
2. Initial data tracking. Proposed: shown as a checklist with statuses from the portal (for example "Volunteer hours: imported" or "Not imported") instead of links to Google Sheets; the CASWJ Corner building request stays a link to wjarts.org. Answered by Dillon 2026-11-10: as proposed.
3. Answer types. Proposed as in criterion 6. Answered by Dillon 2026-11-10: as proposed.
4. Required answers. Proposed: every question in the template is required except the extra entries (second and third success story, partner, or collaboration). Answered by Dillon 2026-11-10: as proposed.
5. Changing questions. Proposed: administrators can edit next year's list any time; editing the current year's list after answers exist creates a new version and keeps answers on the wording they answered. Answered by Dillon 2026-11-10: as proposed.
6. Question 1's count. Proposed: typed by the AO for now; counting it from event submission dates comes with event operations (Phase 3). Answered by Dillon 2026-11-10: as proposed.
7. Compliance in the report. Proposed: the read-only table from the CASWJ-wide compliance list (Phase 4 plan decision 15), built in this task so the report can show it. Answered by Dillon 2026-11-10: as proposed.
8. Earlier years. Proposed: no import of past reports; 2026 is the first year in the portal. Changed by Dillon 2026-11-10: no import, but each AO's report page links to its 2025 Google Doc (administrators add the link).
9. Migration. Proposed: one migration adding report years with their due date, the question list with versions, answers with history (text, number, choice, and list types), and the compliance list (decision 7); row-level security and the save and conflict functions. The 2026 question list is added from the template (wording only). No sample answers, no role changes.

## Results (2026-11-10, built with Tasks 4.1 and 4.3; not pushed yet)

- Migration 20261110000002_annual_reports.sql applied to dev with Dillon's OK. It adds the 2026 report year (no dates) and its 28 questions, worded from the Master Annual Report template (read 2026-11-10) with 45 days. Questions with several parts are separate entries (reflection 1a to 1c and 17a and 17b; financial compliance 3a and 3b); question 1 of Financial planning (budget completion status) is shown from the portal, not typed.
- Fiscal years in the finance questions (Dillon 2026-11-10): as the template does, the year in progress when the report is written and the next one (2026 report: July 2026 to June 2027, and July 2027 to June 2028). This replaces criterion 2's "fiscal year ending in it" for the question wording.
- Pages: Annual report (/annual) and Report years (/annual/years, administrators). 12 database tests (tests/db/annual-reports.test.mjs) pass.
- Compliance (decision 7) is read from the onboarding checklists: the AO's committee members and key volunteers, with background check consent, code of conduct and ethics, and conflict of interest, as of January 31 of the next year. "Sent" is not tracked apart from "signed", and the volunteer leader survey appears only once administrators add that onboarding item. Open for Dillon: whether this is enough or the separate CASWJ-wide compliance list (Phase 4 plan decision 15) is still needed.
- Goals beside questions 14 and 15, and budget figures beside the finance questions, are links to the Annual summary and Budgets pages, not the figures themselves.
- Browser check as administrator on dev (2026-11-10): set 2026 dates (Opens November 10, 2026; Deadline February 14, 2027, 11:59 pm, sample dates for the check; Dillon sets the real ones); WJS report: cover, section menu, needs-attention flags, an answer saved and survived a reload, a sample photo uploaded and shown, photographer saved. Fixed: the section menu covered the sidebar at narrow desktop widths and the answers on phones (now an icon that opens).
