# Task 3.4: Permits, purchases, and responsibilities

Status: Criteria approved by Dillon 2026-11-10 (Checkpoint 1). Phase 3 (docs/phases/phase-3-plan.md, approved 2026-11-10, built after Phase 4). No code yet. A migration is expected (decision 7).

Each event's workspace (Task 3.2) gets a checklist of permits to get, purchases to request, and jobs people have agreed to do. CASWJ administrators approve permits and purchases (Dillon 2026-11-07). The portal tracks requests and receipt links only: no payments and no QuickBooks connection (plan decision 8).

## Who

| Action | Administrator | AO leader (own AO) | Contributor (own AO) | CASWJ staff | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See an event's checklist | Y | Y | Y | Y (every organization) | N |
| Add or change checklist items, attach links, mark done | Y | Y | Y | CASWJ events only | N |
| Send a permit or purchase for approval | Y | Y | Y | CASWJ events only | N |
| Approve or decline a permit or purchase | Y | N (decision 2) | N | N | N |

Enforced in the database.

## Acceptance criteria

1. Each event (or production, Task 3.3 decision 2) has a checklist with three kinds of item: Permit, Purchase, and Responsibility.
2. Every item has: name, owners (people with portal accounts, decision 4), due date, status, document links (for example a permit PDF or a quote in Google Drive; the portal stores links, not files), and notes. Every change keeps who and when.
3. Statuses: Responsibility: Not started, In progress, Done, Not needed. Permit and Purchase add: Waiting for approval, Approved, Declined.
4. Permits: type (for example city special event, fire, park), the issuing office, the date applied, and the date granted, plus approval by an administrator before it is applied for.
5. Purchases: what, vendor, why, and the estimated amount (decision 3); approval by an administrator; after buying, a receipt link and the date. No payment, card, or bank details are ever stored. QuickBooks stays the financial record.
6. Approve or decline: an administrator approves or declines with a note; declining needs a reason. A declined item can be changed and sent again. The approval keeps who, when, and the version approved; changing an approved item after approval sends it back for approval (decision 5).
7. Templates (Task 3.3) can include standard checklist items, copied onto new events the same way as milestones.
8. The workspace shows counts: items open, waiting for approval, overdue. Administrators see one list of everything waiting for their approval across all organizations.

### Checks

9. Permissions and cross-AO isolation in the database; only administrators can approve.
10. Checked at desktop and 375 px, keyboard only, failing network.
11. Automated tests: statuses, approval and decline, re-approval after a change, only administrators approve, no payment fields, isolation. Existing tests pass.

## Open decisions (proposed answer for each)

1. Who approves. Answered by Dillon 2026-11-07: CASWJ administrators approve permits and purchases.
2. AO treasurer first. Open (plan decision 2). Proposed: no separate AO treasurer step; the AO decides internally before sending, and the administrator approves. Answered by Dillon 2026-11-10: no treasurer step.
3. Amounts on purchase requests. Proposed: an estimated amount is shown on the request so the administrator can decide, and the actual amount can be typed after buying; nothing is paid or reconciled in the portal. Answered by Dillon 2026-11-10: as proposed.
4. Who can own a responsibility. Proposed: only people with portal accounts (AO members and CASWJ staff); anyone else (for example an outside vendor or a parent volunteer) is named in the notes. No youth. Answered by Dillon 2026-11-10: as proposed.
5. Changes after approval. Proposed: changing the what, vendor, or amount of an approved purchase, or the type or dates of an approved permit, sends it back for approval; notes and links do not. Answered by Dillon 2026-11-10: as proposed.
6. Purchase limit. Open: is there an amount under which an AO does not need administrator approval? Proposed: no limit; every purchase request is approved, until CASWJ sets a policy. Answered by Dillon 2026-11-10: as proposed.
7. Migration. Proposed: checklist items with kinds, statuses, approvals with history, and links; access rules.
