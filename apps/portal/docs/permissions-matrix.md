| See the Budget & Actuals sheet link (2026-11-11) | Y | Y | Only a current Treasurer of the AO | Y | N |
| Add, change, or clear the sheet link | Y | N | N | N | N |
# Permissions matrix

Status: Proposed. Roles are starting concepts from the handoff (§4), not an approved hierarchy. Cells marked Open need Dillon's decision before that action is built. All checks run in the database (row-level security) and on the server, not only in the interface.

Decided 2026-11-05 (Dillon): every Open cell below is now answered. Managing people (register, invite, assign, end, suspend, bulk) stays administrator-only in Phase 1 for staff and AO leaders; CASWJ staff see people, contacts, and change history in every organization read-only; board reviewers see none of these until board review is built; feedback stays with administrators; no fresh-code step for sensitive actions in Phase 1 (revisit before production).

Key: Y = allowed, Own AO = only within organizations where the person holds an active membership, N = not allowed, Open = undecided.

| Action | System admin | CASWJ staff | AO leader | Contributor | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| Sign in (active registered email only) | Y | Y | Y | Y | Y |
| View own profile and memberships | Y | Y | Y | Y | Y |
| Change own theme (Appearance: Match my device, Light, Dark; own account only, not during View as; Style batch 5) | Y | Y | Y | Y | Y |
| View organization list | Y | Y | Y | Y | Y |
| View people and contacts | Y | All, read-only (built, Task 9) | Own AO | Own AO | N |
| Register an email | Y | N | N | N | N |
| Send an invitation | Y | N | N | N | N |
| Assign or end memberships | Y | N | N | N | N |
| Suspend or reactivate a membership | Y | N | N | N | N |
| Bulk assign roles or AOs | Y | N | N | N | N |
| Create or edit roles | Y | N | N | N | N |
| Import sample contacts | Y | N | N (decided 2026-11-05: administrators only for now) | N | N |
| View audit history | Y | All, read-only (built, Task 9) | Own AO | N | N |
| Submit feedback | Y | Y | Y | Y | Y |
| Read and respond to feedback | Y | N | N | N | N (decided 2026-11-05: board-directed feedback is read by administrators only) |
| Reply to your own feedback while it is not closed | Y | Y | Y | Y | Y |
| Copy feedback for a developer, record its GitHub issue number (Task 7b) | Y | N | N | N | N |

## As built (Task 3)

Permission keys: system.admin, people.read, contacts.read, contacts.import, audit.read. Seeded dev roles: System administrator (system.admin); AO leader (people.read, contacts.read, contacts.import, audit.read); Contributor (people.read, contacts.read); Board reviewer (none yet). CASWJ staff: orgs.read_all since Task 9. Editing contacts after import and all registration, invitation, membership, and role changes are administrator-only. Feedback: submit and read your own; administrators read all.

## Required isolation tests

- A WJS member cannot read or write WJYT people, contacts, imports, or audit rows, through the app or direct API calls.
- An ended membership loses access on the next request, and its past audit entries still show that person.
- An email not in allowed_emails, or revoked, cannot receive a working login code or create an account.

## Open (from handoff §4)

Still open: who can certify, reopen, and finalize (Phase 4 reporting); participant accounts. Decided 2026-11-05: inviting and assigning roles are administrator-only in Phase 1; board reviewers have no people, contact, or history access until board review is built; no renewed authentication for sensitive actions in Phase 1 (revisit before production).

## Task 5b (built 2026-11-05, local only)

| Action | System admin | Current AO Chair or Vice Chair (position) | Everyone else |
| --- | --- | --- | --- |
| See onboarding checklists | All | Read-only: people with an AO committee member, key volunteer, or volunteer group for their AO | N |
| Give groups, check off, undo, add or take off items | Y | N | N |
| Edit items, groups, item order, positions | Y | N | N |
| Add or end a person's position | Y | N | N |
| See a person's positions | Y | As for memberships (people.read in that organization) | Own only |

Positions grant no portal permissions apart from the onboarding view above. A CASWJ (non-AO) Chair position does not give the view.

## Task 6 (decided 2026-11-05)

Only system administrators upload, preview, commit, cancel, or see contact import attempts. Enforced in the database by the system.admin check, not the contacts.import key, so giving a role contacts.import does not open imports. The AO leader role no longer holds contacts.import. Reading contacts is unchanged (contacts.read, own organization).

## Task 9 (built 2026-11-05)

