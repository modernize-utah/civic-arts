# Step 18: Annual report run-through (Phase 4.7 review release)

Status: Approved by Dillon at Checkpoint 1 on 2026-11-18, with one change: the monthly check-in is added to the run-through (stage A16). Phase 4, Task 4.7 (docs/phases/phase-4-plan.md: "Like Task 2.9: preview, change summary, checks, limitations, rollback"). Mostly a checklist and a written package, like Task 2.9. No new features. Database change: none planned. New package: none. Version: none unless a fix ships (then 0.37.1).

## Why now

Production's 2026 annual report opened Nov 16, 2026. The deadline is Jan 31, 2027, 11:59 PM Utah. Board review runs Feb 6 to 27, with the board meeting Feb 13, and reports are finalized Feb 28. No AO has started a report yet. The annual report (Tasks 4.1 to 4.6 in 0.12.0 and 0.13.0, plus Steps 12, 13, 15, 16 and 17) has never been taken all the way through in one go since those changes. Dillon chose this step on 2026-11-18 so one sample report goes through every stage, in every role, before AO leaders start.

## Decided by Dillon (2026-11-18, question window)

1. **Who runs it:** Claude, on the dev site, signed in as Dillon's administrator account, using **View as a role** (on dev, saves go through the hidden stand-in account) for the AO Chair, CASWJ staff and Board reviewer steps. Dillon does not click through each role.
2. **Which report:** **WJYT 2026**, a new report on dev (nothing started there). WJS 2026 (final version 4) is left as it is.
3. **Reaching each stage:** Claude **moves dev's 2026 dates** on Report years step by step, then puts them back to production's dates, as in Step 16.
4. **Problems found:** **small fixes with no database change ship in this step as 0.37.1**. Anything bigger becomes a GitHub issue for Dillon to choose.
5. **Production:** a **read-only check** of production before AO leaders start. Nothing on production is changed.
6. **Dillon's part:** a **15-minute look** at the finished WJYT report, the Board screen and the PDF on dev, signed in as himself, then Pass or what to change. He also approves docs/phase-4-review.md.

## Where it runs

- The dev server on Claude's computer (localhost, this step's branch, same code as main 0.37.0) against the dev database (caswj-portal-dev). It runs from a normal shell, as in earlier steps.
- Dillon signs in on localhost in the browser pane himself (email code). Claude never enters a code.
- Sample data only. Everything typed for WJYT is made up, uses counts only, and names no youth (CLAUDE.md, Data rules). Photos are plain made-up images with no people in them, credited to "Sample Photographer".
- No email goes to anyone. Before starting, Claude checks that dev's reminders cannot reach a real inbox during the run (sample addresses are example.com; Dillon's test inboxes are noted if any reminder would go to them).

## Part A: the run-through on dev (WJYT 2026)

Each stage is done through the real screens. Each result is written down as passed or failed, with a screenshot for the review doc where it helps.

