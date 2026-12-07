# Task 4.3: Section approval, acknowledgment, and submit

Status: Approved by Dillon 2026-11-10 (Checkpoint 1). Every decision answered by Dillon on 2026-11-10 except the migration (8), which comes back at Checkpoint 2. Phase 4 (docs/phases/phase-4-plan.md, approved 2026-11-10). No code yet. Part of the 4.2 migration (decision 8). Built together with 4.1 and 4.2, decisions first.

The AO's chair approves each section of the annual report, which locks it; when every section is approved, the chair signs the acknowledgment from the template and submits. It follows the approved design: the person icon with a check at the bottom of each section, the lock once approved, the lock message, and the thank-you close.

## Who

| Action | Administrator | AO Chair or Vice Chair (decision 1) | Other AO leaders | Contributor | CASWJ staff | Board reviewer |
| --- | --- | --- | --- | --- | --- | --- |
| Approve and lock a section | Y | Y | N (decision 1) | N | N | N |
| Unlock a section (before submit) | Y | Y | N | N | N | N |
| Sign the acknowledgment and submit | Y | Y | N (decision 1) | N | N | N |
| Reopen a submitted report, with a reason | Y | N | N | N | N | N |

Enforced in the database.

## Acceptance criteria

### Approving sections

1. At the bottom of each section, the chair sees the approve icon (a person with a check). Its label appears on hover or keyboard focus, for example "Approve section" or "Approve section: 1 required answer missing".
2. A section can be approved only when its required answers are complete (Task 4.2 decision 4). Otherwise the icon is disabled and its label says what is missing.
3. Before approving, a message says: "Approving [section] locks it, so other people can no longer change its answers. You or a CASWJ administrator can unlock it later." Approve and lock, or Cancel.
4. Once approved, the section shows the person icon with a lock and "Approved and locked by [name], [date]. Unlock". Its answers and photos are read only for everyone; the section menu shows its lock.
5. The chair or an administrator can unlock it before the report is submitted; unlocking returns it to Draft and keeps the history (who approved, who unlocked, when).
6. Approving and unlocking are recorded in the history; approval never changes an answer.

### Acknowledgment and submit

7. The last section, "Agreement and submit", shows the template's acknowledgment text (the information is accurate and complete; the 45-day event submission requirement with its link to the event submission form).
8. The authorized representative's name, role, and date are filled in from the signed-in chair (name from their record, role from their position, today's date in Utah) and cannot be typed over (decision 3).
9. Submit is enabled only when every other section is approved and locked. The page lists any section not yet approved.
10. Submitting asks once more ("Submit the 2026 annual report for [AO]? It cannot be changed after this unless a CASWJ administrator reopens it."), then locks the whole report, records who and when, and shows the thank-you close with "Submitted by [name], [role], on [date]".
11. Deadline (Dillon 2026-11-10): submit is possible only between Opens and the Deadline (Task 4.2 decision 1). At the Deadline the report closes: no additions or changes, submitted or not. A report not submitted by then shows "Not submitted by the deadline". The cover shows the template's note that a late report may reduce awarded funds (decision 6).
12. An administrator can reopen a submitted report, or one AO's closed report after the deadline (decision 5), with a reason; reopened sections keep their approvals until unlocked; the history keeps every submit and reopen.

### Checks

13. Isolation and permissions in the database: only the AO's chair and administrators approve, unlock, and submit; everyone else is refused, including by direct calls; ended, suspended, or revoked access stops on the next request.
14. Checked at desktop and 375 px, keyboard only (approve, the lock message, unlock, submit), and with a failing network.
15. Automated tests: approve allowed and refused per role; approve refused with required answers missing; locked sections refuse answer changes for everyone; unlock by chair and administrator only; submit refused until every section is approved; submit locks everything; the report closing at the Deadline in Utah time (no answers, approvals, or submit after it); reopen with a reason. Existing tests pass.
16. Docs current.

## Out of scope

Staff review comments (4.4), board review and scoring (4.5), the PDF (4.6), email notifications.

## Open decisions (proposed answer for each)

1. Who is the AO's chair. Proposed: the person holding the Chair position in that AO (Phase 1 positions); if the AO has no current Chair, its Vice Chair; administrators can always act. Other AO leaders write but do not approve or submit. Changed by Dillon 2026-11-10: the Chair or the Vice Chair (either one, at any time); administrators can always act.
2. Unlocking after approval. Proposed: the chair or an administrator, until the report is submitted (Dillon 2026-11-10 for the lock rule). Answered by Dillon 2026-11-10: as proposed.
3. Acknowledgment details. Proposed: filled from the signed-in chair's record and position; no typed name. Answered by Dillon 2026-11-10: as proposed.
4. Submit requires every section approved. Proposed: yes. Answered by Dillon 2026-11-10: as proposed.
5. Late submission. Proposed: allowed, marked "Submitted late". Changed by Dillon 2026-11-10: no late submission. At the Deadline the report closes and nothing can be added or changed; a report not submitted by then shows "Not submitted by the deadline". An administrator can reopen one AO's report after the deadline, with a reason, as the only exception (Dillon 2026-11-10: yes).
6. Funds note. Proposed: show the template's own sentence ("Failure to submit the Annual Report by this deadline may result in a reduction of awarded funds.") on the cover; the portal does not change any funding. Answered by Dillon 2026-11-10: yes, as in the template.
7. After submit. Proposed: the chair cannot unlock a submitted report; only an administrator reopens it, with a reason. Answered by Dillon 2026-11-10: as proposed.
8. Migration. Proposed: part of the 4.2 migration: section approvals with history, the acknowledgment and submission records, and the approve, unlock, submit, and reopen functions.

## Results (2026-11-10, built with Tasks 4.1 and 4.2; not pushed yet)

- Part of migration 20261110000002 (approvals, acknowledgment, submit, reopen after the deadline). Database tests cover who may approve and submit (Chair or Vice Chair who can see the AO's reports, and administrators), required answers, locks, the deadline closing in Utah time, and reopening.
- Browser check as administrator on dev: approved the WJS "Initial data tracking" section (lock message shown first, then "Approved and locked by ..."), unlocked it (both steps in the history). Submit was not tried in the browser (it needs every section approved); covered by database tests.