New permission key orgs.read_all, given to the CASWJ staff role by migration 20261105000005. It counts only through an active membership in the CASWJ organization; on an AO role it opens nothing. Holders get people.read, contacts.read, and audit.read in every organization, for reading only.

| Action | CASWJ staff (orgs.read_all) |
| --- | --- |
| See people (anyone with a membership), memberships, and positions | Every organization |
| See contacts and their source | Every organization |
| See change history | Every organization; rows with no organization (registered emails, roles, releases) stay administrator-only |
| See registered email records of others | N |
| See import attempts, onboarding checklists, others' feedback | N |
| Any change (register, invite, assign, end, suspend, bulk, roles, positions, onboarding, imports, contact edits, feedback answers) | N |

Ending or suspending the staff membership, or revoking the email, removes the wider access on the next request.

## Task 2.1 (built 2026-11-05)

| Action | System admin | Everyone else signed in | Signed out |
| --- | --- | --- | --- |
| See reporting periods | Y | Y | N |
| Add, edit, archive, or restore a period | Y (in their own name) | N | N |
| Delete a period | N (never deleted) | N | N |

## Task 2.2 (built 2026-11-05)

| Action | System admin | Everyone else signed in | Signed out |
| --- | --- | --- | --- |
| See the metric catalog and every version | Y | Y | N |
| Add a metric, change labels, add a version, retire or restore | Y (in their own name) | N | N |
| Change or delete a version, delete a metric | N | N | N |

## Task 2.3 (built 2026-11-06)

New keys reports.enter and reports.submit (migration 20261106000001). reports.enter held through an active CASWJ membership counts in every organization; reports.submit never does.

| Action | System admin | AO leader (own AO) | Contributor (own AO) | CASWJ staff (every organization) | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See an organization's report numbers and their history | Y | Y | Y | Y | N |
| Enter and change numbers while not submitted | Y | Y | Y | Y | N |
| Submit (locks the numbers for that period) | Y | Y | N | N | N |
| Reopen a submitted report, with a reason | Y | N | N | N | N |
| Change numbers directly in the tables, or delete them | N | N | N | N | N |

## Task 2.4 (built 2026-11-06)

Uses the Task 2.3 keys (reports.enter, reports.submit) and the same read rule (can_see_reports). Items exist for AOs only.

| Action | System admin | AO leader (own AO) | Contributor (own AO) | CASWJ staff (every organization) | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See events, rehearsals, productions, their counts, and history | Y | Y | Y | Y | N |
| Add and change events, rehearsals, productions, and counts while the calendar-year report is not submitted | Y | Y | Y | Y | N |
| Cancel, restore, or remove an item (remove needs a reason) | Y | Y | Y | Y | N |
| See the venue list | Y | Y | Y | Y | Y (read only, as any active person) |
| Add, change, retire venues | Y | N | N | N | N |
| Add, change, retire venue setups (Task 2.4c) | Y | N | N | N | N |
| Change items or counts directly in the tables, or delete them | N | N | N | N | N |

## Task 2.4b (built 2026-11-06)

Uses the Task 2.3 keys and read rule. The calendar-year submission locks the counts.

| Action | System admin | AO leader (own AO) | Contributor (own AO) | CASWJ staff (every organization) | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See enrollment counts, their history, and file counts | Y | Y | Y | Y | N |
| Type or change counts while the calendar-year report is not submitted | Y | Y | Y | Y | N |
| Replace a year's counts from the website export (counted on the device) | Y | N | N | N | N |
| Change counts directly in the tables, or delete them | N | N | N | N | N |

## Task 2.5 (built 2026-11-06)

No new key. Setting goals uses reports.submit (decision 1); reading uses the Task 2.3 read rule (can_see_reports). The period's submission locks its goals.

| Action | System admin | AO leader (own AO) | Contributor (own AO) | CASWJ staff (every organization) | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See totals, goals, goal history, comparisons, and charts | Y | Y | Y | Y | N |
| Set or change a goal while the report is not submitted | Y | Y | N | N | N |
| Change goals directly in the tables, or delete them | N | N | N | N | N |
| Set how a metric's number gets into the portal (Metrics page) | Y | N | N | N | N |

## Task 2.6 (built 2026-11-06)

New key finance.read (migration 20261106000005): AO leader (own AO); CASWJ staff (every organization, through a CASWJ membership). A current Treasurer position in an AO also opens that AO's finance figures. Contributors and board reviewers do not see them.

