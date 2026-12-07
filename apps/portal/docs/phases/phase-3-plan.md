# Phase 3 plan: Event operations

Approved by Dillon 2026-11-10, after Phase 4 in priority. Answered: decisions 2, 3, 4, 5, 9, and 11; the rest are as proposed until each task's criteria. Each task still gets its own criteria and the three checkpoints (CLAUDE.md). Where each task stands: [docs/progress.md](../progress.md).

Scope (handoff §16): standard operating procedures (SOPs), milestones, permits and purchases, responsibilities, week scheduling, notifications, closeout and post-mortems (handoff §7 to §9).

Milestone (handoff §16): a pilot event completes its operational and reporting cycle.

Builds on Phase 2: events and rehearsals (2.4), venues, reporting periods (2.1), volunteer hours (2.7), budgets (2.6), and the draft annual summary (2.8). The internship prototype's data model for events, milestone templates, venues, and a one-way Google Calendar mirror can be reused; its permissions cannot (Task 2.0 volunteer hours note).

Not in Phase 3: the guided board review, certification, and PDF (Phase 4); storage, rentals, and CASWJ Corner building bookings (Phase 5); festival booths, entertainment, sponsors, multiple Google Calendars, Mailchimp and HubSpot (Phase 6); ticketing and payments (Phase 7); any QuickBooks connection.

## Tasks

| # | Task | Acceptance criteria (summary) | Needs from Dillon |
| --- | --- | --- | --- |
| 3.0 | Inputs and inspection (documents only) | Existing SOPs, the CASWJ EVENTS sheet, the Event Submission Google Form, the marketing timeline prototype, and the internship code mapped to portal records, with a reuse note. Event types, roles, and standard milestones per type listed; unclear items Open | Current SOP documents (any form); access to the marketing timeline prototype |
| 3.1 | Week scheduling | Every event stores its dates with calendar week and week-year (Sunday to Saturday). Next year's equivalent week and weekday suggested for review, never applied silently. Holidays and week 53 flagged | The week-1 rule (decision 4); the holiday list (decision 5) |
| 3.2 | Event workspace | Each event (from 2.4) gains an operations view: owner, status (planned, confirmed, ended, closeout in progress, closeout complete), contacts (venue, vendors, partners), document links, and notes. Permissions in the database; cross-AO isolation | Event statuses confirmed |
| 3.3 | Procedure templates and milestones | Administrators keep versioned SOP templates by event type, with milestones set relative to the event's start or end. A new event copies the template version in use; a template update never rewrites an active event. Changing event dates moves milestones that are not done and flags any that were set by hand. The 45-day marketing materials milestone counts toward the annual report item | Starting templates per event type (from 3.0) |
| 3.4 | Permits, purchases, and responsibilities | Per-event checklists with owner, due date, status, approval where needed, and a link to supporting documents. Purchases are tracked as requests and receipts links only: no payments, no QuickBooks | Who approves permits and purchases (decision 2) |
| 3.5 | Reminders | A "My tasks" list on the home page with due and overdue items for each person. Email reminders only after production and email sending are approved (decision 3) | Decision 3 |
| 3.6 | Closeout and post-mortem | When an event ends, role-based closeout checks appear (attendance entered, volunteer hours verified, marketing outcomes, financial documents, lessons learned, media submitted). Closeout complete only when every required check is done; an administrator can reopen with a reason. Results feed the draft annual summary | Required checks by event type (decision 9) |
| 3.7 | Calendar view | A read-only calendar of events and milestones by week, per organization and combined for CASWJ. No Google Calendar sync in Phase 3 (decision 10) | None |
| 3.8 | Pilot event and review release | One WJS or WJYT event goes from planning to closeout; review package like Task 2.9 | Which pilot event (decision 1) |

## Later ideas (Dillon 2026-11-10)

- Procedure library: a searchable catalog of how-to procedures in the portal (for example tech processes such as updating screen graphics or turning on the lights at a venue), written so anyone can do the task with minimal training. Not scheduled yet; separate from the event SOP templates in Task 3.3.
- Template creator modeled on the Cue Command project/production builder, with an import from it (Task 3.3).
- Portal event submission replacing the Google Form when the portal launches, after the annual reports launch (Task 3.3 decision 4).

## Open decisions (proposed answer for each)

1. Pilot event and data. Proposed: if production is live by then (retention rules approved, production setup done), run one real WJS or WJYT event there; otherwise a sample event on dev, as in Phase 2.
2. Who does what. Proposed: AO leaders and contributors manage their own AO's events, milestones, and checklists; CASWJ staff see every organization and can manage CASWJ events; administrators approve permits and purchases and edit master templates. Open: whether the AO's treasurer must approve purchases first. Answered by Dillon 2026-11-07: CASWJ administrators approve permits and purchases.
3. Reminders. Proposed: in-portal only ("My tasks" on the home page) during Phase 3. Email reminders become their own approved step after production, since CLAUDE.md requires approval for notifications and Gmail has daily sending limits. Answered by Dillon 2026-11-07: in the portal first, as proposed.
4. Week numbering. Proposed: weeks run Sunday to Saturday; week 1 is the week that contains January 1; a week that crosses into the next year belongs to the year it starts in. Open: Dillon confirms, or names the rule CASWJ uses today. Answered by Dillon 2026-11-07: the week containing January 1 is week 1, as proposed.
5. Holidays. Open: which holidays to flag (for example US federal and Utah state holidays, school breaks for WJYT). Proposed: US federal and Utah state holidays, kept as a list administrators can edit. Answered by Dillon 2026-11-10: US federal holidays, Utah state holidays, school breaks (Jordan School District), and religious holidays that affect attendance; the exact religious holidays and school calendar are kept on a list administrators edit.
6. Templates. Proposed: versioned like the metric catalog; an event keeps the version it was created from.
7. Reuse of the internship prototype. Proposed: reuse its table design for milestone templates and the calendar mirror idea; rewrite every access rule.
8. Purchases. Proposed: request, approval, and a receipt link only. No amounts are paid or reconciled in the portal; QuickBooks stays the record.
9. Closeout checks. Proposed: the handoff's list (attendance, rehearsal or participant information where relevant, volunteer hours verified, marketing outcomes, sponsor benefits delivered, financial documents, lessons learned, media submitted), with an administrator choosing which apply to each event type. Open: who triggers closeout (proposed: automatic the day after the event ends). Answered by Dillon 2026-11-10: closeout starts automatically the day after the event ends.
10. Google Calendar. Proposed: later (Phase 6, multiple calendars); Phase 3 has its own read-only calendar view.
11. Event Submission Google Form. Proposed: keep the form during Phase 3; the portal counts which events met the 45-day rule from the milestone. Replacing the form is a later task. Answered by Dillon 2026-11-10: keep the form for now.
