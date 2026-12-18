# CASWJ Portal progress

Progress: live 0.37.1 (2026-11-18). Shipped last: Step 18, the annual report run-through (Phase 4.7 review release): all 17 stages passed on dev; fixes to the Approve label, keyboard focus on confirm steps, out-of-date report screens and a double period on Board results (docs/phase-4-review.md). Step 19 (before AO leaders start, ops) done 2026-11-20: current AO leaders loaded on production. Next: Step 20, never lose typing (#52): criteria approved at Checkpoint 1 on 2026-11-20 (docs/tasks/task-52-never-lose-typing-criteria.md); the build session. Earlier releases: Releases below. Keep this line to these three parts; older Progress lines go under Releases, "Earlier Progress lines".

Updated 2026-11-18 (Step 18 Done, live 0.37.1; page version 54). Docs 2026-11-20 (no app change, small-change lane): CLAUDE.md small-change lane approved, docs/now.md trimmed; Progress line shortened the same day and the Progress page republished (version 55). Also 2026-11-20: CLAUDE.md retention line matches the 2026-11-10 approval; sibling-sessions table now shows Phases 3, 5.2 to 5.6 and 6 as parked; graphify-out/ in .gitignore (graphify installed by the environment setup script; graph rebuilt only on request). Progress page republished 2026-11-20 before the Step 20 criteria draft (version 57). Page: CASWJ Portal Progress, https://claude.ai/artifact/1SHWUmZARJKgRz29Ar2KxL (private).

Rule (CLAUDE.md, Session habits): this is the only status file. Update it and republish the CASWJ Portal Progress page from it at every Checkpoint 3 and before each new criteria draft. Phase plans hold scope and decisions and link here.

How to read it. Each item has one status, with its evidence (file, migration, version, or issue). Statuses:

| Status | Meaning |
| --- | --- |
| Done | Shipped to main and live, with the version, and its After shipping list ticked |
| Shipped, checks open | Live, but its After shipping list (release row, Help guides, Progress page) is not all ticked; what is open is named |
| Built, not shipped | Code on a branch; waits for a check or Checkpoint 3 |
| Approved, not built | Criteria approved (Checkpoint 1); no code yet |
| Drafted | Criteria written; waiting for Dillon's approval |
| Logged | A backlog issue exists; not approved |
| Not started | In an approved phase, but no criteria yet |
| Not approved | Phase 7 (ticketing and payments) |
| Unclear | The records do not settle it; the reason is given |

Nothing here is a new decision. Where the records disagree, it is listed under "Drift and gaps".

## Counts by phase

| Phase | Done | Shipped, checks open | Built, not shipped | Approved, not built | Drafted | Logged | Not started | Not approved | Unclear |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1. Live foundation (11 tasks + 5c) | 11 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| 2. Pilot reporting (11 tasks) | 11 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 3. Event operations (9 tasks) | 0 | 0 | 0 | 8 | 0 | 0 | 0 | 0 | 1 |
| 4. Annual review and monthly (9 tasks) | 9 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 5. Operational expansion (8 tasks) | 0 | 0 | 0 | 1 | 2 | 0 | 5 | 0 | 0 |
| 6. Connected marketing and festivals (10 tasks) | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 0 | 0 |
| 7. Ticketing and payments (7 tasks) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 7 | 0 |
| Cross-phase tasks (25) | 15 | 3 | 0 | 6 | 0 | 0 | 0 | 0 | 1 |

Phase 0 (inspect and define) has no task list; its products exist (docs/portal-handoff.md, docs/data-dictionary.md, docs/permissions-matrix.md, docs/phase-2-inputs.md), but issue #2 still lists inputs from Dillon.

## Phase tasks

### Phase 1: Live foundation (docs/phases/phase-1-plan.md)

| Task | Status | Evidence |
| --- | --- | --- |
| 1 App shell | Done, 0.2.0 | commit 5ee5628 onward |
| 2 Dev deployment | Done | Vercel CASWJ Dev, caswj-portal-dev |
| 3 Schema and row-level security | Done | migrations 20261104000001, 000002 |
| 4 Email code sign-in | Done | migrations 20261104000003 to 000005; docs/tasks/task-4-criteria.md |
| 5 People, roles, memberships | Done | migrations 20261104000006 to 000008 |
| 5b Onboarding checklists | Done | migration 20261105000001 |
| 5c Onboarding by private link | Logged #8 | deferred to the email phase (docs/tasks/task-5c-criteria.md) |
| 6 Sample contact import | Done | migration 20261105000004 |
| 7 Feedback, releases, page comments | Done | migrations 20261105000002, 000003 |
| 8 Review release | Done, 0.2.0 | docs/phase-1-review.md |
| 9 CASWJ staff read-only | Done, 0.3.0 | migration 20261105000005 |
| 10 Official logo files | Done, 0.4.0 | docs/tasks/task-10-criteria.md |

### Phase 2: Pilot reporting (docs/phases/phase-2-plan.md)

| Task | Status | Evidence |
| --- | --- | --- |
| 2.0 Inputs and inspection | Done | docs/phase-2-inputs.md |
| 2.1 Reporting periods | Done, 0.5.0 | migration 20261105000006 |
| 2.2 Metric catalog | Done, 0.6.0 | migration 20261105000007 (8 metrics still Open, issue #2) |
| 2.3 Data entry with autosave | Done, 0.7.0 | migration 20261106000001 |
| 2.4 Events and rehearsals | Done, 0.8.0 | migration 20261106000002 |
| 2.4b Enrollment counts | Done, 0.9.0 | migration 20261106000003 |
| 2.4c Venue setups | Done, 0.19.0 | migration 20261112000006 |
| 2.5 Goals and comparisons | Done, 0.10.0 | migration 20261106000004 |
| 2.6 Financial spreadsheet inputs | Done, 0.11.0 | migration 20261106000005; sheet links 20261112000003 (0.17.0) |
| 2.7 Volunteer hours (Clockify) | Done, 0.11.0 | migration 20261106000006 |
| 2.8 Draft annual summary | Done, 0.11.0 | migration 20261106000007 |
| 2.9 Pilot review release | Done | docs/phase-2-review.md; Dillon's walkthrough 2026-11-10 (0.11.1) |

### Phase 3: Event operations (docs/phases/phase-3-plan.md; approved, built after Phase 4)

| Task | Status | Evidence |
| --- | --- | --- |
| 3.0 Inputs and inspection | Unclear | No 3.0 document. Only docs/inputs/cue-command-planner.md exists; criteria for 3.1 to 3.8 were approved without it. SOP documents and the marketing timeline prototype were never supplied (issue #2) |
| 3.1 Week scheduling | Approved, not built | docs/tasks/task-3-1-criteria.md |
| 3.2 Event workspace | Approved, not built | docs/tasks/task-3-2-criteria.md |
| 3.3 Procedure templates and milestones | Approved, not built | docs/tasks/task-3-3-criteria.md (Dillon builds templates later) |
| 3.4 Permits, purchases, responsibilities | Approved, not built | docs/tasks/task-3-4-criteria.md |
| 3.5 My tasks | Approved, not built | docs/tasks/task-3-5-criteria.md |
| 3.6 Closeout and post-mortem | Approved, not built | docs/tasks/task-3-6-criteria.md |
| 3.7 Calendar view | Approved, not built | docs/tasks/task-3-7-criteria.md |
| 3.8 Pilot event and review | Approved, not built | docs/tasks/task-3-8-criteria.md (event chosen later) |

### Phase 4: Annual review and monthly check-in (docs/phases/phase-4-plan.md)

| Task | Status | Evidence |
| --- | --- | --- |
| 4.0 Template inputs | Done | read 2026-11-10; mapped in docs/tasks/task-4-2-criteria.md and 4-5 |
| 4.0b Design | Done | docs/annual-report-design-proposal.html, revision 7 approved |
| 4.1 Monthly check-in | Done, 0.12.0 | migration 20261110000001 |
| 4.2 Annual report questions | Done, 0.12.0 | migration 20261110000002 |
| 4.3 Section approval and submit | Done, 0.12.0 | migration 20261110000002 |
| 4.4 Staff review | Done, 0.13.0 | migration 20261111000001 |
| 4.5 Board review and scoring | Done, 0.13.0 | migration 20261111000001 |
| 4.6 Finalize and PDF | Done, 0.13.0 (PDF fixes 0.14.1) | migration 20261111000001 |
| 4.7 Review release | Done, 0.37.1 | Step 18: docs/phase-4-review.md; run-through A1 to A17 passed on dev; fixes 0.37.1 (4a8f820, 489fa39); issues #57, #58; Dillon's look passed 2026-11-18; shipped 2026-11-18 (main 9c83a62); release row on dev; Help guides not needed; Progress page |

### Phase 5: Operational expansion (docs/phases/phase-5-plan.md; approved, after Phase 3)

| Task | Status | Evidence |
| --- | --- | --- |
| 5.0 Inputs and inspection | Drafted | docs/tasks/task-5-0-criteria.md on branch claude/draft-phase-5-0 (8 open decisions) |
| 5.1 Board meetings and agendas | Shipped, checks open, 0.24.0 | docs/tasks/task-5-1-criteria.md; migrations 20261115000001 to 000003 on dev and production; old agenda tables locked (issue #25 closed); Help guides not updated; old agendas import is issue #42 |
| 5.2 Agreements and signatures | Drafted | docs/tasks/task-5-2-criteria.md on branch claude/draft-phase-5-2 (10 open decisions) |
| 5.3 Software access | Not started | |
| 5.4 Leadership directory and org chart | Not started | Profiles (0.16.0) cover part of the directory |
| 5.5 Storage | Not started | |
| 5.6 Marketing material rental | Not started | AOs only at first (decision 6) |
| 5.7 Review release | Not started | |

### Phase 6: Connected marketing and festivals (docs/phases/phase-6-plan.md; approved, after Phase 5)

| Task | Status | Evidence |
| --- | --- | --- |
| 6.0 Inputs and inspection | Not started | marketing timeline prototype access still needed (issue #2) |
| 6.1 Marketing timeline | Not started | |
| 6.2 Weekly marketing metrics | Not started | |
| 6.3 Social account register | Not started | |
| 6.4 Mailchimp connection | Not started | needs key rotation first (#16); related #13 |
| 6.5 HubSpot and sponsors | Not started | |
| 6.6 Calendars | Not started | |
| 6.7 Festival tools | Not started | |
| 6.8 Media library | Not started | builds on Phase 4 photos |
| 6.9 Review release | Not started | |

### Phase 7: Ticketing and payments (docs/phases/phase-7-plan.md)

7.0 to 7.6: Not approved. Dillon approves the phase closer to the time (2026-11-10).

### Cross-phase tasks

| Task | Status | Evidence |
| --- | --- | --- |
| Production setup | Done, 0.15.0 (2026-11-11) | docs/tasks/task-prod-setup-criteria.md, docs/production-setup-guide.md; steps 16 and 17 still open |
| Help guides | Done, 0.15.0 | docs/tasks/task-help-criteria.md, docs/guide/ |
| View as | Done, 0.14.0 | migration 20261111000002; issue #22 still open |
| Leaders: contact details and profiles (Parts A, D) | Done, 0.16.0 | migrations 20261112000001, 000002 |
| Leaders import (Part B) and welcome email (Part C) | Unclear | approved 2026-11-11; no record of the dry run or the email draft in the handoff |
| Design review fixes | Done, 0.17.0 | docs/design-review-2026-11.md |
| Administrator report dates | Done, 0.17.0 | migration 20261112000004 |
| Feedback handoff (7b) | Done, 0.18.0 | migration 20261112000005 |
| Design fixes 1 | Done, 0.19.1 | docs/tasks/task-design-fixes-1-criteria.md |
| Design fixes 2, Parts A to C | Done, 0.20.0 | docs/tasks/task-design-fixes-2-criteria.md |
| Design fixes 2, Part D (style guide audit) | Done (document on this branch, not a release) | docs/style-guide-audit.md: 108 IDs, 75 in code, 9 partly, 24 not |
| Style guide batch 1 | Shipped, checks open, 0.23.0 | docs/tasks/task-style-batch-1-criteria.md; Style Guide page edits done; Help guides not updated (getting-started.md: icons) |
| Style guide batch 2 (tables and lists: BTN-10, TBL-06, CRD-09, CRD-03, LDG-04) | Shipped, checks open, 0.25.0 | docs/tasks/task-style-batch-2-criteria.md; Style Guide page edit done (version 25); issue #1 F1 ticked; Help guides not updated (administrators.md: edit button); Meetings edit button backlogged as #44 |
| Style guide batch 3 (brand chart palette and two-series rule: CHT-01 to CHT-04, CHT-07) | Done, 0.28.0 (Step 7) | docs/tasks/task-style-batch-3-criteria.md; issue #40; Style Guide page version 26; Dillon's check on the dev site 2026-11-16 (follow-up #47) |
| Style guide batch 4 (fields: FLD-13 dropdown list, FLD-14 code boxes, BTN-11 filter chips) | Done (0.30.0) | docs/tasks/task-style-batch-4-criteria.md; issue #38 closed; release row on dev; Style Guide page version 30; Help guides updated; FLD-15 split out as #50 |
| FLD-15 rich text answer (Step 12) | Done (0.31.0 to 0.31.2, 2026-11-17; hand check passed). Hand check failed on list keys; fixes shipped as 0.31.1 and 0.31.2 (2026-11-17; migrations 20261117000001 and 000002 on dev and production; release rows on dev). Hand check of 0.31.2 passed | docs/tasks/task-fld-15-rich-text-criteria.md; issue #50; migrations 20261116000007, 20261117000001, 20261117000002; Tiptap 3.32.2; branches claude/step-12-fld-15-build-2ed729, claude/step-12-hand-check-fixes-c1e14c |
| Style guide batch 5 (dark theme THM-01; P-02 focus ring, O-1 radius, O-3 breakpoints) | Done, 0.32.0 (2026-11-17; migration 20261117000003 on dev and production; #39 closed; release row on dev; Getting started 1.4; Style Guide page version 32; Dillon's look passed 2026-11-17) | docs/tasks/task-style-batch-5-criteria.md; issue #39; 2px ring token, radius rename, two breakpoints (767, 560), saved choice in a new person_preferences table, own profile plus My profile link, admin's own theme in View as; one migration (Checkpoint 2) |
| Step 13 Annual reports ready: Organization profile (mission, channels, privacy, AI use, documents), Organization report section, finance Google Forms, empty-answer placeholder | Done (0.33.0, 2026-11-17; Dillon's hand check passed and the five finance form links added on production 2026-11-18) | docs/tasks/task-13-annual-reports-criteria.md; migrations 20261117000004 to 000006; issues #51, #55 closed |
| Step 14 2027 season calendar: Calendar page (List, CAL-01 month grid, Google embed tab), import from the YoY sheet, AO leaders propose and administrators confirm, one-way push to the venue Google calendars and CASWJ Events, marketing planner link | Done (0.34.0, 2026-11-17; Google sending On 2026-11-18): migration 20261117000007 on dev and production; 43 rows imported on dev and production, matched to the sheet; release row, Help guides, data dictionary and permissions matrix, Progress page, CAL-01 approved and Privacy wording done; Google keys in Vercel on both projects, production calendars shared with the service account, 61 copies sent with no problems; 15 hand-made duplicates kept for now (Dillon) | docs/tasks/task-14-calendar-criteria.md; branch claude/step-14-calendar-build-fdae01; database change (Checkpoint 2); Google Calendar API (free); overlaps 3.7 and 6.6 |
| Step 15 Finance in the sidebar: folding Finance group (NAV-08), Finance forms page for every AO member and CASWJ staff with icon chips, forms out of the annual report, admin list moved | Done (0.35.0, 2026-11-18) | docs/tasks/task-15-finance-sidebar-criteria.md; migration 20261118000001 (dev and production); main 220224c; release row on dev; Style Guide page version 43 (NAV-08 option C and BTN-11 with icon option 2, approved by Dillon Nov 18); docs/design-system.md, data-dictionary.md, permissions-matrix.md |
| Step 16 Days left to the annual report deadline: "12 days left" on the report cover after the Deadline date, Utah calendar days, only while open and not submitted, gold in the last 7 days | Done (0.36.0, 2026-11-18; After shipping ticked) | docs/tasks/task-16-days-left-criteria.md; main 2e46264; lib/annual/review.ts daysLeft, app/(portal)/annual/(report)/page.tsx, app/globals.css; no database change; version 0.36.0 |
| Step 17 Space between stacked sections (#54): approved spacing tokens in the code; SPC-01 (Proposed) puts 24px between any two stacked cards, sections, notices or messages on every page (the annual report and Board review screen touch today) | Done (0.37.0, 2026-11-18) | docs/tasks/task-17-section-spacing-criteria.md; main 73bd729; #54 closed; release row on dev; Style Guide page version 45; Help guides not needed (Dillon); tests/app/spacing.test.ts; no database change; version 0.37.0 |
| Unresolved feedback count | Shipped, checks open, 0.23.0 | docs/tasks/task-feedback-count-criteria.md; Help guides not updated (administrators.md) |
| Launch checklist | Shipped, checks open, 0.23.0 | migration 20261112000007 on dev and production; docs/tasks/task-launch-checklist-criteria.md; Help guides not updated (administrators.md) |
| Fishbone tool (public board) | Done, 0.21.0 to 0.22.2 | docs/fishbone-tool-handoff.md; migrations 20261113000001, 000002, 20261114000001 |
| Email reminders, Part 1 (check-ins, administrator sends, weekly summary, settings, role ticks, log) | Shipped, checks open, 0.26.0 | docs/tasks/task-email-reminders-criteria.md; migrations 20261116000001 to 000004 on dev and production; Help guide updated; open: production switch-on (Checkpoint 4), launch checklist step on the page |
| Email reminders, Part 2 (personal reminders) | Shipped, checks open, 0.27.0 | same criteria doc, criteria 26 to 45; migrations 20261116000005 and 000006 (code review fixes) on dev and production; Help guide updated; open: production switch-on (Checkpoint 4); small review items in issue #46 |
| Email reminders for Board action items | Logged | issue #45 |
| Larger chart points on phones (Step 8: CHT-01, CHT-07) | Done, 0.28.1 | issue #47 (closed); Style Guide page version 27; Dillon's look on his phone 2026-11-16; docs/tasks/task-chart-points-criteria.md, approved at Checkpoint 1 2026-11-16: about 10px on phones (767px and below), CSS only, desktop and CHT-04 key unchanged |
| Busy spinner after clicks and skeletons on reload (Step 9: LDG-01, LDG-04) | Done, 0.29.0 | issue #48 (closed); release row on dev; Style Guide page version 28; Dillon's Slow 4G look on dev 2026-11-16; docs/tasks/task-loading-feedback-criteria.md (Checkpoint 1 2026-11-16); branch claude/step-9-loading-feedback-build-797be6: LDG-01 on 20 Open, Show, Filter and Search buttons and Save and exit (next/form); LDG-04 own shapes on 15 main pages, the general skeleton on every other signed-in page (each page its own loading.tsx, Dillon 2026-11-16); Reporting zones each with their own skeleton |

## Requirements in the brief (docs/portal-handoff.md)

### §3 Existing systems and sources

| Requirement | Status | Evidence |
| --- | --- | --- |
| Individual accounts replace the shared administrator password | Done, 0.2.0 | Task 4 |
| VolunTime separate now, a module later | Logged #20 | hours come from Clockify (2.7); VolunTime not finished |
| Board agenda builder | Done #25 (0.24.0) | Replaced by Board meetings; old tables read-only; import is #42; five other old tables read-only too, #43 closed (0.27.1) |
| Marketing timeline prototype | Not started | Phase 6.1; access not given (#2) |
| Ludus for assigned seating | Not approved | Phase 7 |
| QuickBooks authoritative; access limited | Done (rule kept; no connection) | CLAUDE.md data rules; #19 logged |
| Google Forms for financial documentation | Unclear | no task links them; Phase 3.4 keeps receipt links only |
| AO budgets and actuals from Google Sheets | Done, 0.11.0 and 0.17.0 | CSV import and sheet links |
| Drive folders linked to records | Partly done | budget sheet and earlier-report links; a Drive connection is not approved |
| Several CASWJ Google Calendars | Done for season events | 0.34.0 one-way push of Confirmed events to the venue calendars and CASWJ Events, On since 2026-11-18; rest of 6.6 not started |
| HubSpot for sponsors | Not started | Phase 6.5 |
| Mailchimp figures | Not started | Phase 6.4; #13 |
| GitHub, Vercel, Supabase owned by admin@wjarts.org | Done | decision log 2026-11-04 |
| Vercel Hobby fits organizational use | Unclear | still unchecked in #2; production runs on Hobby |

### §4 Identity, onboarding, roles, access

| Requirement | Status | Evidence |
| --- | --- | --- |
| Emails registered before invitation; no self-registration | Done, 0.2.0 | Task 4 sign-in hook |
| Email code each sign-in | Done | Task 4 (6 digits, 10 minutes, 14-day session) |
| Several users per organization by role | Done | Task 5 |
| Administrators create and change roles | Done | Task 5 |
| Bulk assignment | Done | Task 5 bulk assign |
| Leadership software access tracked | Not started | Phase 5.3 |
| Agreement completion tracked | Partly done | onboarding checklists (5b) and report compliance (4.2); Phase 5.2 not started |
| Onboarding flow | Done (checklists); link Logged #8 | Task 5b, Task 5c |
| Invitations | Unclear | adding to the sign-in list is the invitation; welcome email is Dillon's (leaders import Part C); launch checklist records the date |

### §5 People, contacts, leadership, demographics

| Requirement | Status | Evidence |
| --- | --- | --- |
| Import contacts and spreadsheets | Done | Task 6; leaders list upload Logged #26 |
| Leadership register | Partly done | positions (5b), contact details and profiles (0.16.0); directory Phase 5.4 |
| City of residence | Partly done | enrollment residency and ZIP (0.9.0); not kept for leaders or volunteers (unclear if wanted) |
| Demographics for annual reporting | Done, 0.9.0 | enrollment counts |
| Organization chart | Not started | Phase 5.4 |
| Bulk categorization | Done | Task 5 |
| Youth: counts only, no names | Done (enforced) | 2.4, 2.4b, 2.7 ("Youth N"), tests |
| Duplicate detection and merge | Partly done | duplicate emails refused; no merge process (no issue) |
| Retention rules before real records | Done (approved 2026-11-10) | docs/retention-rules.md; scheduled clean-up not built (new issue) |

### §6 Periods and metrics

| Requirement | Status | Evidence |
| --- | --- | --- |
| Calendar, fiscal (July to June), season, custom periods | Done, 0.5.0 | 2.1 |
| Attendance and audience counts | Done, 0.8.0 | 2.4 |
| Demographics and city | Done for enrollment, 0.9.0 | 2.4b |
| Venue utilization rate | Partly done | metric in 20261105000007; shown in lib/reporting/items-format.ts |
| Weekly marketing and social metrics | Not started | Phase 6.2 |
| Sponsor numbers and amounts | Not started | Phase 6.5 |
| Volunteer hours | Done, 0.11.0 | 2.7; dollar value Logged #20 |
| Rehearsals and participant counts | Done, 0.8.0 | 2.4 |
| Budget and actuals | Done, 0.11.0 | 2.6 |
| Year-over-year comparisons and goals | Done, 0.10.0 | 2.5 |
| Metric catalog with versions | Done, 0.6.0 | 2.2 |
| Calculation rules (missing is not zero; "New" for zero baseline) | Done, 0.10.0 | 2.5 |

### §7 to §9 Scheduling, procedures, closeout

| Requirement | Status | Evidence |
| --- | --- | --- |
| Calendar week scheduling, Sunday to Saturday | Approved, not built | 3.1 |
| Marketing milestones relative to event dates | Approved, not built | 3.3 |
| SOP tool: contacts, milestones, permits, purchases, roles | Approved, not built | 3.2 to 3.4 |
| Festival booths, entertainment, sponsorship | Not started | Phase 6.7 |
| Template versions kept per event | Approved, not built | 3.3 |
| Closeout checks by role, notifications | Approved, not built (in portal) | 3.6, 3.5; email Drafted |
| Procedure library | Logged #21 | |

### §10 Annual reporting and board review

| Requirement | Status | Evidence |
| --- | --- | --- |
| Written questions and KPI verification | Done, 0.12.0 | 4.2 |
| Wellness and impact scoring by the Board | Done, 0.13.0 | 4.5 |
| Year-over-year, goals, percentage change | Done | 2.5, annual report |
| PDF of finalized reports | Done, 0.13.0 | 4.6 |
| Version history and who submitted | Done | 4.2, 4.3, 4.6 |
| Guided board review with Next and Save and exit | Done, 0.13.0 | 4.5 |
| Autosave throughout, every role | Done | 2.3, 4.1 to 4.5 |
| Annual report template supplied | Done (read 2026-11-10) | #2 still asks Dillon to confirm it is final |

### §11 Marketing and CRM

| Requirement | Status | Evidence |
| --- | --- | --- |
| Marketing timeline integrated | Not started | 6.1 |
| Weekly social metrics by group | Not started | 6.2 |
| Social account ownership register | Not started | 6.3 |
| Mailchimp, HubSpot, sponsors | Not started | 6.4, 6.5 |

### §12 Ticketing and Insiders

All Not approved (Phase 7). Venue setups (capacity per seating layout) were built early as 2.4c, 0.19.0; seat maps stay in 7.1.

### §13 to §14 Storage, rentals, media

| Requirement | Status | Evidence |
| --- | --- | --- |
| Physical storage | Not started | 5.5 |
| Marketing material rental | Not started | 5.6 |
| Photos from events with credit | Partly done, 0.12.0 | check-in and annual report photos (4.1, 4.2); media library 6.8 |

### §15 Imports, documents, governance, feedback

| Requirement | Status | Evidence |
| --- | --- | --- |
| Spreadsheet imports with preview and no duplicates | Done | Tasks 6, 2.6, 2.7 |
| E-sign for agendas, agreements, minutes | Not started | 5.1, 5.2 |
| Board agenda builder in the portal | Shipped 0.24.0 | 5.1 |
| Requests and feedback to administrators or the Board | Done | Task 7, 7b (0.18.0); count Built, not shipped |
| Version history on screen | Done | Releases page (Task 7) |
| Privacy and Terms links in the footer | Done, 0.11.0 | effective date and 1.0.0 still open (guide step 17) |

### §19 Design

| Requirement | Status | Evidence |
| --- | --- | --- |
| Brand colors, type, buttons, sidebar, logo | Done | docs/brand.md, app/globals.css, Task 10 |
| Collapsible sidebar with flame badge | Done, 0.12.0 | issue #6 still open |
| Favicon from the flame badge | Done, 0.4.0 | app/icon.png, app/apple-icon.png; issue #7 still open |
| Portal Style Guide (all IDs) | Approved; partly in code | docs/style-guide-audit.md |
| Dark theme, chart library, metric display picker | Approved, not built | decision log 2026-11-12 |
| Font licenses | Unclear | #2; free fallbacks in use |

## Sibling sessions in progress (2026-11-12)

| Area | Status | Branch |
| --- | --- | --- |
| Phase 3 event operations (3.0 to 3.7) | Parked (#36); 3.7 calendar view and the 3.1 week rule largely built by Step 14 | tag archive/phase-3-events |
| Phase 5.1 board meetings, agenda builder | Shipped 0.24.0, 2026-11-15 | main |
| Phase 5.2 to 5.6 | Parked (#41) | tag archive/phase-5-ops |
| Phase 6 (6.0 to 6.8) | Parked (#37) | tag archive/phase-6-marketing |

### Second round (started 2026-11-12, In progress (session))

| Work | Session | Branch |
| --- | --- | --- |
| Style guide batch 2 (tables and lists) criteria | session_016QCvJ8EnTNG98UgcPkiC93 | claude/draft-style-batch-2 |
| Style guide batch 3 (brand chart palette) criteria | session_016QCvJ9WhCYjruUPVt91ekA | claude/draft-style-batch-3 |
| Style guide batch 4 (fields) criteria | session_016QCvJ9kVv5NFhZaDpeSnT5 | claude/draft-style-batch-4 |
| Style guide batch 5 (dark theme, token decisions) criteria | session_016QCvJ9oH6Cm8WanYjF4vV4 | claude/draft-style-batch-5 |
| Rich text answers (FLD-15) criteria | session_016QCvJ7Px5UHKkvSn71bqmj | claude/draft-rich-text |
| Metric display picker (CHT-00) criteria | session_016QCvJ724i1SmavUqZ4Mb2t | claude/draft-metric-picker |
| Phase 4.7 review release criteria | session_016QCvJ8onKPnuBB6HdjaFG1 | claude/draft-phase-4-7 |
| Welcome email draft (leaders import Part C) | session_016QCvJArLfh7JSKMewZdSak | claude/draft-welcome-email |
| Database export steps (setup guide step 16) | session_016QCvJB9otpKbffT7DM5myW | claude/draft-db-export-steps |
| Permissions and isolation review (read-only; may open issues for confirmed High or Medium gaps) | session_016QCvJ8B3E2pot7TnRmqiUx | claude/review-permissions |
| Accessibility review (read-only) | session_016QCvJ7cdpsrdCypMbfksgA | claude/review-accessibility |
| Stale status lines in older docs (adds a current-status line; changes nothing else) | session_016QCvJ7uutvmmYP1HKGPrZ3 | claude/docs-status-cleanup |

The Phase 5.0 and 5.2 drafts listed above were written before these sessions started and overlap them; Dillon chooses which to keep.

## Releases

| Version | Date | What shipped |
| --- | --- | --- |
| 0.1.0 | 2026-11-05 | First dev release row: Phase 1 Tasks 1 to 7 |
| 0.2.0 / 0.2.1 | 2026-11-05 | Task 8 review release; a fix |
| 0.3.0 | 2026-11-05 | Task 9 CASWJ staff read-only |
| 0.4.0 | 2026-11-05 | Task 10 official logo files, favicon |
| 0.5.0 | 2026-11-05 | 2.1 reporting periods |
| 0.6.0 | 2026-11-05 | 2.2 metric catalog |
| 0.7.0 | 2026-11-06 | 2.3 data entry with autosave |
| 0.8.0 | 2026-11-06 | 2.4 events and rehearsals |
| 0.9.0 | 2026-11-06 | 2.4b enrollment counts |
| 0.10.0 | 2026-11-06 | 2.5 goals and comparisons |
| 0.11.0 | 2026-11-06 | 2.6 budgets, 2.7 volunteer hours, 2.8 annual summary, Privacy and Terms text |
| 0.11.1 | 2026-11-10 | walkthrough fixes: menu in view, Back to top, budget columns |
| 0.12.0 | 2026-11-10 | 4.1 monthly check-in, 4.2 annual report, 4.3 approval and submit; collapsible menu |
| 0.13.0 | 2026-11-10 | 4.4 staff review, 4.5 board review, 4.6 finalize and PDF |
| 0.14.0 / 0.14.1 | 2026-11-10 | View as; PDF fixes |
| 0.15.0 | 2026-11-10 to 11 | Help guides; first release on portal.wjarts.org (production) |
| 0.16.0 | 2026-11-11 | contact details and profiles |
| 0.17.0 / 0.17.1 | 2026-11-11 | design review fixes, frozen first column, phone cards, budget sheet links, administrator report dates; Help guide updates |
| 0.18.0 | 2026-11-11 | 7b feedback handoff to development |
| 0.19.0 | 2026-11-11 | 2.4c venue setups |
| 0.19.1 | 2026-11-12 | design fixes 1; optical icon centering |
| 0.20.0 | 2026-11-12 | design fixes 2 Parts A to C: narrow-window menu panel, busy spinner, drawn check |
| 0.21.0 / 0.22.0 | 2026-11-13 | fishbone tool: public live board, separate board links |
| 0.22.1 / 0.22.2 | 2026-11-14 | fishbone guide; new boards start with no bones |
| 0.23.0 | 2026-11-15 | launch checklist, unresolved feedback count, style batch 1 icons, Web Analytics; docs moved into docs/tasks and docs/phases |
| 0.24.0 | 2026-11-15 | 5.1 board meetings: Board meetings page (agendas, President's approval, minutes with roll-call vote, action items); President, Vice President, Board Member positions; old agenda builder tables read-only |
| 0.37.1 | 2026-11-18 | Step 18 annual report run-through fixes: Approve label after the last answer saves, keyboard focus on confirm steps, out-of-date report screens after two same actions in a row, double period on Board results |
| 0.37.0 | 2026-11-18 | Step 17 space between stacked sections: spacing tokens and SPC-01, 24px between stacked cards, sections, notices and messages (#54) |
| 0.36.0 | 2026-11-18 | Step 16 days left to the annual report deadline on the report cover (CRD-05) |
| 0.35.1 | 2026-11-18 | BTN-11 with icon spacing: a long finance form name wraps with room above and below, left-aligned (Dillon) |
| 0.35.0 | 2026-11-18 | Step 15 Finance in the sidebar: folding Finance group (NAV-08 option C), Finance forms page with icon chips (BTN-11 with icon), forms out of the annual report, administrators' list moved from Report years |
| 0.34.1 | 2026-11-17 | Budgets sidebar icon (ICN-01) is Lucide HandCoins instead of Wallet |
| 0.34.0 | 2026-11-17 | Step 14 2027 season calendar: Calendar page (List, CAL-01 month grid, Google calendars tab), event pages with history, AO leaders propose Tentative events, CSV import, one-way Google push (production Paused) |
| 0.33.0 | 2026-11-17 | Step 13 annual reports ready: Organization profile and report section, finance Google Forms, answer placeholder (#51, #55) |
| 0.32.0 | 2026-11-17 | Step 11 dark theme, one focus ring, breakpoints (#39) |
| 0.31.0 to 0.31.2 | 2026-11-17 | Step 12 FLD-15 formatted answers and list fixes (#50) |
| 0.30.0 | 2026-11-16 | Step 10 style batch 4: FLD-13 lists, FLD-14 code boxes, BTN-11 chips (#38) |
| 0.29.0 | 2026-11-16 | busy spinner and skeletons: LDG-01 spinner and busy label on the Open, Next, Show, Filter and Search buttons and Board review Save and exit; LDG-04 gray shapes on every signed-in page, own shapes on 15 main pages; Reporting zones each with their own skeleton (#48) |
| 0.28.1 | 2026-11-16 | larger chart points on phones: attendance chart dots and squares about 10px on screen at 767px and below, sized by the chart's width; desktop unchanged (#47) |
| 0.28.0 | 2026-11-16 | style batch 3: brand chart colors on the Reporting charts and annual summary bars; dashed second line with square points, matching legend key, no end label on one-line charts (#40) |
| 0.27.1 | 2026-11-16 | old tools tables events, event tasks, performances, settings, template tasks made read-only for the public key (supabase/production/old-tables-lock.sql); no screen changes |
| 0.27.0 | 2026-11-16 | email reminders Part 2: My reminders (personal once, daily or weekly reminders with a private note, up to 20), Personal reminders switch, personal lines in the Reminders log with retry; code review fixes. Production Paused until Checkpoint 4 |
| 0.26.0 | 2026-11-16 | email reminders Part 1: Reminder settings (Paused), role ticks, automatic check-in emails and weekly summary, Send a reminder, Reminders log with retry, test email. Production Paused until Checkpoint 4 |
| 0.25.0 | 2026-11-15 | style batch 2: pencil edit buttons (People, Metrics, Roles), shared row list (Profiles, Home), linked Help cards, loading skeletons (People, Person) |

### Earlier Progress lines

The Progress line as it stood on 2026-11-18, moved here word for word on 2026-11-20 (Dillon) so the top of this file stays short.

Progress: live 0.37.1 (2026-11-18): Step 18 shipped (Checkpoint 3, Dillon; main 9c83a62): the annual report run-through (Phase 4.7) passed all 17 stages on dev with a WJYT 2026 sample report and an October check-in; dev dates restored; production read only; 0.37.1 fixes the Approve label after the last answer saves, keyboard focus on confirm steps, out-of-date pages after two same actions in a row (report screens; the rest is #57), and a double period on Board results; #58 (Ready for board after reopen) backlogged; docs/phase-4-review.md; Dillon's look passed. Before that, live 0.37.0 (2026-11-18): Step 17, space between stacked sections (#54 closed): the eight approved spacing tokens in app/tokens.css and SPC-01 (Proposed, built in 0.37.0), 24px between any two stacked cards, sections, notices or messages on every page (also fixed 0px gaps on Finance forms, Board results, Report years and View as); card grids keep 16px. No database change; /code-review 4 found, 2 fixed, 2 kept. Done after shipping: release row on dev, Style Guide page version 45, Help guides not needed (Dillon), Progress page version 51. Step 17 is Done. Next: Step 18, the annual report run-through (Phase 4.7 review release), criteria approved at Checkpoint 1 on 2026-11-18 with the monthly check-in added (docs/tasks/task-18-report-run-through-criteria.md): Claude takes a new WJYT 2026 sample report and one WJYT monthly check-in through every stage on dev with View as (fill, photos, section approval, submit, staff review, board scores, finalize, PDF, amendment), moving dev's 2026 dates and putting them back; a read-only production check; small fixes as 0.37.1; docs/phase-4-review.md; Dillon's 15-minute look. Next: the build session. Before that, live 0.36.0 (2026-11-18): Step 16, days left to the annual report deadline: while a report is open and not submitted, its cover counts the Utah calendar days left after the Deadline date ("12 days left", "1 day left", "Due today"), in brand gold for the last 7 days (8.3:1 light, 9.2:1 dark on the navy cover). No database change; /code-review 5 found, all kept. Done after shipping: release row on dev, Help guides (AO members 1.9, AO Chairs 1.5), CRD-05 note in docs/design-system.md, Progress page. Step 16 is Done. Next: Step 17, space between stacked sections (#54), criteria approved at Checkpoint 1 on 2026-11-18 (docs/tasks/task-17-section-spacing-criteria.md): the eight approved spacing tokens in the code and one rule, SPC-01 (Proposed), giving 24px (space-24) between any two stacked cards, sections, notices or messages; built 2026-11-18 as 0.37.0 on branch claude/step-17-spacing-build-0888b0 (local commits), checks passed, /code-review 4 found, 2 fixed, 2 kept; next: Checkpoint 3. Before that, live 0.35.1 (2026-11-18): BTN-11 with icon spacing from Dillon's look (long finance form names wrap with room above and below, left-aligned; release row on dev). Before that, 0.35.0 (2026-11-18): Step 15, Finance in the sidebar: a folding Finance group in the menu (NAV-08 option C, Proposed) with Budgets and a new Finance forms page for administrators, CASWJ staff, every AO member and finance positions such as Treasurer (not board reviewers with no AO role); finance form chips with an icon in a teal circle (BTN-11 with icon, option 2, Proposed), icons picked by administrators from 8; the administrators' list moved from Report years to the new page; finance forms out of the annual report. Migration 20261118000001 on dev and production (the five production forms got their icons); /code-review 8 found, 4 fixed, 4 kept. Done after shipping: Help guides (AO members 1.8, AO Chairs 1.4, Administrators 1.8, Getting started 1.6), release row on dev, Style Guide page version 40 (options A, B, 1 and 3 removed), design-system rows, data dictionary and permissions matrix, Progress page. Step 15 is Done; NAV-08 and BTN-11 with icon approved by Dillon 2026-11-18 (Style Guide page version 43). Before that, live 0.34.0 (2026-11-17): Step 14, the 2027 season calendar: Calendar page (List, CAL-01 month grid Proposed, Google calendars tab), event pages with history, AO leaders propose Tentative events and administrators confirm, CSV import from the YoY sheet with preview and duplicate check, one-way copies of Confirmed events to the venue Google calendar and CASWJ Events (production Paused). Migration 20261117000007 on dev and production; /code-review 9 found, 4 fixed, 5 kept. Done after shipping: release row on dev, Help guides (Administrators 1.7, AO members 1.7, Getting started 1.5), data dictionary and permissions matrix, production import (43 events, identical to dev), Progress page, CAL-01 approved (Style Guide page version 37), Privacy page Google calendars sentence. Google sending On on production since 2026-11-18 (Dillon): 34 Confirmed 2027 events sent to CASWJ Events, 14 to the Corner Building calendar and 13 to the CVCU calendar, 61 copies, no problems, no copy made twice; dev sends only to the CASWJ Portal test calendar (timed event with no end time checked). Step 14 is Done. Known: 15 hand-made 2027 events already on those calendars now appear twice (13 on CVCU, Art in the Park 5/1 and Plein Air on CASWJ Events); Dillon chose to keep them for now and tidy them up with Chelsea and the treasurer. Before that, 0.33.0 (2026-11-17): Step 13 Annual reports ready (#51, #55): each AO's Organization profile (mission statement, communication channels with avoided ones flagged, keeping communication private, AI use, organizational documents PDF or DOCX with versions), edited by the Chair or Vice Chair and administrators; the annual report's first section, Organization, keeps a copy at submit, shown on the Board screen and in the PDF; finance Google Forms one at a time in Financial compliance for AO leaders, Chairs and administrators, with the administrators' list on Report years; "Type or paste your answer" in empty answers. Migrations 20261117000004 to 000006 on dev and production; /code-review 8 found, 7 fixed, 1 kept. Done after shipping: release row on dev, Help guides (AO members 1.6, AO Chairs 1.3, Administrators 1.6), data dictionary and permissions matrix, #51 and #55 closed, Style Guide note. Dillon's hand check passed 2026-11-18 (Profile page on production; Reimbursement Form in Safari on an iPhone asked for Google sign-in in the frame and opened through "Open in a new tab", as planned; the Organization section in a sample PDF made by the real PDF code from dev's WJS 2026 report); the five finance form links added on production Report years (Expense Card Tracking, Check Request, Reimbursement Form, General Operating Expense Tracking, Income Form, order 10 to 50). Step 13 is Done. Before that, 0.32.0 (2026-11-17): Step 11 Style batch 5 (Done: Dillon's look passed 2026-11-17): dark theme (Match my device, Light, Dark on your own profile, saved to the account), one focus ring, radius and breakpoint tokens, My profile link; migration 20261117000003 on dev and production. Before that, 0.31.2 (2026-11-17): Step 12 fixes from Dillon's second hand check: Tab on a first bullet nests it a level as in Google Docs; Enter on an empty bullet ends the list at any level (migration 20261117000002 on dev and production); AO members guide 1.5. Step 12 is Done: Dillon's hand check of 0.31.2 passed 2026-11-17. Before that, 0.31.1 (2026-11-17): Backspace after a list joins the line above (migration 20261117000001). 0.31.0 (2026-11-17): Step 12, FLD-15 rich text answer (#50): every written check-in and annual report answer has the formatting toolbar (bold, italic, underline, lists up to three levels, indents, links); formatting is stored as a checked document with the plain copy made by the database; pasting keeps only the allowed formatting. Production migration 20261116000007 applied. Shipped, checks open: release row, Style Guide FLD-15 note, Progress page, Dillon's hand check. Before that, live 0.30.0 (2026-11-16): Step 10, Style batch 4 (fields, #38): every dropdown opens a brand list where the browser supports it (FLD-13); sign-in shows six code boxes over the one real field, with Clear code and a problem line for an early Sign in (FLD-14); Metrics Status and Feedback Sent to, Kind and GitHub issue are filter chips (BTN-11). /code-review: 9 found, all fixed; Dillon's sign-in hand test on the dev preview passed. Step 10 is Done: Help guides updated, release row on dev, Style Guide page version 30, Progress page version 24. Shipped, checks open: email reminders Parts 1 and 2 (switch-on), style batch 2 and 5.1 (Help guides not updated), and the three from 0.23.0. Production reminder emails are Paused until Dillon's go-ahead (Checkpoint 4).

## Waiting on Dillon

Approvals and checks (in the order they unblock work):

1. Help guides for 0.25.0 (declined for now 2026-11-15): administrators.md does not mention the pencil edit button on People, Metrics and Roles.
1. Help guides for 0.24.0 (declined for now 2026-11-15): Board meetings page; President, Vice President, Board Member positions.
2. Help guides for 0.23.0 (declined for now 2026-11-15): administrators.md (Launch page, Feedback count), getting-started.md (icons).
3. Google calendars tidy-up (when Dillon wants): with Chelsea and the treasurer, delete the 15 hand-made 2027 season events that the portal now also sends (13 on CVCU, Art in the Park 5/1 and Plein Arts Festival on CASWJ Events), and stop adding season events by hand; Google keeps deleted events in Trash for 30 days.
3. Email reminders Checkpoint 4 (production switch-on), when wanted: confirm RESEND_API_KEY and FROM_EMAIL on the current Vercel projects, make a run key on the live Reminder settings and add it as CRON_SECRET, tick roles, send a test email, then switch On. Personal reminders (0.27.0) are On by default and start going out at the same time. Current mail path: docs/email.md (Resend, 2026-12-18).
4. Signed-in checks of 0.20.0: menu Escape and focus, check-in photos, budget cards, score cards.
5. Turn on Web Analytics in the Vercel project, and the Privacy page wording about visit counting (open).
6. Leaders import: the CSV location for the dry run (Part B) and the welcome email review (Part C).
7. Production setup guide step 16 (first database export) and step 17 (Privacy and Terms effective date, version 1.0.0).
8. Help guides out of date since 0.19.0: venue setups (administrators.md) and the Setup choice (ao-members.md).
9. FB-a0390574 on production: set to Closed or In review with a note.
10. Production data tidy-up: duplicate Dillon record; double spaces in three names.
11. Open decisions: whether the separate compliance list is still needed; the Contacts "sample" wording.
12. Issues that look finished and can be closed by Dillon: #6, #7, #10, #22; #17 partly (phone cards and sticky first column shipped in 0.17.0); #2 items logo and Privacy and Terms text.
13. Inputs in #2 (seasons, Open metrics, venue addresses, Wix export, missing templates, font licenses, Vercel plan) and key rotation #16.
14. Step 18 (Phase 4.7 review release): approved 2026-11-18; Dillon signs in on localhost at the start of the build session, and takes the 15-minute look at the end.

## Backlog (GitHub Issues, all not approved)

| Issue | Item | Labels |
| --- | --- | --- |
| #1 | Loading and feedback principles | later, design-principle |
| #2 | Phase 0 inputs from Dillon | phase-0, needs-input |
| #3 | Sign in with Google | phase-1-candidate, on-hold |
| #4 | Keyboard shortcuts | later, design-principle |
| #5 | Profile photo and bio for the website | later, needs-input |
| #6 | Collapsible sidebar (built in 0.12.0) | needs-input, design |
| #7 | Favicon (built in 0.4.0) | needs-input, design |
| #8 | Onboarding by private link (5c) | needs-input, phase-1-candidate |
| #9 | Enrollment forms in the portal | later, needs-input |
| #10 | Page comment tool (built in Task 7) | needs-input, phase-1-candidate |
| #12 | Completion thermometer and dashboard updates | later |
| #13 | Enrollment emails for Mailchimp | later |
| #14 | CSV import of events | later |
| #15 | Dashboards by business area | later, design |
| #16 | Rotate keys in the Drive API Info doc | needs-input |
| #17 | Open design choices | needs-input, design |
| #18 | Grant budget categories | later |
| #19 | QuickBooks connection | later |
| #20 | Volunteer dollar value from VolunTime | later |
| #21 | Procedure library | later |
| #22 | View as (built in 0.14.0) | later |
| #25 | Agenda builder into the portal | later, needs-input |
| #26 | Leaders list upload | later |
| #27 | Fewer cards on every page | design-principle |
| #28 | Styled sign-in code emails | later, design |
| #29 | Weekly Claude feedback review | later |
| #30 | CASWJ annual report builder | later |
| #31 | Scheduled retention clean-up | later |
| #34 | Parked: Phase 5.0 inputs draft (tag archive/draft-phase-5-0) | later |
| #35 | Parked: Phase 5.2 earlier draft (tag archive/draft-phase-5-2) | later |
| #36 | Parked: Phase 3 event operations (tag archive/phase-3-events) | on-hold |
| #37 | Parked: Phase 6 marketing and festivals (tag archive/phase-6-marketing) | on-hold |
| #38 | Style batch 4 (fields): Step 10, shipped as 0.30.0 on 2026-11-16; closed with the ship commit | design |
| #50 | FLD-15 rich text answer: shipped as 0.31.0 (closed) | design |
| #52 | Autosave or kept drafts in every text box: its own step later | later |
| #53 | Rich text: pasted Drive link becomes a CRD-10 card | later |
| #54 | Page spacing between sections: later style batch | design, later |
| #39 | Style batch 5 (dark theme, token decisions): Step 11, criteria approved 2026-11-16 | design |
| #40 | Style batch 3, brand chart palette: shipped 0.28.0 (closed) | design |
| #44 | Pencil edit button (TBL-06) on the Board meetings list | design, later |
| #47 | Larger chart points on phones (Step 8): shipped 0.28.1 (closed) | design |
| #48 | Step 9: busy spinner (LDG-01) after clicks and skeletons (LDG-04) on reload: shipped 0.29.0 (closed) | design |
| #49 | Release rows missing for 0.25.0 to 0.28.1 on dev; production has none | later |
| #41 | Parked: Phase 5.2 to 5.6 operations (tag archive/phase-5-ops) | needs-input |

## Drift and gaps

1. docs/backlog.md said Phases 3 to 7 are not approved; Phases 3 to 6 were approved 2026-11-10. Corrected this session.
2. Status lines in several older task docs are stale: Task 3 ("not yet applied to dev"), Task 4 ("not pushed"), Tasks 4.1 to 4.6 ("No code yet"), the Phase 4 plan ("Nothing is built until Dillon approves this plan"), and the Phase 1 plan task 1 ("not yet committed"). The handoff records each as shipped. Left unchanged as history; this file is the current status. Phase plans now link here instead of carrying their own status (2026-11-15).
3. Phase 3.0 (inputs) was skipped: 3.1 to 3.8 were approved without the SOP documents or the marketing timeline prototype. Not a blocker for 3.1, 3.2, 3.5, 3.7; may matter for 3.3 and 3.6.
4. Phase 4.7 (review release) had no criteria, owner, or date, though Phase 4 is live. Criteria drafted 2026-11-18 as Step 18.
5. Retention: rules approved, but nothing removes old records on a schedule (profiles criterion 20 notes it). No issue existed; opened #31.
6. Leaders import Parts B and C: approved, but no record shows whether they ran. Production has only Dillon as a person in the last record (2026-11-11).
7. Issues #6, #7, #10, #22 describe finished work but are open; #2 has unticked items that are done.
8. Google Forms for financial documentation (§3) are named as a source, but no phase task covers them.
9. Duplicate people: duplicate emails are refused, but the brief's reviewable merge process (§5) has no task or issue.