| Action | System admin | AO leader (own AO) | Contributor (own AO) | CASWJ staff (every organization) | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See budgets, actuals, versions, import history | Y | Y | Only a current Treasurer of the AO | Y | N |
| Import a budget file, approve, amend | Y | N | N | N | N |
| See or change QuickBooks | No change; the portal has no QuickBooks access | | | | |

## Task 2.7 (built 2026-11-06)

New key volunteers.names (migration 20261106000006): AO leader (own AO); CASWJ staff (every organization, through CASWJ).

| Action | System admin | AO leader (own AO) | Contributor (own AO) | CASWJ staff (every organization) | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See volunteer totals | Y | Y | Y | Y | N |
| See adult volunteer names and emails | Y | Y | N | Y | N |
| Import a volunteer file, see import history | Y | N | N | N | N |

## Task 2.8 (built 2026-11-06)

New key summary.combined (migration 20261106000007): Board reviewer, counting only through a CASWJ membership.

| Action | System admin | AO leader (own AO) | Contributor (own AO) | CASWJ staff (every organization) | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See an organization's draft summary (finance only for finance readers) | Y | Y | Y | Y | N |
| See the combined CASWJ view, finance totals included | Y | N | N | Y | Y (first board reviewer access) |

### Phase 4: monthly check-in and annual report (Tasks 4.1 to 4.3)

New key: reports.board_read (Board reviewer). Chair means the AO's current Chair or Vice Chair position, for a person who can also see the AO's reports.

| Action | System admin | AO Chair or Vice Chair | Other AO leaders | Contributor (own AO) | CASWJ staff (every organization) | Board reviewer |
| --- | --- | --- | --- | --- | --- | --- |
| See an AO's check-ins | Y | Y | Y | Y | Y | Submitted only, read only |
| Write check-in answers and add photos (not submitted) | Y | Y | Y | Y | Y | N |
| Submit a check-in | Y | Y (as AO leader) | Y | N | N | N |
| Reopen a check-in, with a reason | Y | N | N | N | N | N |
| See an AO's annual report | Y | Y | Y | Y | Y | Submitted only, during the board review window |
| Write annual report answers (open, section not locked) | Y | Y | Y | Y | Y | N |
| Approve, unlock a section; sign and submit | Y | Y | N | N | N | N |
| Reopen a submitted or closed report, with a reason | Y | N | N | N | N | N |
| Set report year dates, edit questions, add the earlier report link | Y | N | N | N | N | N |
| Work outside the report dates (before Opens, after the Deadline, or with no dates): answers, photos, section approval and unlock, submit, until a final report exists; a submitted report still needs Reopen (2026-11-11) | Y | N | N | N | N | N |

### Phase 4: staff review, board review, and final reports (Tasks 4.4 to 4.6)

The Executive Director holds the administrator role, so "System admin" includes the ED. Board reviewer means holders of reports.board_read who are not administrators.

| Action | System admin (ED) | AO Chair or Vice Chair | Other AO leaders | Contributor (own AO) | CASWJ staff (every organization) | Board reviewer |
| --- | --- | --- | --- | --- | --- | --- |
| Staff review list; write a staff comment; mark resolved; mark ready for board (undo before the window opens) | Y | N | N | N | Y | N |
| Reply to a staff comment (submitted report) | Y | Y | Y | Y | Y | N |
| Edit own comment or reply until someone replies | Y | Y | Y | Y | Y | N |
| See staff comments | Y | Y | Y | Y | Y | Read only, during the window, ready reports |
| Open Board review | Y (any time; scoring only in the window) | N | N | N | N | During the window; averages only after it closes |
| Score and recommend | Y (shown apart, not counted) | N | N | N | N | Y (own scorecard only) |
| See each member's scores and recommendations | Y | N | N | N | N | Own only |
| See the averages | Y | Final report only | Final report only | Final report only | Final report only | After the window closes |
| Record the Board's feedback and funding percentage; presentation view | Y | N | N | N | N | N |
| Finalize, amend (with a reason), make the PDF | Y | N | N | N | N | N |
| See final reports and their PDFs | Y | Own AO | Own AO | Own AO | Y | Y (every final) |

### View as (issue #22)

| Action | System admin | Everyone else |
| --- | --- | --- |
| View as a role in an organization (not an administrator role), optionally Chair or Vice Chair | Y | N |
| View as a person with portal access (not an administrator, not themself) | Y | N |
| Make changes while viewing | Dev role views only (as the stand-in) | N |
| See the View as history | Y | N |

