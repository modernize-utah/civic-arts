# Task 4.1: Monthly check-in

Status: Approved by Dillon 2026-11-10 (Checkpoint 1). Dillon answered decisions 1 to 3 and 5 to 9 on 2026-11-10; decision 4 follows CLAUDE.md; only the migration (10) remains, which comes back at Checkpoint 2. Phase 4 (docs/phases/phase-4-plan.md, approved 2026-11-10). No code yet. A migration is expected (decision 10). Built together with other approved Phase 4 tasks, decisions first.

Each AO submits a short check-in for each month: the month's numbers shown from what is already in the portal, five written answers, and photos. It follows the approved design (docs/annual-report-design-proposal.html, revision 7, with photos) and the Phase 2 entry rules: autosave, no silent overwrite, history, missing kept apart from zero, Submit separate from saving.

## What the check-in holds

| Part | From | Notes |
| --- | --- | --- |
| The month's numbers (read only) | Events and rehearsals (2.4), volunteer hours (2.7) | Events held, attendance, rehearsals held, volunteer hours and volunteers for that month; "Not entered" where nothing is in yet |
| Share a story from your organization | Typed | Decision 4 |
| What went well | Typed | |
| Where CASWJ can help | Typed | |
| Coming up next month | Typed | |
| Budget concerns | Typed | |
| Photos | Uploaded | Photographer required, caption optional; each saves on its own; add more any time; opens in a preview (Phase 4 plan, decisions 16 and 17) |

## Who

| Action | Administrator | AO leader (own AO) | Contributor (own AO) | CASWJ staff (every organization) | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See an AO's check-ins | Y | Y | Y | Y | Submitted check-ins only, read only (decision 8) |
| Write answers and add photos while not submitted | Y | Y | Y | Y | N |
| Submit (locks the month) | Y | Y | N | N | N |
| Reopen a submitted month, with a reason | Y | N | N | N | N |

Same keys as Phase 2 reporting (reports.enter, reports.submit). Enforced in the database.

## Acceptance criteria

### The check-in page

1. A new "Monthly check-in" page. Choosing an AO and a month opens that month's check-in, styled per the approved design: a header with the month, the due date, and its status (Not started, Draft, Submitted on time, Submitted late, Overdue).
2. A list of the AO's months shows each month's status with the approved status labels, newest first, so missing months stand out.
3. The month's numbers appear at the top, read only, worked out on the server from events, rehearsals, and volunteer entries dated in that month, with links to where they are entered. Missing is "Not entered", never 0.

### Answers

4. Five text boxes, one per question (decision 3 for the length limit). Each saves on its own as people type, exactly as in Task 2.3: Saving, Saved with the time and name, Not saved with Retry, kept on the device until confirmed, warned before leaving, restored after an interruption, cleared on sign-out.
5. No silent overwrite: a stale save shows "Changed by [name] at [time]. Keep theirs / Use mine." Nothing is merged.
6. Every change keeps who and when; each answer's history can be opened.
7. The story box reminds people not to name youth participants (decision 4).

### Photos

8. Photos are added from the same page: drag or choose files, JPG, PNG, or HEIC, up to 10 MB each. Each photo saves as soon as it uploads; more can be added any time while the month is not submitted.
9. Each photo needs a photographer's name before the month can be submitted; the caption is optional with the hint "Do not include names". Photo credit shows as "Photo: [photographer]".
10. Selecting a photo opens a larger preview with the caption, credit, previous and next, close, and Remove (for people who may edit).
11. Photos are stored with the portal's own storage on dev, sample photos only (decision 6). Each photo keeps who added it and when.

### Submit, due dates, and reminders

12. Submit is a separate button for AO leaders and administrators. Before submitting, the page lists anything missing (unanswered questions, photos without a photographer) and asks for confirmation; empty answers are allowed only if the person confirms (decision 5).
13. Submitting locks the month (answers and photos read only) and records who and when. An administrator can reopen with a reason; the history keeps both.
14. Due date: the second Wednesday of the following month (Dillon 2026-11-10), worked out in Utah time. The status says On time or Late from the submit date, and Overdue once the due date passes without a submit.
15. Reminders in the portal only: the home page shows AO members their organization's check-ins that are due within 7 days or overdue (decision 7). No email.

