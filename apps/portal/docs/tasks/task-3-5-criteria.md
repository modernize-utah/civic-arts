# Task 3.5: Reminders ("My tasks")

Status: Criteria approved by Dillon 2026-11-10 (Checkpoint 1). Phase 3 (docs/phases/phase-3-plan.md, approved 2026-11-10, built after Phase 4). No code yet. A migration may not be needed (decision 6).

Reminders stay in the portal during Phase 3 (Dillon 2026-11-07). Email reminders are a separate step that needs production and email sending approved first (CLAUDE.md). This task adds one "My tasks" list on the home page, next to the monthly check-in reminders from Task 4.1.

## Acceptance criteria

1. The home page shows "My tasks" for the signed-in person: their milestones (Task 3.3), checklist items (Task 3.4), and closeout checks (Task 3.6) that are overdue or due within the next 7 days (decision 1), grouped as Overdue, This week, and Next week, with the event, AO, and due date.
2. Items with no owner appear for the event's co-owners (decision 2).
3. Administrators also see "Waiting for my approval": permits and purchases from every organization (Task 3.4).
4. AO leaders also see "My AO": every overdue item in their AO, whoever owns it (decision 3). CASWJ staff see the same for CASWJ events.
5. Each item opens its event's workspace at that item. Simple items (milestones, responsibilities) can be marked done from the list; approvals and closeout checks open the item.
6. The list works out due and overdue from today's date in Mountain Time; it never sends email, text, or push messages.
7. A count on the sidebar's Home link shows how many items are overdue.

### Checks

8. People see only items from organizations they belong to; isolation in the database.
9. Checked at desktop and 375 px, keyboard only, failing network; loading and empty states follow docs/loading-feedback.md.
10. Automated tests: due and overdue windows, unowned items, approvals list for administrators only, AO leader view, isolation. Existing tests pass.

## Open decisions (proposed answer for each)

1. Window. Proposed: overdue plus the next 7 days, matching the check-in reminders in Task 4.1, with a "Show all upcoming" link. Answered by Dillon 2026-11-10: as proposed.
2. Unowned items. Proposed: they show for the event's co-owners until someone takes them. Answered by Dillon 2026-11-10: as proposed.
3. Escalation. Proposed: no automatic escalation; AO leaders simply see every overdue item in their AO (criterion 4). Answered by Dillon 2026-11-10: as proposed.
4. Email reminders. Answered by Dillon 2026-11-07: in the portal first. Email becomes its own approved task after production.
5. Sidebar count. Proposed: overdue only (not items due soon), so the number means "needs action now". Answered by Dillon 2026-11-10: as proposed.
6. Migration. Proposed: none beyond read views over Tasks 3.3, 3.4, and 3.6, unless testing shows a view is needed for speed.
