# Task 3.6: Closeout and post-mortem

Status: Criteria approved by Dillon 2026-11-10 (Checkpoint 1). Phase 3 (docs/phases/phase-3-plan.md, approved 2026-11-10, built after Phase 4). No code yet. A migration is expected (decision 8).

Finishing a performance does not finish the work (handoff §9). After each event, people in set roles complete closeout checks, and the lessons feed the annual report and next year's planning. Closeout starts automatically the day after the event ends (Dillon 2026-11-10).

## Who

| Action | Administrator | AO leader (own AO) | Contributor (own AO) | CASWJ staff | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See closeout checks | Y | Y | Y | Y (every organization) | N |
| See lessons learned | Y | Y | Y | Y (every organization) | Y, read only (Dillon 2026-11-10) |
| Complete a check assigned to them | Y | Y | Y | CASWJ events only | N |
| Mark a check Not needed (with a reason) | Y | Y | N | CASWJ events only | N |
| Reopen a completed closeout (with a reason) | Y | N | N | N | N |
| Choose which checks apply to each event type | Y | N | N | N | N |

Enforced in the database.

## Acceptance criteria

1. The day after an event's last date (or a production's last performance), its status becomes Ended and then Closeout in progress, and its closeout checks appear (Task 3.2 statuses). Cancelled events get no closeout.
2. Checks (handoff §9), each with a responsible role and a due date (decision 3): attendance and counts entered (Task 2.4); rehearsal or participant information where relevant; volunteer hours verified (Task 2.7); marketing outcomes; sponsor benefits delivered; financial documents (links only); lessons learned; media submitted.
3. Administrators choose which checks apply to each activity type (decision 2); the event copies that list when closeout starts.
4. A check that the portal can confirm on its own shows it (for example "attendance entered" turns done when the event's attendance count is saved); the others are marked done by a person.
5. Lessons learned: three short answers (what went well, what to change, anything for next year), up to 3,000 characters each, autosaved with history as in Task 2.3.
6. Media submitted: a link to the event's photos (the photo uploads from Phase 4) or a Drive folder, with the photographer credited. No media review queue in Phase 3 (handoff §14 is still open).
7. Closeout complete only when every required check is done or marked Not needed with a reason. Autosave never completes it; a person presses Complete closeout (AO leader, or CASWJ staff for CASWJ events).
8. An administrator can reopen a completed closeout with a reason; the history keeps both.
9. Results feed the reports: the AO's draft annual summary (Task 2.8) and annual report (Phase 4) show each event's closeout status and its lessons learned. Next year's suggestion for the event (Task 3.1) shows last year's lessons.
10. Closeout checks appear in "My tasks" (Task 3.5).

### Checks

11. Permissions and cross-AO isolation in the database.
12. Checked at desktop and 375 px, keyboard only, failing network.
13. Automated tests: automatic start the day after; cancelled events skipped; required checks block completion; Not needed needs a reason; reopen with a reason; isolation. Existing tests pass.

## Open decisions (proposed answer for each)

1. When closeout starts. Answered by Dillon 2026-11-10: automatically, the day after the event ends.
2. Checks by type. Proposed (plan decision 9): the full list in criterion 2, with administrators choosing which apply to each activity type. Proposed defaults: performances and festival days get every check; classes and workshops get attendance, volunteer hours, lessons, and media. Answered by Dillon 2026-11-10: as proposed.
3. Who does each check. Proposed: attendance, participant information, and lessons: the event's co-owners; volunteer hours: the AO leader; financial documents: the AO's Treasurer; marketing outcomes and media: the AO's marketing contact, or the co-owners if there is none; sponsor benefits: the AO leader (Phase 6 adds sponsor records). Answered by Dillon 2026-11-10: as proposed.
4. Due date. Proposed: every check is due 30 days after the event ends; an administrator can change the number of days per type. Answered by Dillon 2026-11-10: as proposed.
5. Lessons learned visibility. Proposed: everyone who can see the event's workspace, CASWJ staff, and administrators; Board reviewers see them only inside the annual report. Answered by Dillon 2026-11-10: lessons learned are also available to board members (Board reviewers read them, read only).
6. Sponsor benefits before Phase 6. Proposed: a simple done or not needed with a note, since sponsor records arrive in Phase 6. Approved with the criteria 2026-11-10, as proposed.
7. Marketing outcomes. Proposed: a note and links for now (for example ticket and social numbers); typed marketing figures arrive in Phase 6. Approved with the criteria 2026-11-10, as proposed.
8. Migration. Proposed: closeout checks per event with history, check lists per activity type, lessons learned with history, reopen records; access rules.
