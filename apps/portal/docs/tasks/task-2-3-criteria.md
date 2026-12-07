# Task 2.3: Data entry with autosave

Status: Approved 2026-11-06 by Dillon, with the eight decisions as proposed. Phase 2 (docs/phases/phase-2-plan.md). A migration is expected.

This task builds the entry screen that later tasks reuse: one organization, one reporting period, the metrics it reports, typed in and saved as you go, then submitted. It applies first to the per-period metrics that people type in directly (decision 1). Per-event and per-rehearsal numbers come with 2.4, budgets with 2.6, and volunteer hours with 2.7, all on this same screen.

## Who

| Action | Administrator | AO leader (own AO) | Contributor (own AO) | CASWJ staff (every organization) | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See an organization's numbers | Y | Y | Y | Y | N |
| Enter and change numbers (while not submitted) | Y | Y | Y | Y | N |
| Submit | Y | Y | N | N | N |
| Reopen a submitted report | Y, with a reason | N | N | N | N |

Phase 2 decision 2: new permission keys reports.enter and reports.submit. AO leader gets both; Contributor gets reports.enter; CASWJ staff gets reports.enter, counting in every organization only through a CASWJ membership (as in Task 9). Enforced in the database.

## Acceptance criteria

1. A new Reporting page (in the menu for anyone who can see numbers) lets a person choose an organization they may see and a reporting period, then shows that organization's entered per-period metrics for the period, with each metric's name, unit, definition (from the version in effect), and status (Open metrics are marked "definition not confirmed").
2. Autosave: a value saves on its own a moment after the person stops typing, and when they leave the field. Each field and the page show Saving, Saved (with the time), or Not saved, with a Retry button. A failed save keeps what was typed. There is no separate Save button.
3. Interruptions: typed values not yet confirmed by the server are kept in the browser on that device. On return, they are restored and saved, with a notice ("Restored changes you had not saved"). Leaving the page with an unsaved change asks first. Signing out clears them.
4. No silent overwrite: every save says which version of the value it changes. If someone else saved first, the save is refused and the field shows both: "Changed by [name] at [time] to [value]. Keep theirs / Use mine." Nothing is merged automatically.
5. Missing is not zero: an empty field means not entered and is stored as no number; 0 is a real zero. The screen shows "Not entered" for missing values.
6. Values follow their unit, enforced in the database: counts are whole numbers 0 or more; dollars 0 or more with at most 2 decimals; calculated metrics and Open metrics with no formula cannot be typed. A metric reported by "CASWJ only" can be entered only for CASWJ; "each AO" metrics only for AOs.
7. Each value can carry an "Estimate" mark and a short note (up to 500 characters), because the annual report allows good-faith estimates.
8. Every save keeps who and when, and the value's history (each earlier value, who, when) is visible from the field.
9. Saving never submits. Submit is a separate button for submitters, with a confirmation and its own states (submitting, submitted, failed with the input kept); it cannot be pressed twice. After submit, the numbers for that organization and period are read-only for everyone, shown as "Submitted by [name] on [date]". An administrator can reopen with a reason; reopening and the reason are in the history.
10. Each number is tied to the metric version in effect for the period (decision 5), so a later change of meaning does not change what an existing number meant.
11. Isolation, in the database: nobody sees or changes another organization's numbers unless the table above allows it (CASWJ staff see and enter everywhere; board reviewers see nothing). Ended, suspended, or revoked access stops on the next request.
12. WJYT: numbers are counts and totals for the organization and period only; nothing names or describes an individual.
13. Checked at desktop and 375 px, keyboard only, with a slow and a failing network (browser tools), and with two browser sessions editing the same value.
14. Automated tests: each role in the table (allowed and refused), cross-organization refusal, conflict refusal, missing versus zero, unit rules, reported-by rule, lock after submit, reopen by administrators only with a reason, version in effect, history. Existing tests still pass.
15. Docs current (data dictionary, permissions matrix, decision log, Phase 2 plan, handoff). Version 0.7.0, release row in dev after the push. Numbers typed during browser checks are made-up sample values.

## Out of scope

Events, rehearsals, and anything per event (2.4); goals, comparisons, and calculated values (2.5); budgets (2.6); volunteer hours (2.7); the draft annual summary (2.8); certification, board review, narratives, and PDF (Phase 4); reminders and email.

## Open decisions (proposed answer for each)

1. Which metrics are on the screen in 2.3. Proposed: the five entered per-period metrics that no later task imports: Participants who live in West Jordan; Participants from other communities; CASWJ funding request; Website site visits; Website unique visitors (the last two for CASWJ only).
2. Monthly metrics (website figures). Proposed: one value per month inside the calendar-year period, shown as twelve fields.
3. Submit and lock. Proposed: submitting locks the organization's numbers for that period; only administrators reopen, with a reason. Certification and board review come in Phase 4.
4. Who sees numbers. Proposed: as in the table (AO leaders and contributors of that AO, CASWJ staff, administrators); board reviewers see nothing until board review is built.
5. Version in effect for a period. Proposed: the newest version whose start date is on or before the period's start date (version 1 applies from the start).
6. Conflicts. Proposed: as in criterion 4, the person chooses; no automatic merge.
7. Browser storage for unsaved typing. Proposed: kept on that device only until the server confirms the save, then removed; cleared on sign-out. On shared computers people should sign out; a session ends after 14 days at most in any case.
8. Estimate mark and note. Proposed: yes, optional on every value.

## Results (2026-11-06)

- Dry run showed only 20261106000001_report_values.sql (no seed, no roles); applied. Read-only check: 2 new keys; grants AO leader (enter, submit), Contributor (enter), CASWJ staff (enter); 5 functions; row-level security on all 4 tables; 0 numbers before the check.
- Tests: 153 database (15 new in tests/db/report-values.test.mjs) and 46 app (6 new in tests/app/reporting.test.ts); typecheck and build pass.
- Browser, as administrator, with made-up values on WJS 2026 and FY 2026-2027 and CASWJ 2026:
  - Autosave: Saving, then Saved with the time; browser copy removed once confirmed.
  - Two tabs on the same value: the stale tab was refused and showed "Changed by Dillon Workman at ... to 50" with Keep theirs and Use mine; Use mine saved.
  - Failing network (requests made to fail): "Not saved" with Retry; typing kept in the browser; after a reload it was restored with the notice and saved.
  - Slow network (4 second delay): Saving shown, the leave warning on, Submit held until saved.
  - Keyboard only: value, Tab, Estimate and note opened with Enter, Estimate ticked with Space, note typed; all saved, history shows each step.
  - Dollars: three decimals refused on screen; two saved.
  - 375 px: CASWJ 2026 shows twelve months for each website figure; no sideways scroll.
  - Submit: confirmation, then read-only values and "Submitted by Dillon Workman on Nov 6, 2026"; reopen with a reason unlocked it and both steps are listed.
- Dev now holds sample numbers for WJS 2026 and FY 2026-2027 (made-up). The WJS 2026 report is reopened (not locked).
- Not checked in the browser: non-administrator views (covered by database tests for each role).
