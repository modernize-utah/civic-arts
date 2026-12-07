# Phase 2 review: Pilot reporting

Task 2.9 (docs/tasks/task-2-9-criteria.md). Prepared 2026-11-06 for Dillon, the only reviewer. Everything here is on the dev preview with sample data. Nothing was sent, no one was invited, and production was not touched.

## 1. Preview link

- https://caswj-portal.vercel.app, behind Vercel Authentication and the portal's own email-code sign-in.
- Release: version 0.11.0, commit 21ee434 on GitHub main. The footer on the deployed preview reads "Version 0.11.0 (21ee434, dev)" (checked 2026-11-06). Release row 0.11.0 is on the Releases page.

## 2. What Phase 2 delivered

| Task | What it does | Version and commit |
| --- | --- | --- |
| 2.0 Inputs | Mapped the annual report template and Dillon's Drive files to sources, owners, and periods; no real values copied | e668a39 to 1406843 |
| 2.1 Reporting periods | Calendar years, fiscal years (July to June), seasons, grant and custom periods; no overlaps | 0.5.0, 402e20a |
| 2.2 Metric catalog | Each reported number with its definition, unit, source, and numbered versions | 0.6.0, bad7300 |
| 2.3 Data entry | Typing numbers with autosave (Saving, Saved, Not saved), no silent overwrite, history, Submit separate, missing kept apart from zero | 0.7.0, 9992d7e |
| 2.4 Events and rehearsals | Dated events and rehearsals with attendance and ticket counts kept separate; venues | 0.8.0, f6fb45d |
| 2.4b Enrollment counts | Counts from the enrollment form export, counted on the administrator's device; no person stored | 0.9.0, 3c79537 and a5f516f |
| 2.5 Goals and comparisons | Totals per period, goals, comparisons with the same kind of earlier period, charts | 0.10.0, 173b02c and e84fc2d |
| 2.6 Budgets | AO budget files (General Operating only) with preview, the same file refused, row problems listed; Board approval and amendments with history; actuals "from AO sheet"; variance against Projected; in-kind apart | 0.11.0, 13544b6 and d9f2e47 |
| 2.7 Volunteer hours | Volunteer Log or Clockify files; youth kept only as "Youth 1", "Youth 2"; totals by month, task, and project; names only for administrators, CASWJ staff, and AO leaders | 0.11.0, same commits |
| 2.8 Draft annual summary | One organization and calendar year, with a "What is missing" list; a combined CASWJ view for administrators, staff, and the Board; marked "Draft, not certified" | 0.11.0, same commits |
| Privacy and Terms | The approved text on both pages | 0.11.0, d9f2e47 |

## 3. Milestone walkthrough (about 15 minutes)

Sign in on the preview as an administrator. All data shown is made up.

1. Reporting: choose West Jordan Symphony and 2026. Type a number and watch Saving, then Saved. Leave one empty: it stays "Not entered", not 0.
2. Further down: the sample event and rehearsal, enrollment counts, then "Totals, goals, and comparisons" with last year (2025) beside each number and the goal meters.
3. Budgets: choose West Jordan Symphony and FY 2026-2027. The sample budget shows Proposed, Approved, Projected, Actual (from AO sheet), and the variance in words. In-kind is its own section. Open History to see the import and the Board approval.
4. Volunteer hours: choose West Jordan Youth Theatre and 2026. 11 hours, 3 different volunteers. Open Entries: two youth volunteers appear only as Youth 1 and Youth 2.
5. Annual summary: choose West Jordan Symphony and 2026. Read "What is missing" first, then each section. Then choose "All organizations": counts and hours are added, participants are not, and each gap names its organization.
6. Reporting again, WJS and FY 2026-2027: the six finance totals with "Actual from AO sheet" and the budget beside them.
7. Sign out, then open Privacy and Terms from the footer.

## 4. Verification results

| Check | Result |
| --- | --- |
| Automated tests on the release commit | Passed: 214 database tests, 81 app tests; typecheck and production build pass |
| Migrations | 22 of 22 match between the repository and caswj-portal-dev |
| Row-level security | 0 tables without it on dev |
| Signed-out visitor on the deployed preview | Passed: Budgets, Volunteer hours, Annual summary, and Reporting all send to sign-in; Privacy and Terms open |
| Sample data only on dev | Passed: 14 people; the only addresses that are not example.com are Dillon's own record and his three test inboxes (marked sample); 0 contacts and 0 volunteer emails outside example.com; 0 youth entries with a name or email; 1 sample budget import, 1 sample volunteer import |
| Secrets | Passed: no key, token, or password in the repository or its history (only Postgres role names such as service_role appear); the tracked .env.example has empty values |
| Isolation and revoked access | Database tests pass for every role: a WJS person cannot see WJYT reports, budgets, volunteer names, or summaries, and the reverse; contributors see no finance (unless a current Treasurer of that AO) and no volunteer names; board reviewers see only the combined view; ended, suspended, or revoked access is refused. Also checked on the deployed preview 2026-11-07, with Dillon signing in (section 7): passed for a contributor, a contributor in another AO, and CASWJ staff |
| Pages at desktop and 375 px | Budgets and Annual summary checked at 375 px: no sideways scroll, every control at least 44 px; earlier Phase 2 pages checked in their own tasks |
| Keyboard and reduced motion | Checked for 2.3 to 2.5 in their tasks; not repeated for the 0.11.0 pages (limitation) |