| # | Stage | As | What is checked |
| --- | --- | --- | --- |
| A1 | Before starting | Administrator | Report years shows 2026 with production's dates; the 2026 question list and rubric are there; WJYT has a Chair (if the sample WJYT leader has no Chair position, Claude's call: View as "AO leader, Chair" in WJYT gives it, no data change) |
| A2 | Organization profile | View as AO leader, Chair, WJYT | Fill the WJYT profile (mission, channels with one avoided channel, privacy, AI use, one sample PDF document); the report's Organization section shows it live |
| A3 | Cover | View as AO leader, Chair, WJYT | Cover shows the deadline and the days left (Step 16) in the right color; sections are 24px apart (Step 17) |
| A4 | Answers | View as AO Contributor, WJYT, then Chair | Answer every required question with rich text (Step 12: bold, a list, a link); Saving and Saved; counts only, no youth names; finance forms are not in the report (Step 15) and the Finance forms page opens |
| A5 | Photos | View as AO leader, Chair, WJYT | Upload 2 or 3 sample photos with the photographer's name; the larger preview, previous and next, remove; a photo without a photographer is refused |
| A6 | Section approval | View as AO leader, Chair, WJYT | Approve is off while a required answer is missing; the lock message; approve and lock each section; unlock one and approve it again; a contributor cannot change a locked section |
| A7 | Submit | View as AO leader, Chair, WJYT | Submit stays off until every section is approved; the name, role and date fill in; submit, the thank-you card, the whole report locked |
| A8 | Staff review | View as CASWJ staff | WJYT on the Staff review list as Submitted; a comment on a section and on a question; the Chair's reply (View as Chair); Resolved; Ready for board |
| A9 | Reopen (one fix) | Administrator, then Chair | Reopen with a reason; the Chair unlocks one section, changes one answer, approves and resubmits; the history keeps both submits and the comment thread |
| A10 | Board window | Administrator | Move dev's 2026 deadline to before today and the board review start to today (Report years). The report shows the deadline has passed and stays submitted |
| A11 | Board scores | View as Board reviewer (CASWJ), then Dillon's own account as Executive Director | All 18 criteria scored, the variety note appears for even scores, Wellness, Impact and Overall shown with one decimal (40% and 60%), funding recommendation saved; a reviewer sees only their own scores |
| A12 | Results | Administrator | Board results shows each member's scores and the averages; record the Board's feedback and a funding percentage (made up) |
| A13 | Finalize and PDF | Administrator | Move the finalized date to today; finalize WJYT; "Final, version 1"; the PDF opens, has the cover, the Organization section first, the answers with formatting, the photos with credits and the Board results, and prints on Letter |
| A14 | Amendment | Administrator | Amend with a reason: version 2; version 1 still readable, with what changed and why |
| A15 | Who sees what | View as AO Contributor (WJYT), AO leader (WJS), Board reviewer | WJYT members see their final report; a WJS leader cannot see WJYT's report, comments or scores; staff see it; Board reviewer sees what decision 3 of Task 4.6 allows |
| A16 | Monthly check-in (4.1) | View as AO contributor, then AO leader, WJYT | One WJYT October 2026 check-in: the five written answers with rich text, one sample photo with the photographer, Saving and Saved, submit; on time or late shown against the second Wednesday of November; staff and administrators see it, a WJS leader does not |
| A17 | Put dates back | Administrator | Dev's 2026 dates back to production's (opens Nov 16, deadline Jan 31 11:59 PM, board review Feb 6 to 27, meeting Feb 13, finalized Feb 28), checked read-only afterwards |

Also checked along the way: each screen at 1280px and 375px, and the approve, submit and scoring steps with the keyboard only. Claude's call: the WJYT 2026 report stays on dev afterwards as sample data, finalized, for later checks.
## Part B: read-only check of production

Claude only reads. Nothing is saved, moved or switched on.

1. The live version is 0.37.0 (footer and Releases page).
2. Production's 2026 report year dates match the ones above.
3. The 2026 question list matches dev's (same sections and questions), and the 2026 rubric has its 18 criteria.
4. The five finance form links are on, with their icons.
5. For each AO: active members, and whether someone holds Chair or Vice Chair (who can approve and submit). Known now: Jordan River Chamber Orchestra and West Jordan Winds have no members on production.
6. How many 2026 annual reports have been started (expected 0), and how many Organization profiles are filled in.
7. Production email reminders are still Paused (Checkpoint 4 is separate).
8. The photo and document storage exists and is private.

The results go in the review doc as a "Before AO leaders start" list. Anything that needs Dillon (for example, who submits for an AO with no Chair) is asked in the question window, one decision at a time. This step does not decide those.

## Part C: the review doc (docs/phase-4-review.md)

Written like docs/phase-2-review.md, in plain words, without em dashes:

