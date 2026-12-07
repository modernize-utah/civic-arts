# Task 3.2: Event workspace

Status: Criteria approved by Dillon 2026-11-10 (Checkpoint 1). Phase 3 (docs/phases/phase-3-plan.md, approved 2026-11-10, built after Phase 4). No code yet. A migration is expected (decision 7).

Each event (from Task 2.4) gets an operations page: who owns it, where it stands, its contacts, its documents, and notes. Later Phase 3 tasks add milestones (3.3), checklists (3.4), and closeout (3.6) to the same page.

## Who

| Action | Administrator | AO leader (own AO) | Contributor (own AO) | CASWJ staff | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See an event's workspace | Y | Y | Y | Y (every organization) | N |
| Change owners and status | Y | Y | N | CASWJ events only | N |
| Change contacts, documents, notes | Y | Y | Y (Dillon 2026-11-10) | CASWJ events only | N |

## Acceptance criteria

1. Each event's page gains an "Operations" section with: owners (one or more co-owners from the AO's members, Dillon 2026-11-10), status, contacts, document links, and notes. When events share a production (Task 2.4), the production has one Operations section for all its dates (Dillon 2026-11-10, Task 3.3 decision 2).
2. Status: Planned, Confirmed (marked by a person, decision 4), Ended, Closeout in progress, Closeout complete (handoff §9). Ended is set automatically the day after the event's last date (Dillon 2026-11-10); closeout statuses are set by Task 3.6. A cancelled event (Task 2.4) shows Cancelled and leaves this list.
3. Contacts: venue contact, vendors, partners, and others, chosen from or added to the Contacts list (Task 2.2), each with a role on the event (decision 2). Adults only; no youth.
4. Documents: links to files (for example a Google Drive contract or stage plot), each with a name; the portal stores the link, not the file, and a link does not grant access to the file (handoff §15).
5. Notes autosave as in Task 2.3, with history.
6. Every change keeps who and when.
7. An events list per AO shows owners and status, with filters for status and owner, so unowned or unconfirmed events stand out.
8. Permissions and isolation in the database.
9. Checked at desktop and 375 px, keyboard only, failing network.
10. Automated tests: who can change what; automatic Ended; cancelled events; isolation. Existing tests pass.

## Open decisions (proposed answer for each)

1. Contributors. Answered by Dillon 2026-11-10: contributors can edit contacts, documents, and notes, but not owner or status.
2. Contacts. Answered by Dillon 2026-11-10: event contacts also go in the Contacts list for reuse. Proposed details: picking an existing contact or adding a new one (checked for duplicates by email as in Task 2.2); the event keeps only the link and the role; contacts follow the Contacts list rules (who can see them, kept until removed).
3. Owner. Proposed: one owner per event, chosen from the AO's members; others help through checklists (3.4). Answered by Dillon 2026-11-10: several equal co-owners per event; AO leaders (own AO), CASWJ staff, and administrators add or remove owners; contributors cannot.
4. Confirmed. Proposed: an AO leader marks an event Confirmed when the venue and date are secured; no automatic rule. Answered by Dillon 2026-11-10: as proposed (AO leaders, CASWJ staff for CASWJ events, and administrators).
5. Rehearsals. Proposed: rehearsals do not get a workspace; only events. Answered by Dillon 2026-11-10: as proposed.
6. CASWJ events. Proposed: CASWJ's own events (for example festivals) use the same workspace, managed by CASWJ staff and administrators. Answered by Dillon 2026-11-10: as proposed.
7. Migration. Proposed: owner, status with history, contacts, document links, and notes on events; access rules.