### Privacy, isolation, and checks

16. Isolation in the database: nobody sees another AO's check-ins or photos unless the Who table allows it; ended, suspended, or revoked access stops on the next request. Photos are not reachable by link without signing in.
17. No field holds youth names; photos follow Dillon's photo rules (the AO is responsible for releases; youth releases collected at enrollment; never named).
18. Sample data only on dev: made-up answers and placeholder images.
19. Checked at desktop and 375 px, keyboard only, with a slow and a failing network, and two sessions editing the same answer.
20. Automated tests: write and submit allowed and refused per role; cross-AO refusal; conflict refusal; lock and reopen; due-date and status rules (including months where the second Wednesday is early, and December into January); photo rules (photographer required to submit, size and type limits); missing numbers not shown as zero. Existing tests pass.
21. Docs current. Version number set when the batch ships.

## Out of scope

Email reminders (their own approval); copying photos to Google Drive (needs a Drive connection, its own approval); CASWJ's own monthly check-in (decision 2); the annual report sections (4.2 onward).

## Open decisions (proposed answer for each)

1. First month. Proposed: check-ins start with the month after this ships; earlier months can be filled in but are not marked overdue. Answered by Dillon 2026-11-10: as proposed.
2. Which organizations. Proposed: every AO; CASWJ itself does not file a check-in. Answered by Dillon 2026-11-10: as proposed.
3. Answer length. Proposed: up to 3,000 characters each, with a counter near the limit. Answered by Dillon 2026-11-10: as proposed.
4. Youth in stories. Proposed: the story box shows "Do not name youth participants", and the check-in never stores youth names (CLAUDE.md). Required by CLAUDE.md (no choice needed).
5. Empty answers. Proposed: allowed with a confirmation ("2 questions have no answer. Submit anyway?"), since some months are quiet. Answered by Dillon 2026-11-10: as proposed.
6. Photo storage. Proposed: the portal's own file storage (Supabase Storage) on dev, sample images only, private to signed-in readers. Its free-plan size limit will be checked before real photos; moving photos to each AO's Google Drive folder is a later connection. Answered by Dillon 2026-11-10: as proposed.
7. Reminders. Proposed: the home page lists due and overdue check-ins for each AO member; administrators see every AO's overdue months. Answered by Dillon 2026-11-10: as proposed.
8. Board. Proposed: not in 4.1. Answered by Dillon 2026-11-10: board reviewers can read every AO's submitted check-ins (read only, no drafts, no changes to answers or photos). This widens board access beyond the combined view.
9. Who submits. Proposed: AO leaders and administrators, as for reports. Answered by Dillon 2026-11-10: as proposed; CASWJ staff write but do not submit.
10. Migration. Proposed: one migration adding check-ins, answers with history, photos with their records, a private storage bucket with access rules, and the save, submit, reopen, and photo functions. No seed data, no role changes.

## Results (2026-11-10, built with Tasks 4.2 and 4.3; not pushed yet)

- Migration 20261110000001_monthly_checkins.sql applied to dev with Dillon's OK (dry run showed only it and 000002; dev and the repository match, 24 of 24 migrations). New key reports.board_read on the Board reviewer role only.
- Pages: Monthly check-in (/checkins) and "Your tasks" reminders on Home. 13 database tests (tests/db/monthly-checkins.test.mjs) and app tests pass.
- Photos go straight from the browser to the private Storage bucket with a one-time upload link (hosting caps server uploads near 4.5 MB), then the portal records them; the database checks the uploader, type, and size.
- Browser check as administrator on dev (2026-11-10): October 2026 WJS check-in: numbers shown with "Not entered" for missing; an answer saved on its own and survived a reload; the submit step listed the 4 unanswered questions, submitted as "Submitted on time" and read-only; reopened with a reason back to Draft. Found and fixed: the due date was missing for months before December 2026 (now worked out on the page), and the unanswered list was stale after typing (now live).
- Not checked: another role's view (needs a sample sign-in by Dillon), keyboard-only pass, slow network, two sessions on one answer (covered by database tests).
