# Now: the one step we are on

The one step being worked on, the next few in order, and what is parked. Read first in every session, update last. Keep this file short: finished-step stories go in docs/session-handoff.md, status in docs/progress.md. The rules are in CLAUDE.md, "One step at a time".

## Where things stand (checked 2026-11-20, after 0.37.1)

| Place | What is there |
| --- | --- |
| Production site (portal.wjarts.org) | Release 0.37.1 (Step 18 annual report run-through fixes); release history in docs/progress.md |
| Production database (caswj-portal-prod) | 54 migrations, through 20261118000001 finance forms page; old agenda builder tables and the five old tools tables read-only for the public key (sql/production/agenda-tables-lock.sql, old-tables-lock.sql) |
| Dev database (caswj-portal-dev) | The same 54 migrations as production; release rows through 0.37.1 (0.25.0 to 0.28.1 and 0.34.1 missing, #49) |
| main on GitHub | The trunk (0.37.1, 50d321f) |
| Production people (2026-11-20) | Current AO leaders from Dillon's committee list loaded (Step 19); every AO but JRCO and Winds has at least one approver |

## Now: Step 20, never lose typing (#52), build

Dillon chose GitHub issue #52 as the next step on 2026-11-20. Criteria approved at Checkpoint 1 on 2026-11-20, as written: docs/tasks/task-52-never-lose-typing-criteria.md (kept browser drafts for long text, leave warnings everywhere else, a Leave / Stay confirm on portal links and Back, 7-day expiry; no database change; 0.38.0). Next: the build session, started from main. Step 19 (before AO leaders start) finished 2026-11-20; see docs/session-handoff.md. External services code is on main as well (migration 20261119000001); that migration is not applied to dev, and it is not this step.

## Next, in order

1. Whenever Dillon wants: the Google calendars tidy-up (15 hand-made duplicates, with Chelsea and the treasurer).
2. Whenever Dillon wants: email reminders Checkpoint 4, the production switch-on (docs/progress.md, Waiting on Dillon).

Finished steps are logged in docs/session-handoff.md and docs/progress.md.

## Parked (do not start; listed so nothing is lost)

| Work | Where it is | Status |
| --- | --- | --- |
| Phase 3 event operations | tag archive/phase-3-events, issue #36 | Database only, stopped. Dillon chose not to resume |
| Phase 5.0 inputs | tag archive/draft-phase-5-0, issue #34 | Draft criteria; keep with 5.1 |
| Phase 5.2 to 5.6 operations | tag archive/phase-5-ops, issue #41 | Built ahead, not reviewed. Needs agreement wording and the attorney |
| Phase 5.2 earlier draft | tag archive/draft-phase-5-2, issue #35 | Superseded by phase-5-ops |
| Phase 6 marketing and festivals | tag archive/phase-6-marketing, issue #37 | Built through 6.5, stopped |
| Phone header slides out of view when scrolling down and back in when scrolling up (it need not always be visible); Dillon: "the mobile view looks great" | none yet | Asked for by Dillon 2026-11-18 during the Step 13 hand check; needs criteria (motion tokens and reduced-motion rule, docs/ui-ux-principles.md) |
| Fold other similar menu items into groups with NAV-08 option C (folding group), like Finance | none yet | Asked for by Dillon 2026-11-18 during Step 15 criteria; Claude recommends the groups, Dillon decides later; needs criteria after Step 15 ships |
| Back button in the header on every signed-in page (previous page, else the page above; thin bar on desktop, NAV-04 bar on phones) | GitHub issue #56 | Asked for and parked by Dillon 2026-11-17; needs criteria |
| Shrink too-large photos before upload | GitHub issue #33 | Backlogged 2026-11-12 |
| Help guides for 0.23.0, 0.24.0 and 0.25.0 | docs/session-handoff.md (2026-11-15) | Dillon: not now |
| Release rows for 0.25.0 to 0.28.1 (dev); production has none | GitHub issue #49 | Backlogged 2026-11-16 (Step 9 After shipping) |
| Old agendas import into Board meetings | GitHub issue #42 | Backlogged 2026-11-15 |
| Rich text: pasted Google Drive link becomes a CRD-10 document card | GitHub issue #53 | Backlogged 2026-11-17; not pulled into Step 13 (Dillon) |
| Google Forms embedded elsewhere (Forms page, check-in, volunteer hours) | none | Dillon chose finance forms in the annual report only for Step 13 (2026-11-17) |
| Pencil edit button on the Board meetings list | GitHub issue #44 | Backlogged 2026-11-15 (Style batch 2 Checkpoint 1) |
| Personal reminders: small code review items | GitHub issue #46 | Backlogged 2026-11-16 (Step 5 ship) |
| Email reminders for Board action items | GitHub issue #45 | Backlogged 2026-11-15 (Email reminders Checkpoint 1) |
| Web Analytics: turn on in the Vercel project; Privacy page wording | none | Open since 2026-11-12 |
| Metric picker, welcome email, database export steps, permissions and accessibility reviews | none | Not started |

## Inputs only Dillon has (asked for when their step comes up, not before)

- Agreements: wording, the attorney's answer, how long signatures are kept (Phase 5.2).
- Phase 5 lists: software and owners, storage, rental materials and rules, org chart reporting lines.
- Leaders import: where the CSV is, and the welcome email.
- Open design decisions: compliance list; Contacts "sample" wording.
- Issues #2 (inputs) and #16 (key rotation, after launch).

## Later (Dillon said later)

- First database export (Docker Desktop or a paid Supabase plan).
- Launch day: then the Privacy and Terms date and release 1.0.0.
- Launch: Claude reminds Dillon to switch on production email reminders (Checkpoint 4) before the announcement: Vercel email settings on caswj-portal-prod, a run key as CRON_SECRET, role ticks, a test email, then On (Dillon 2026-11-16).
- Signed-in checks of 0.20.0; Help guides since 0.19.0; FB-a0390574; production tidy-up (duplicate record, double spaces).

## Starting a session (copy and paste)

When Step N is under "Now": in Claude Code on the web, choose caswj-admin/caswj-portal, start from branch main, and paste:

> Read docs/now.md and work only on the step under "Now". Name this session as CLAUDE.md says. Do not start any other work; put new ideas under "Parked" and ask me before switching.