## 5. Limitations

- Real pilot use needs the production setup task and the retention rules, which wait for the accountant or attorney review.
- Not decided yet: grant budget categories (#18); the dollar value of volunteer time; how in-kind relates to volunteer hours; Contributed and Self-generated revenue formulas; Uses of each named venue; rehearsal rate and capacity use over a period.
- Not built yet: leadership compliance status (the summary lists it as missing); combining a summary with a fiscal year when none ends in that year on Reporting periods.
- Not checked in a browser for 0.11.0: non-administrator views, an amendment, the fiscal-year lock, a Volunteer Log file, printing, keyboard only, reduced motion, slow and failing networks. Database and app tests cover the rules behind them.
- Styles: approved by Dillon 2026-11-07 (draft label, print layout, policy pages).
- Still from Dillon: key rotation in the Drive "API Info" doc (#16), font licenses, venue addresses and capacities, Open metrics (#2).
- Dev has no fiscal year ending in 2026, so the summary's finance section reads "no fiscal year" until FY 2025-2026 is added on Reporting periods.

## 6. Rollback plan

- App: Vercel instant rollback to the 0.10.0 deployment (commit bf1f9f4) from the Vercel dashboard.
- Database: the Phase 2 migrations only add tables, functions, and permission keys, and 20261106000007 replaces two functions with equivalent ones (item_totals keeps its check; my_access adds two fields). Leaving them in place is safe after an app rollback: the 0.10.0 app does not use the new tables. To undo the new access, remove finance.read, volunteers.names, and summary.combined from the roles on the Roles page.

| Migration | Adds | Safe to leave after rollback |
| --- | --- | --- |
| 20261105000006 reporting periods | Periods table and rules | Yes |
| 20261105000007 metric catalog | Metrics and versions | Yes |
| 20261106000001 report values | Entered numbers, submit and reopen | Yes |
| 20261106000002 events and rehearsals | Items, counts, venues | Yes |
| 20261106000003 enrollment counts | Counts and imports | Yes |
| 20261106000004 goals and comparisons | Goals, totals function, entry setting | Yes |
| 20261106000005 budgets | Budget tables, finance.read | Yes |
| 20261106000006 volunteer hours | Volunteer tables, volunteers.names | Yes |
| 20261106000007 annual summary | Combined view, summary.combined, two replaced functions | Yes |

## 7. Still to do for this review

1. Done 2026-11-07 (section 8).
2. Styles approved 2026-11-07. Walkthrough reviewed by Dillon 2026-11-10: good, with three changes (menu in view while scrolling, a way back from Privacy and Terms, budget columns Proposed and Projected only), built in 0.11.1.

## 8. Sample sign-in checks on the deployed preview (2026-11-07)

Dillon signed in himself; no codes were entered by the agent. All three passed.

| Account | Role on dev | What was confirmed |
| --- | --- | --- |
| Sample Test Chair | Contributor in WJS (Chair position) | No Budgets in the menu, and /budgets says no access to finance figures; WJS volunteer hours as totals only (2 hours, no Entries list); summary without a budget section or the combined view; only WJS in the lists |
| Sample Test WJYT Volunteer | Contributor in WJYT | Only WJYT in the lists; WJYT volunteer hours as totals only (11 hours, 3 volunteers, 3 entries by youth, no names); a direct WJS link did not show WJS figures; no Budgets, no combined view |
| Dillon Workman (test) | CASWJ staff, and contributor in WJS | Budgets shown for WJS FY 2026-2027 (Approved by the Board on Jun 15, 2026) with no import, approval, or amendment forms; WJYT entries with the adult name and email and youth only as Youth 1 and Youth 2, no import panel; the combined CASWJ view; every organization in the lists |

Not checked with a sign-in: a board reviewer's view (no test account holds that role on dev; covered by database tests) and a current Treasurer who is a contributor (covered by database tests).
