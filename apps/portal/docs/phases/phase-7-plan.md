# Phase 7 plan: Ticketing and payments

Draft, not approved (Dillon 2026-11-10: approve closer to the time, after the earlier phases are built). Each task then gets its own criteria and the three checkpoints (CLAUDE.md). This phase handles money and the public, so it needs the most outside review. Where each task stands: [docs/progress.md](../progress.md).

Scope (handoff §12, §16): assigned seating, checkout, discounts and complimentary tickets, Insider benefits, ticket delivery, check-in, refunds, and reconciliation.

Milestone (handoff §16): a controlled event pilot completes the ticketing lifecycle.

Ludus stays the ticketing system until a controlled pilot proves selection, payment, delivery, admission, and reconciliation (handoff §12). No payment is taken in the portal without Dillon's approval of the provider, the costs, and the refund rules. No QuickBooks connection is assumed; how ticket income reaches QuickBooks is decided with the Finance Manager, Executive Director, and Treasurer.

## Tasks

| # | Task | Acceptance criteria (summary) | Needs from Dillon |
| --- | --- | --- | --- |
| 7.0 | Inputs and inspection (documents only) | Ludus and BuyYourTix exports, the Zeffy payment export, current venues and seating charts, ticket types, discount and comp practice, and the Insiders program rules mapped; nothing invented | Sample exports with made-up buyers; seating charts |
| 7.1 | Venues and seating charts | Venue layouts with sections, rows, seat IDs, accessible and companion seats, blocked seats, and price tiers; editable per event | Each venue's layout |
| 7.2 | Ticket sales and checkout | Seat selection with temporary holds, no double sales, prices, discount codes, and checkout through the approved payment provider in test mode first | Payment provider (decision 1) |
| 7.3 | Insiders | Insider memberships with codes specific to each membership; a code lets the Insider choose their own seat at no charge within their allowance (CLAUDE.md); redemption history | Allowances, eligible events, expiry (decision 3) |
| 7.4 | Delivery and check-in | Tickets delivered by email, scanned or marked at the door; checked-in counts feed event attendance (2.4) | Delivery method; door devices |
| 7.5 | Refunds, cancellations, and reconciliation | Refunds and seat changes with reasons; daily totals matched with the provider's payouts; reports for the Finance Manager | Refund rules (decision 2) |
| 7.6 | Pilot event and review release | One controlled event sold in the portal alongside Ludus, then reconciled; review package like Task 2.9 | Which event |

## Open decisions (proposed answer for each)

1. Payment provider. Open: which provider (for example Stripe or Square), its fees, and settlement. Proposed: Dillon compares two with costs shown before any build; test mode only on dev.
2. Refunds and cancellations. Open: CASWJ's rules. Proposed: written and approved by Dillon (and the Finance Manager) before 7.5.
3. Insider rules. Open: allowances per membership, eligible events, expiry, and whether benefits can be shared.
4. Public buyers. Proposed: buyers check out without a portal account; only the email needed for delivery is kept, under the retention rules; no card numbers ever stored in the portal (the provider holds them).
5. Accessibility. Proposed: accessible and companion seats held per venue rules, and the checkout meets the same keyboard and contrast rules as the portal.
6. Ludus. Proposed: no migration of past Ludus sales; Ludus continues until the pilot passes and Dillon decides.