1. Preview: where the run-through ran (dev server against dev, commit and version).
2. What Phase 4 delivered: 4.1 to 4.6 and Steps 12, 13, 15, 16 and 17, each with its version.
3. The run-through: stages A1 to A17, each passed or failed, with the screenshots that help.
4. Verification results: unit and database tests on the commit, migrations matching between the repository, dev and production, row-level security on every table, sample data only on dev.
5. Production check (Part B) and the "Before AO leaders start" list.
6. Limitations: what was not checked (for example a real non-administrator sign-in, slow networks), and anything still open.
7. Rollback plan: Vercel instant rollback to the 0.36.0 deployment for the app; Phase 4 migrations only add tables and functions, so they stay after a rollback; if 0.37.1 ships, rollback to 0.37.0.
8. Problems found: each one fixed here (with the commit) or the GitHub issue it became.
9. Dillon's look: the date and the result.

## Acceptance criteria

1. The WJYT 2026 sample report and one WJYT monthly check-in go through every stage A1 to A17 on dev through the real screens, and each stage is recorded as passed or failed.
2. Every role step uses View as a role on dev (or Dillon's own administrator account where the step is the administrator's or Executive Director's). Claude never enters a sign-in code.
3. Dev's 2026 dates are back to production's at the end, checked read-only.
4. Production is only read: no row, setting or file there changes.
5. Every problem found is either fixed in this step (small, no database change, shipped as 0.37.1 with tests passing) or opened as a GitHub issue, and listed in the review doc.
6. docs/phase-4-review.md exists, covers Part C, and is plain language without em dashes.
7. Only sample data is used on dev; nothing names a youth; no email reaches anyone.
8. Dillon's 15-minute look is done and recorded (Pass, or the changes he asked for).
9. Docs current: docs/progress.md (4.7 status), docs/now.md, docs/session-handoff.md, docs/phases/phase-4-plan.md links to the review.

## Out of scope

- New features or changes to how the report works (each needs its own criteria).
- Fixes that need a database change (they become issues).
- Deciding who submits for AOs with no Chair, or adding people on production.
- Phase 3, 5, 6 and 7 work.
- Email reminders Checkpoint 4 (production switch-on).

## What could go wrong

- **Dates left moved on dev.** If the run stops halfway, dev's 2026 dates stay wrong. A17 is done even if earlier stages fail; the handoff note lists the current dates if a session ends early.
- **The WJS 2026 report changes.** Moving the dates affects every 2026 report on dev, but WJS is already finalized, so nothing in it should change. Claude checks WJS's final versions read-only before and after (still 4 versions).
- **View as is not the same as a real sign-in.** The database applies the same rules, but a real non-administrator sign-in is not repeated here (the 2.9 review did it). Listed as a limitation; Dillon can ask for a member sign-in later.
- **One stand-in account per administrator.** The Board reviewer stand-in gives one board scorecard; Dillon's own account gives the second (as Executive Director). Two scorecards are enough to see averages, not a full board.
- **A fix grows.** If a problem needs a database change, it stops being a fix here and becomes an issue.
- **Emails.** A reminder could go out during the run if dev's reminders are on and a date moves into range. Checked before starting.
- **Real data on dev.** Everything typed is made up; the review doc's sample data check repeats the 2.9 check.

## How it will be checked, and as which roles

| Check | How | Role |
| --- | --- | --- |
| Stages A1 to A17 | Real screens on the dev server against dev, in the browser pane | Administrator (Dillon's account), View as AO leader with Chair, AO contributor, CASWJ staff and Board reviewer |
| Who sees what (A15) | View as, plus database queries as sample people (rolled back) | AO contributor WJYT, AO leader WJS, Board reviewer, CASWJ staff |
| Dates restored | Read-only query on dev | |
| Production check (Part B) | Read-only queries and the live footer | Administrator, read only |
| Tests | Unit and database tests on the final commit | |
| Any 0.37.1 fix | /code-review on the diff against main before Checkpoint 3 | |
| Dillon's look | Dillon signed in as himself on dev | Administrator |

## After shipping

- Release row: only if 0.37.1 ships (on dev).
- Help guides: offered to Dillon at Checkpoint 3 only if a fix changes a screen the guides describe.
- Progress page: 4.7 Done (or Shipped, checks open) in docs/progress.md, and the CASWJ Portal Progress page republished.
- docs/phases/phase-4-plan.md: 4.7 links to docs/phase-4-review.md.