While viewing, every rule in this matrix applies to the viewed role or person exactly, because the database answers "who is signed in" with them.

## Task 5.1 board meetings (approved 2026-11-15; live in 0.24.0)

No permission key. Access comes from positions held today at CASWJ (the society), with portal access: officers are President, Vice President, Secretary, and Treasurer; board seats are positions with positions.board_seat (those four plus Board Member). Positions at an AO, CASWJ positions without a seat, ended positions, and suspended or ended access give nothing. Board reviewer (reports.board_read) gives nothing here.

| Action | System admin | CASWJ President | Other CASWJ officers (VP, Secretary, Treasurer) | Board Member (seat only) | Owner of an action item | Everyone else |
| --- | --- | --- | --- | --- | --- | --- |
| See meetings, action items, recorded votes, approval history | Y | Y | Y | Y | Own items only (title, due date, meeting title and date) | N |
| See an agenda and its documents before the President approves it; see the full change history | Y | Y | Y | N (approved agendas only; approval history only) | N | N |
| See draft minutes and earlier draft versions | Y | Y | Y | N (approved versions only) | N | N |
| Add or change meetings, agenda items, documents, action items; save minutes; record a minutes vote; reopen agenda or minutes | Y | Y | Y | N | N | N |
| Approve an agenda | Y (shown "for the President") | Y | N | N | N | N |
| Start an agenda item from an AO report section | Y | Y | Y | N | N | N |
| Start an agenda item from feedback (reference only) | Y | N | N | N | N | N |
| Mark an action item done or open again | Y | Y | Y | N | Own items (account holders only) | N |
| "Board meetings" in the menu | Y | Y | Y | Y | N (opens /meetings directly) | N |
### Launch checklist (docs/tasks/task-launch-checklist-criteria.md)

| Action | System admin | Everyone else |
| --- | --- | --- |
| See the Launch page and its menu link | Y | N |
| Read the automatic facts (launch_facts) | Y | N (refused) |
| Tick or untick a hand step (untick needs a reason) | Y | N (refused) |
| Read tick history | Y | N (no rows) |

Changes to launch_ticks go only through tick_launch_step and untick_launch_step; nobody inserts, updates, or deletes rows directly.

### Fishbone tool (migration 20261113000001)

| Who | fishbone_boards | bones, notes, color claims, saved | Any other table |
|---|---|---|---|
| Anyone, signed out or in | Read; edit title, date, problem while unlocked; never create, delete, or lock | Read; add, change, delete while unlocked | No change from before (signed out: none, except the agenda tables on production, issue #25) |
| Database owner (SQL editor) | Lock and unlock | Everything | Everything |
| Anyone, signed out or in (migration 20261113000002) | Start a board only through fishbone_new_board(), at most 20 a day across everyone; still no direct insert | Same as above, per board | No change |

## Email reminders Part 1 (migrations 20261116000001 and 000002)

| Action | System administrator | Everyone else signed in | Daily run (signed out, with the run key) | Signed out without the key |
| --- | --- | --- | --- | --- |
| Read reminder settings and ticks | Y | N (no rows) | N | N |
| Change settings, ticks, make a run key | Y (functions only) | N (refused) | N | N |
| Preview and send a reminder, retry a failed one | Y | N (refused) | N | N |
| Read the reminder log | All lines | Own lines only | N | N |
| Read the log's change history | Y | N (filed with no organization, so AO leaders' audit.read does not reach it) | N | N |
| Claim today's due reminders and record results | N | N | Y (reminder_run_claim, reminder_run_finish only) | N (refused) |

## Email reminders Part 2: personal reminders (migration 20261116000005)

