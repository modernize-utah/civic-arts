# Task 3.7: Calendar view

Status: Criteria approved by Dillon 2026-11-10 (Checkpoint 1). Phase 3 (docs/phases/phase-3-plan.md, approved 2026-11-10, built after Phase 4). No code yet. No migration expected.

A read-only calendar of events and milestones, per organization and combined for CASWJ. No Google Calendar sync in Phase 3 (plan decision 10; multiple Google Calendars are Phase 6).

## Acceptance criteria

1. A Calendar page with Month and Week views; weeks run Sunday to Saturday and show the week number (Task 3.1).
2. Shows events (with status from Task 3.2), milestones and checklist due dates (Tasks 3.3 and 3.4, decision 2), and holidays and school breaks (Task 3.1).
3. Filters: organization (one, several, or all that the person can see), event type, venue, and "only mine".
4. Colors by organization, with a text label on every item so color is never the only signal (4.5:1 contrast, docs/brand.md).
5. Selecting an item opens its event workspace. The calendar never changes anything itself (read-only).
6. On phones (375 px) the calendar shows as a list by day.
7. People see only organizations they belong to; CASWJ staff and administrators see all (decision 1). Enforced by the same database rules as the events.
8. Checked at desktop and 375 px, keyboard only (arrow keys move between days), failing network.
9. Automated tests: weeks start on Sunday, week numbers match Task 3.1, filters, isolation. Existing tests pass.

## Open decisions (proposed answer for each)

1. Board reviewers. Proposed: no calendar in Phase 3 (they see only the combined annual views). Answered by Dillon 2026-11-10: as proposed.
2. Milestones on the calendar. Proposed: shown, but only for organizations the person belongs to, and hidden by default in the combined CASWJ view (events only) to keep it readable. Answered by Dillon 2026-11-10: as proposed.
3. Calendar feed. Proposed: no calendar file or link to subscribe from phones in Phase 3; that arrives with the Google Calendar work in Phase 6. Answered by Dillon 2026-11-10: as proposed.
