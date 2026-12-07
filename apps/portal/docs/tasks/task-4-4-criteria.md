# Task 4.4: Staff review

Status: Approved by Dillon 2026-11-10 (Checkpoint 1). Every decision answered by Dillon on 2026-11-10 except the migration, which comes back at Checkpoint 2. Phase 4 (docs/phases/phase-4-plan.md, approved 2026-11-10). No code yet. Part of the Phase 4 migration batch (decision 6).

After an AO submits its annual report (4.3), CASWJ staff check it before the Board scores it. Staff leave comments the AO can see and answer, and mark the report ready for the Board. Staff never change an AO's answers.

## Who

| Action | Administrator | CASWJ staff | AO Chair or Vice Chair | Other AO members | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See submitted reports and staff comments | Y | Y (every AO) | Own AO | Own AO | Decision 4 |
| Write a staff comment | Y | Y | N | N | N |
| Reply to a staff comment | Y | Y | Y | Y (decision 3) | N |
| Mark a report "Ready for board" (and undo before the board window) | Y | Y | N | N | N |
| Reopen a report so the AO can fix an answer | Y (with a reason, as in 4.3) | N | N | N | N |

## Acceptance criteria

1. A "Staff review" list shows every AO's report for a year with its status: Not submitted, Submitted (awaiting review), In review, Ready for board; and counts of open comments.
2. Opening a report shows it read only in the approved design, with a comment control on each section and each question. Comments autosave (Saving, Saved, Not saved with Retry), keep who and when, and can be edited by their author until replied to.
3. The AO sees staff comments on its submitted report, each with a "Reply" box (decision 3). Replies autosave the same way. Comments and replies never change an answer.
4. A comment can be marked Resolved by staff; resolved comments collapse but stay in the history.
5. If an answer must change, an administrator reopens the report (4.3), the AO edits and the Chair or Vice Chair approves and resubmits; the comment thread stays attached.
6. Staff mark a report "Ready for board" when done; it then appears in the board review screen (4.5) once the board review window opens. Staff can undo it until the window opens.
7. The section menu shows a comment count on sections with open comments.
8. Isolation and permissions in the database; ended, suspended, or revoked access stops on the next request.
9. Checked at desktop and 375 px, keyboard only, two people commenting at once, and a failing network.
10. Automated tests: comment and reply allowed and refused per role; comments never change answers; ready-for-board only by staff and administrators; board cannot see a report before it is ready and the window is open. Existing tests pass.

## Open decisions (proposed answer for each)

1. Who reviews. Proposed: CASWJ staff and administrators; no assignment of reviewers per AO. Answered by Dillon 2026-11-10: as proposed.
2. Review deadline. Dillon chose the report-year dates without a staff review date (4.2 decision 1). Proposed: no separate date; staff finish before the board review window opens. Answered by Dillon 2026-11-10: as proposed.
3. Who in the AO can reply. Proposed: any AO member who can see the report (leaders and contributors); the Chair or Vice Chair is notified in the portal. Answered by Dillon 2026-11-10: as proposed.
4. Board and staff comments. Proposed: board reviewers see resolved and open staff comments read only in the board screen, so they know what was checked. Answered by Dillon 2026-11-10: as proposed.
5. Email. Proposed: none; new comments show in the portal (home page reminders, like 4.1). Email is its own approval. Answered by Dillon 2026-11-10: as proposed.
6. Migration. Proposed: comments and replies with history, review status, and their access rules, in the Phase 4 migration batch.

## Results (2026-11-10, built with Tasks 4.5 and 4.6; not pushed yet)

- Migration 20261111000001_review_board_final.sql applied to dev with Dillon's OK (dry run showed only that file, no seeds or roles; 25 of 25 match). Database tests cover comments, replies, resolve, ready for board, and who may do each (246 database tests pass).
- Built: Staff review page (/review, staff and administrators) listing each AO's status, open comments, submitted time, and Mark ready or Undo (undo hidden once the board window opens); comment threads on the annual report page under each section heading and each question (Add a staff comment, Reply, Edit until replied to, Mark resolved, Open again); open-comment counts in the section menu and a notice at the top. Comments save on their own (Saving, Saved, Not saved with Retry) and never change answers.
- Browser check as administrator on dev: submitted the sample WJS report (sample answers marked "dev sample data"), added a staff comment on question 2 (saved on its own), replied (the comment then lost Edit), resolved it (collapsed, count cleared), marked WJS ready.
- Not checked yet: an AO member's view and reply (needs a sample sign-in), two people commenting at once, a failing network, keyboard-only and 375 px for the comment controls.
