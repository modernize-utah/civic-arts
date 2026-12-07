# Retention rules

Status: Approved by Dillon 2026-11-10: "Retention rules are 7 years. Follow industry best practice." The standard period is 7 years; shorter periods stay only where a record is a duplicate or a working copy (decisions 6 and 9), which is the usual practice of not keeping extra copies of personal details. This replaces the planned adviser review (decision 11). The agent has not checked any law, grant term, or insurance requirement; Dillon may still share this with CASWJ's accountant or attorney at any time. Drafted by the agent at Dillon's request (production setup, decision 5).

## What "retention" covers

For each kind of record the portal keeps: how long it is kept, what happens after that, and who may see or remove older records. Three outcomes are used:

- Keep: kept as is.
- Remove personal details: the record stays (so totals and history still add up), but names, emails, phone numbers, and other personal details are replaced with "Removed [date]".
- Delete: the record is gone. Used only where nothing else depends on it.

## Principles

1. Keep numbers, not people. Counts, totals, budgets, and goals are what reporting needs year over year; they hold no personal details and are kept.
2. Keep personal details only as long as they are needed, then remove them on a schedule, not by hand when someone remembers.
3. No youth personal details are ever stored (CLAUDE.md), so there is nothing about youth to remove.
4. Nobody deletes records from a screen. Removal follows these rules, run by an administrator once a year in August (decision 7), and the run itself is recorded in the change history.
5. A person can ask to have their details removed sooner; an administrator handles it the same way (decision 8).
6. Backups and exports follow the same rules: an old export holding removed details is itself removed on schedule (decision 9).

## Rules by kind of record

| Record | Holds personal details? | Rule | Notes |
| --- | --- | --- | --- |
| Reported numbers, events and rehearsals counts, enrollment counts, goals, and their history | No | Keep | None |
| Budgets, actuals from AO sheets, and their history (Task 2.6) | No (organization figures) | Keep (at least 7 years, the standard period) | QuickBooks remains the official record |
| Metric catalog, reporting periods, venues, positions, onboarding items, releases | No | Keep | None |
| People (portal accounts): name, email, phone | Yes | While active, keep. After all memberships end: keep the name (so history still says who did what) and remove email and phone 7 years after the last membership ends (decision 2) | None |
| Registered emails (sign-in list) | Yes | Removed when the person's access ends for good | None |
| Memberships, positions, and their dates | Linked to a person | Keep (they show who could do what, when) | None |
| Onboarding checklists and completions (conflict of interest, code of conduct, background check consent) | Linked to a person | Keep 7 years after the person's last term ends, then delete the completions (decision 3) | None |
| Contacts (adults) | Yes | Remove personal details 7 years after the last activity (no import, no change), or sooner when the person asks (decision 4) | None |
| Volunteer entries (Task 2.7): adult name and email per entry | Yes | Keep hours and counts; remove adult names and emails 7 calendar years after the year of service (decision 5) | None |
| Import attempts and row results (contacts, budgets, volunteer files) | Row results can hold names and emails | Keep the attempt (who, when, file name, fingerprint, counts); delete row details 1 year after the import finishes (decision 6) | None |
| File fingerprints | No | Keep (they block the same file twice) | None |
| Uploaded files | Not kept by the portal | Nothing to remove; files stay on the administrator's own device or Drive | None |
| Change history (audit) | Yes, can include names and old values | Keep; when a person's details are removed elsewhere, the same details in history are removed too | Decision 2 |
| Reminder email log (email reminders, approved 2026-11-15) | Yes (name and the address used) | Delete log lines 1 year after they are written, with their change-history copies. Removed in the August run with the other rules | Decision 7 of the email reminders criteria |
| Personal reminders (email reminders Part 2, approved 2026-11-16) | Yes (the person, and their own note) | Delete a removed or finished (Sent, Done or Missed) reminder 1 year after it ends, with its change-history copies. Log lines follow the reminder email log rule. Removed in the August run with the other rules | Decision 21 of the email reminders criteria |
| Feedback and page comments, and replies | Yes (who wrote it) | Delete 7 years after closing (decision 10) | None |
| Sign-in records kept by Supabase | Yes (email, time) | Whatever Supabase keeps on the plan in use; nothing extra kept by the portal | Check the plan's current terms |
| Photos uploaded with monthly check-ins and annual reports (Phase 4) | Can show people; names never in captions | Keep permanently, ideally in the organization's Google Drive folder for that year (Dillon 2026-11-10) | None |
| Monthly database exports (production setup, decision 2) | Yes | Keep the last 12 monthly exports, delete older ones, restricted access on the CASWJ Admin shared drive (decision 9) | None |

## Who may see older records

Proposed: the same people who see them today (permissions matrix). Records past their period are not hidden, just reduced as above. Board reviewers see nothing extra.

## Open decisions (proposed answer for each)

1. Approve the principles above. Proposed: yes. Answered by Dillon 2026-11-06: yes.
2. People who leave. Proposed: keep the name; remove email and phone 3 years after the person's last membership ends. Answered by Dillon 2026-11-06: 7 years, not 3.
3. Onboarding and compliance records. Proposed: keep 7 years after the person's last term ends, then delete the completions. Check with advisers. Answered by Dillon 2026-11-06: 7 years, checked with advisers.
4. Contacts. Proposed: remove personal details after 3 years with no activity (no import, no change). Answered by Dillon 2026-11-06: keep contacts, removed only when the person asks. Changed by Dillon 2026-11-10 (7-year standard): remove personal details 7 years after the last activity, or sooner on request.
5. Volunteer names and emails. Proposed: keep 3 calendar years after the year of service, then remove names and emails and keep the hours. Answered by Dillon 2026-11-06: 7 years, not 3.
6. Import row details. Proposed: delete row details 1 year after the import finishes; keep the attempt summary and fingerprint. Answered by Dillon 2026-11-06: as proposed.
7. When removal runs. Proposed: once a year in January, by an administrator, from a checklist; automated later if wanted. Answered by Dillon 2026-11-06: not January or February (annual report season); August.
8. Requests to remove sooner. Proposed: any person may ask; an administrator removes their personal details within 30 days, except records CASWJ must keep. Answered by Dillon 2026-11-06: as proposed.
9. Exports. Proposed: last 12 monthly exports kept. Answered by Dillon 2026-11-06: as proposed.
10. Feedback and comments. Proposed: delete 2 years after closing. Answered by Dillon 2026-11-06: as proposed. Changed by Dillon 2026-11-10 (7-year standard): delete 7 years after closing.
11. Advisers. Proposed: Dillon shares this draft with CASWJ's accountant or attorney before approving the financial and compliance periods. Answered by Dillon 2026-11-06: as proposed. Changed by Dillon 2026-11-10: approved without the adviser review; the agent has checked no law or contract.

Kept shorter than 7 years on purpose: import row details (1 year; they are working copies of records kept elsewhere) and database exports (the last 12 months; an older export would hold details already removed from the portal).
