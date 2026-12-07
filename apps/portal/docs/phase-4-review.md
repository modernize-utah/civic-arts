# Phase 4 review: Annual review and monthly check-in

Task 4.7, Step 18 (docs/tasks/task-18-report-run-through-criteria.md, approved by Dillon at Checkpoint 1 on 2026-11-18). Prepared 2026-11-18 for Dillon, the only reviewer. The run-through used sample data on the dev database only. Nothing was sent, no one was invited, and production was only read.

## 1. Preview

- Where it ran: the dev server on Claude's computer (localhost:3000), started from a normal shell against the dev database (caswj-portal-dev), signed in as Dillon's administrator account (Dillon typed his own code).
- Code: branch claude/step-18-report-runthrough-build-86a092, starting from main 0.37.0 (73bd729). The fixes found in the run are 0.37.1 (commits 4a8f820 and 489fa39).
- Roles: View as a role on dev (saves go through a hidden stand-in account) for the AO Chair, AO contributor, AO leader, CASWJ staff and Board reviewer steps; Dillon's own account for the administrator and Executive Director steps.
- Before the run: dev reminders could not email anyone (emails off, no run key, no role ticks, only Dillon's own test address on the list). Dev's 2026 dates matched production's. WJS 2026 had 4 final versions.

## 2. What Phase 4 delivered

| Task or step | What it does | Version |
| --- | --- | --- |
| 4.1 Monthly check-in | The month's numbers from the portal, five written answers, photos with the photographer's name, submit; due the second Wednesday of the next month | 0.12.0 |
| 4.2 Annual report questions | The yearly question list with versions, answers that save on their own, report years with their dates | 0.12.0 |
| 4.3 Section approval and submit | The Chair or Vice Chair approves and locks each section, then signs and submits; an administrator can reopen with a reason | 0.12.0 |
| 4.4 Staff review | Staff comments on sections and questions, AO replies, Resolved, Ready for board | 0.13.0 |
| 4.5 Board review and scoring | The 18 criteria rubric, Wellness 40% and Impact 60%, the variety note, funding recommendation, Board results | 0.13.0 |
| 4.6 Finalize and PDF | Final versions with amendments and reasons, the PDF on US Letter | 0.13.0, PDF fixes 0.14.1 |
| Step 12 | Rich text answers (bold, lists, links) | 0.31.0 to 0.31.2 |
| Step 13 | Organization profile as the report's first section, frozen at submit | 0.33.0 |
| Step 15 | Finance forms moved out of the report to their own page | 0.35.0, 0.35.1 |
| Step 16 | Days left to the deadline on the report cover | 0.36.0 |
| Step 17 | 24px between stacked sections | 0.37.0 |
| Step 18 | This run-through and the fixes below | 0.37.1 |

## 3. The run-through (WJYT 2026 on dev)

| # | Stage | Result |
| --- | --- | --- |
| A1 | Before starting | Pass. Report years shows production's dates; 28 questions; 18 rubric criteria (9 Wellness, 9 Impact). WJYT has no Chair on dev, so Claude used View as "AO leader, Chair" (no data change). |
| A2 | Organization profile | Pass. Mission, privacy and AI use filled in; CASWJ email, Mailchimp and Facebook Messenger ticked (the follow-up note and "Not an approved channel" show); a sample PDF uploaded (a second upload replaced it, so version 2 and its history also work). The report's Organization section showed it live. |
| A3 | Cover | Pass. "74 days left" in white, bold (more than 7 days left). Stacked sections 24px apart. |
| A4 | Answers | Pass. As the contributor, 23 answers with bold, a bulleted list and a link; Saving and Saved; counts only, no youth names. The Chair answered the last one. No finance forms in the report; the Finance forms page opens. |
| A5 | Photos | Pass. Three plain made-up images (shapes, no people); "Needs credit" until the photographer is added; the Photos section cannot be approved while a photo has no photographer. Larger preview, Previous and Next (Next off on the last), Remove. Two photos kept, credited "Sample Photographer". |
| A6 | Section approval | Pass, with problems 1 to 3. Approve is off while an answer is missing; the lock message; all 7 sections approved; one unlocked and approved again. A contributor saving into a locked section is refused by the database ("section_locked"), checked as the sample WJYT volunteer and rolled back. |
| A7 | Submit | Pass. Submit stays off until every section is approved; name, "Chair" and the date fill in; the thank-you message; the whole report read-only; days left no longer shown. |
| A8 | Staff review | Pass. WJYT listed as "Submitted (awaiting review)"; a staff comment on a section and one on a question; the Chair's reply; both marked Resolved; "Ready for board". |
| A9 | Reopen (one fix) | Pass. Reopened with a reason; the Chair unlocked one section, changed one answer, approved and resubmitted; the history (18 lines) keeps both submits and the reason; the comment thread is kept. Open question: "Ready for board" stays on (issue #58). |
| A10 | Board window | Pass. Dev's deadline moved to Nov 17 and board review start to Nov 18: the cover shows the passed deadline, the report stays submitted. |
| A11 | Board scores | Pass. Board reviewer (stand-in): all 18 scored, the first one with the keyboard only; 8 on all nine Wellness criteria shows the variety note; Wellness 8.0, Impact 7.2, Overall 7.5 (40% and 60%, checked by hand); funding Yes with a rationale. Dillon as Executive Director: his own card started empty; 7.4, 8.1, 7.8; funding No. |
| A12 | Results | Pass. Board results shows each card; the Executive Director's is shown apart and not counted, as designed. Feedback and a made-up 95% saved. |
| A13 | Finalize and PDF | Pass. "Final, version 1"; the PDF has 8 US Letter pages, the cover, the Board's results, the Organization section first, the answers with the link and bold type, and the photos with "Photo: Sample Photographer". |
| A14 | Amendment | Pass, with problem 5. Funding changed to 90%, then version 2 with a reason; it says "Changed from version 1: the Board's results"; version 1 still opens with 95%. |
| A15 | Who sees what | Pass. WJYT contributor: the final report, PDF and averages, and the staff comments (resolved ones folded). WJS leader: nothing of WJYT (report, answers, comments, scores, finals, PDFs). Staff and Board reviewer: the report, comments, finals and PDFs (Task 4.4 decision 4, Task 4.6 decision 3). Nobody but administrators sees another person's scores. Checked in the database as sample people, rolled back. |
| A16 | Monthly check-in | Pass. WJYT October 2026: five answers (with bold), one photo with its photographer, Saving and Saved; the contributor cannot submit, the AO leader submits; "Due Wednesday, November 11, 2026" and "Submitted late". Staff and administrators see it; a WJS leader sees none of it. |
| A17 | Put dates back | Pass. Dev's 2026 dates read back exactly as before (opens Nov 16, deadline Jan 31 11:59 PM, board review Feb 6 to 27, meeting Feb 13, finalized Feb 28). WJS still has 4 final versions, last made Nov 10. No reminder was logged. |

Also checked: nine report screens at 375px (no sideways scroll); approve, submit and scoring with the keyboard (problem 2 found and fixed). The WJYT 2026 report stays on dev as sample data, finalized (versions 1 and 2), with the October check-in.

## 4. Verification results

| Check | Result |
| --- | --- |
| Unit tests (app) | 195 pass, including tests/app/run-through.test.ts (new) |
| Database tests | 386 pass |
| Typecheck and production build | Pass |
| Code review of 0.37.1 | 6 found; 2 fixed (a quick second save no longer cancels the refresh; Submit's focus starts on the list of unanswered items); 4 kept: Cancel cannot put focus on a Submit button that is disabled while a save finishes; refresh before redirect may render the page twice; the focus code is repeated in two components; the other screens are issue #57 |
| Migrations | 54 in the repository, 54 on dev, 54 on production, the same list (latest 20261118000001) |
| Row-level security | On for every table on dev (103). On production, 7 old tables (the old agenda builder and old tools) have none; they were made read-only for the public key in Steps 2 and 6 |
| Sample data only on dev | Everything typed in the run is made up and marked "Sample"; counts only; no youth names; photos are shapes. The only person on dev not marked sample is Dillon's own administrator account |
| No email | Dev reminders off before and after; no reminder log line during the run |

## 5. Production check and "Before AO leaders start"

Read only on 2026-11-18. Nothing on production was changed.

1. Live version 0.37.0 (73bd729, production) in the footer and on Releases. The Releases page has no rows yet (issue #49).
2. The 2026 dates match: opens Nov 16, deadline Jan 31 11:59 PM, board review Feb 6 to 27, meeting Feb 13, finalized Feb 28.
3. The 28 questions and the 18 rubric criteria are the same as dev's.
4. The five finance form links are on, each with its icon and a Google Forms link.
5. Members and who can approve and submit (Chair or Vice Chair with portal access):

| AO | Active members | Can approve and submit |
| --- | --- | --- |
| Jordan River Chamber Orchestra | 0 | Nobody |
| Literary Arts Society of West Jordan | 2 | 2 |
| Sugar Factory Playhouse | 12 | 2 |
| Visual Arts Society of West Jordan | 5 | Nobody |
| West Jordan Community Band | 8 | 2 |
| West Jordan Jazz Band | 1 | Nobody |
| West Jordan Symphony | 9 | Nobody |
| West Jordan Winds | 0 | Nobody |
| West Jordan Youth Theatre | 9 | 1 |

6. 2026 annual reports started: 0. Organization profiles: 1 started (WJS, channels only); none has a mission, privacy or AI answer yet.
7. Production email reminders are still Paused (no run key). Checkpoint 4 is separate.
8. Photo, document, profile photo and final report storage are private. The old agenda attachments storage is public (from the old agenda builder).

Decided 2026-11-20 (Dillon, Step 19; docs/decision-log.md): short names kept; current AO leaders loaded on production; JRCO and Winds left with no members for now; production Releases page left empty until the next release.

Before AO leaders start (for Dillon to decide, one at a time, not in this step):

- Who approves and submits for Visual Arts, Jazz Band and the Symphony, which have members but no Chair or Vice Chair in the portal.
- Jordan River Chamber Orchestra and West Jordan Winds have no members yet.
- Short names on production are the full names, so the PDF is named, for example, "West Jordan Youth Theatre 2026 Annual Report v1.pdf" and messages say "Mark West Jordan Youth Theatre ready". Dev uses WJS, WJYT. Decide whether to set short names.
- Release rows on production (issue #49).

## 6. Limitations

- View as is not a real sign-in. The database applies the same rules, but no non-administrator signed in for this run. One stand-in account per administrator is renamed for each role, so earlier saves on dev show the latest stand-in name (for example "Preview: CASWJ staff" on an approval the Chair made), and the Chair saw "Edit" on a staff comment because the stand-in wrote both. Neither happens with real accounts.
- Two scorecards only (the Board reviewer stand-in and Dillon), and Dillon's is not counted, so the averages come from one card.
- Not checked: slow networks, two people editing at once, a real phone, Safari.
- Typing "- " to start a list did not work through Claude's automated typing; the toolbar button was used. Dillon confirmed by hand in Step 12 that it works.
- The October check-in shows "Submitted late" although the page says check-ins start with December 2026 and earlier months are never marked overdue (only "overdue" is skipped, not "late"). Left as it is; Dillon can ask for a change.
- The Board reviewer screen was checked at 375px only for sideways scroll, not for every control.

## 7. Rollback plan

- App: Vercel instant rollback to the 0.37.0 deployment (73bd729). 0.37.1 has no database change.
- Database: nothing changed in this step. Phase 4 migrations only add tables and functions, so they stay after any app rollback.
- Dev data: the WJYT 2026 report, its finals, the October check-in and one LASWJ answer pair are sample data and can stay.

## 8. Problems found

| # | Problem | Where it ended |
| --- | --- | --- |
| 1 | After the last required answer saved, the Approve button still said "1 required answer missing" until the page was reloaded | Fixed in 0.37.1 (4a8f820, 489fa39): the annual report page is fetched again when an answer turns filled or empty |
| 2 | Keyboard: pressing Approve, Unlock, Sign and submit or Submit check-in dropped focus to the top of the page | Fixed in 0.37.1: focus goes to the question (or the list of unanswered items) and back to the button on Cancel |
| 3 | After two actions in a row with the same message (for example two "Mark ready" or two unlocks), the page kept showing the old state | Fixed in 0.37.1 on the annual report, Staff review, Board results and check-in screens; the other screens are issue #57 |
| 4 | "Ready for board" stays on after a report is reopened and resubmitted | Issue #58 (needs a decision and a database change) |
| 5 | The Board results version list showed "...to 90.. PDF ready." | Fixed in 0.37.1: one stop after the reason |

## 9. Dillon's look

2026-11-18: Pass (Dillon, on dev, signed in as himself: the WJYT 2026 report, Board results and the version 2 PDF).