| Action | The owner | System administrator (someone else's) | Everyone else signed in | Daily run (with the run key) | Signed out |
| --- | --- | --- | --- | --- | --- |
| Read a personal reminder and its note | Y (by their real sign-in, not while viewing as someone) | N (no rows; not in the log or its history either) | N | N | N |
| Add, change, remove | Y (functions only; item must be visible to them and not done; at most 20 active) | N (not_found) | N | N | N (refused) |
| List items to be reminded about | Own visible, open items | Own only | Own only | N | N |
| See whether personal emails are going out | Y (personal_reminders_on, On or not only) | Y | Y | N | N |
| Turn personal reminders On or Off for everyone | N | Y (Reminder settings) | N | N | N |
| Send due personal reminders | N | N | N | Y (inside reminder_run_claim; access checked as the owner each time) | N |
| Retry a failed personal email | N | Y (the note is read at send time, never shown) | N | N | N |

## Step 13: Organization profile, documents and finance forms (migrations 20261117000004 to 000006)

| Action | Administrator | CASWJ staff | AO Chair or Vice Chair (own AO) | AO leader or contributor (own AO) | Board reviewer | Other AO, no role, signed out |
| --- | --- | --- | --- | --- | --- | --- |
| Open the Profile page | Y | Y (read only) | Y | Y (read only) | N (sees it only through the report) | N ("not found") |
| Read the profile and its documents | Y | Y | Y | Y | Only while one of the AO's reports is ready for the Board in its review window | N |
| Read the profile's change history | Y | Y | Y | Y | N | N |
| Change answers, channels, documents | Y | N | Y (functions only) | N | N | N |
| ...while the Organization section of an open report is approved | N (profile_locked) | N | N (profile_locked) | N | N | N |
| See the finance forms in Financial compliance (removed in 0.35.0; see Step 15) | Y | N | Y | AO leader role: Y; contributor: N | N | N |
| Keep the finance form list (add, rename, address, order, turn off; on the Finance forms page with an icon since 0.35.0) | Y | N | N | N | N | N |
| Approve the Organization section | Y | N | Y | N | N | N |

Uploads go only into the AO's folder in the private bucket org-documents and are refused during any read-only View as. A file's first bytes must match PDF or DOCX (checked by the server action); the bucket allows only those two types, up to 10 MB.

## Step 14: Calendar (0.34.0)

| Action | System admin | CASWJ staff | AO leader | Contributor | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See the Calendar and every organization's season events | Y | Y | Y (calendar.propose) | N | N |
| Add or change an event | Any organization or partner, Tentative or Confirmed | N | Own AO only, always Tentative; a change to a Confirmed event sets it back to Tentative | N | N |
| Confirm, set back, cancel, remove with a reason | Y | N | N | N | N |
| Import events | Y | N | N | N | N |
| See Google sync state and Try again | Y | N | N | N | N |
| Calendar settings, venue calendar IDs, calendar partners | Y | N | N | N | N |

Enforced by the database (app.can_see_calendar, app.can_propose_event, functions only for writes). An ended or suspended membership loses access on the next request. Google copies are sent only during an administrator's request.

## Step 15: Finance in the menu and the Finance forms page (0.35.0, migration 20261118000001)

Decided 2026-11-18 (Dillon, at the build): CASWJ staff see the forms; board reviewers with no AO role do not.

| Action | Administrator | CASWJ staff | AO member or position (any role, own AO) | Finance position such as Treasurer | Board reviewer with no AO role | No role, ended membership, signed out |
| --- | --- | --- | --- | --- | --- | --- |
| See the Finance group in the menu | Y | Y | Y (Finance forms only, unless finance.read) | Y | N | N |
| Open Budgets | Y | Y | AO leader or Treasurer of the AO: Y; contributor: N | Y | N | N |
| Open the Finance forms page and the active forms (my_finance_forms) | Y | Y | Y | Y | N | N |
| Keep the form list and pick icons (save_finance_form) | Y | N | N | N | N | N |
| Read the finance_form_links table directly | Y | N | N | N | N | N |

Enforced by the database (public.sees_finance_forms(), row security on finance_form_links, save_finance_form refuses everyone but administrators and refuses an unknown icon). The menu shows the Finance group and its links from the same rules. An ended or suspended membership loses the page on the next request. The annual report no longer shows finance forms (report_finance_forms removed).

## External services (migration 20261119000001, not applied to dev)

| Action | System admin | CASWJ staff | AO leader | Contributor | Board reviewer | Signed out |
| --- | --- | --- | --- | --- | --- | --- |
| Register a service, set its domains, callbacks, organizations, and scopes, mint or revoke secrets | Y | N | N | N | N | N |
| See the service list | Y | N | N | N | N | N |
| Sign in through a registered service (own active account only) | Y | Y | Y | Y | Y | N |
| Read the directory with a service token | Only what that token's organizations and scopes allow | Same | Same | Same | Same | The token, not a portal session |
| Receive webhook deliveries | A revoked client gets none | — | — | — | — | — |

Enforced in the database: administrator functions call app.require_admin(); the service tables are readable only by an administrator; token tables have no select policy; integration_list, exchange, and refresh check the client, secret, scope, and organizations again. A person access token can read an organization only when that person could read its directory in the portal.
