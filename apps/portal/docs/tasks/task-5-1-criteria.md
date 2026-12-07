# Task 5.1: Board meetings and agendas

Status: Approved, not built. Checkpoint 1 approved by Dillon 2026-11-15 (question window). Updated 2026-11-15 with Dillon's Checkpoint 1 answers (docs/tasks/task-5-1-checkpoint-1-answers.md) and two more answers given 2026-11-15. Code changed to these criteria on 2026-11-15 ("P5.1 · Board meetings · build"); typecheck, tests, and build pass. Migration 20261115000001_board_meetings.sql (renumbered 2026-11-15: main's fishbone migration already uses 20261114000001) applied to dev 2026-11-15 at Checkpoint 2; not on production.

Plan: docs/phases/phase-5-plan.md, Task 5.1. Brief: docs/portal-handoff.md §15 ("A board meeting agenda builder already exists", "Incorporate the board agenda builder", "Include e-sign capability for agendas, agreements, and meeting minutes"; governance functions: meeting documents, minutes, action items, approval history, signature status; "Distinguish acknowledgment, meeting approval, and agreement signing"). Inspection: docs/phases/agenda-builder-inspection.md. Security gap: issue #25.

## Why

The old agenda builder's tables on production have no access rules: anyone holding the public key (it is visible in the browser) can change agendas. This task moves agendas and minutes into the portal under the portal's sign-in and permissions, and at ship makes the old tables read-only, which closes that gap. It also prepares to replace the Foxit e-sign step for minutes with a recorded roll-call vote, once the bylaws question is settled (decision 7).

## What it is

A Board meetings page (/meetings). CASWJ officers (President, Vice President, Secretary, Treasurer) and system administrators set up meetings, build agendas (ordered, timed items with a presenter and a type), attach documents as links, and assign action items. The President approves the agenda, which locks it. The Secretary writes minutes (every saved version kept) and, at the next meeting, records the board's roll-call vote on them; a passed vote approves and locks that version. Everyone holding a CASWJ board seat reads approved agendas, approved minutes, and the recorded votes. Agenda and minutes print cleanly. Electronic signatures are designed but off.

## Acceptance criteria

Board seats and the two new positions
1. Two new positions, President and Vice President, are added for the CASWJ board. Artistic organizations keep Chair and Vice Chair; onboarding visibility for every position is unchanged (President and Vice President do not show onboarding checklists).
2. Each position has a "Board seat" yes or no (positions.board_seat). Yes for President, Vice President, Secretary, and Treasurer, and for a new position "Board Member" (for at-large members). No for every other position. Only positions held at CASWJ (the CASWJ organization, with today between starts_on and ends_on) count. The setting is made by the migration, like sees_onboarding today: the Positions list on Onboarding setup shows "Board seat" beside those positions, and its wording changes from "grant nothing" to say that board seat positions held at CASWJ give access to Board meetings. Changing it later is a reviewed change, not a screen.

Meetings
3. A meeting has a title, date, optional start time (Utah time), optional location, and optional notes. It can be cancelled and restored, never deleted.
4. The list shows upcoming meetings first (soonest first), then past meetings (latest first), with agenda and minutes status badges (BDG-01 Approved, BDG-02 Draft, BDG-04 None or Cancelled).

Agenda
5. Agenda items are ordered (Move up and Move down), each with a title, a type (Report, Decision, Discussion, Consent), optional presenter (a portal person, or a typed name for a guest), optional length in minutes (1 to 600), and optional details. No agenda sections: the item type groups them.
6. With a start time and lengths, each item shows its planned start time (start plus the lengths before it); the agenda shows its planned end time. Items without a length show no time after them ("Time not set").
7. Items are removed (hidden, kept in history), never deleted.
8. An item can be started from an AO annual report section (organization, year, section) or, for system administrators only, from a feedback message. The item keeps its source; readers see a link to the report section, and the feedback reference shows only as "From feedback FB-xxxxxxxx" (the feedback text is never copied).
9. Documents are links (https only) with a label, attached to the meeting or to one agenda item; removed, never deleted. No file uploads in this task.
10. Agenda approval: the President approves the agenda (or a system administrator on the President's behalf, shown as "approved by <administrator> for the President"). The portal records who approved and when, and locks the agenda and its documents. The approval date is today or earlier and no later than the meeting date. A manager can reopen it with a reason; approval and reopening both go into the approval history.

Minutes
11. Minutes are plain text with line breaks. Each Save creates a new numbered version (author, time). Draft versions are seen only by managers.
12. Minutes vote: on the latest saved version, a manager (normally the Secretary) records the board's verbal vote: the motion (text), the mover and the seconder (each a current board seat holder), and each current board seat holder's vote as Yes, No, Abstain, or Absent. The roll call lists every person holding a board seat on the vote date. The portal shows the count ("Yes 7, No 0, Abstain 0, Absent 1") and the manager records the result, Passed or Failed. The portal checks no quorum or voting rules (decision 7).
13. A Passed vote approves and locks that minutes version. A Failed vote is kept in history and the minutes stay a draft. The vote date is not in the future and not before the meeting date. A manager can reopen approved minutes with a reason; the next save is a new version, and the earlier approved version and its vote stay readable.
14. Readers who are not managers see the latest approved version only, with its vote ("Approved <date>. Motion by <name>, seconded by <name>. The motion passed 7-0." and each member's vote by name), or "Minutes not approved yet".

Action items
15. Action items have a title, an owner, a due date, an optional agenda item, and a status (Open or Done, with who and when). The owner is either a person with portal access or a typed name (for someone without an account). Managers add, change, and remove them.
16. An account-holder owner sees their own open action items on /meetings ("Your action items"), even without a board seat, and can mark them done or reopen them. A manager marks a typed-name item done. Overdue items show BDG-03 Overdue (Utah today).
17. My tasks: the database gives each account-holder owner their open action items (public.my_board_actions()) for the Phase 3 "My tasks" list (Task 3.5). Typed-name items are not in it. The home page is not changed here.

History and approval
18. Every change is attributed (who, when) and kept: row versions on meetings, items, and actions (a stale save is refused as a conflict); board_meeting_history records each action (created, changed, cancelled, item added, changed, removed, or moved, document added or removed, action added, changed, or done, agenda approved or reopened, minutes saved, vote recorded, minutes reopened); the audit trigger records every row change.
19. The approval history (agenda approvals, minutes votes, and reopenings) is shown on each meeting to everyone who can read it.

Print
20. Print agenda (/meetings/[id]/agenda) and Print minutes (/meetings/[id]/minutes) are clean pages for the browser's Print, using the existing print styles (menu, buttons, and breadcrumb hidden). Approved minutes print with their vote. Draft minutes print with a "Draft, not approved" flag (MSG-05).

E-sign (design only)
21. Signatures are off. The meeting page shows "Electronic signatures: off" for managers, and the in-portal approval is the President's agenda approval and the recorded minutes vote. No provider is connected and nothing is sent. Foxit continues for minutes until the bylaws and attorney question is answered (decision 7). See "E-sign design" below.

Who sees what (enforced in the database; the page checks again)
22. Manage (everything above that changes data): system administrators, plus anyone currently holding President, Vice President, Secretary, or Treasurer at CASWJ. No permission is assigned by hand; the meetings.manage key in the earlier draft is dropped.
23. Approve an agenda: the current CASWJ President, or a system administrator. Other managers cannot.
24. Read: system administrators, managers, and anyone currently holding a board seat at CASWJ (criterion 2). Readers who are not managers see approved agendas, approved minutes, and recorded votes. The existing Board reviewer key (reports.board_read) does not give access here.
25. Owners of action items see only their own items, with the meeting's title and date, through my_board_actions(); nothing else.
26. Everyone else, and anyone whose position ended or whose access was revoked, sees nothing on the next request. Signed-out visitors reach nothing (no anon grants).
27. "Board meetings" is in the menu for readers and managers. Account-holder owners without a board seat reach "Your action items" from /meetings directly.
28. View as stays read only: every new table has the zz_view_as_guard trigger.

Old agenda builder (production, at ship)
29. At Checkpoint 3, a production-only script (supabase/production/agenda-tables-lock.sql, with an undo script) makes the old agenda builder's tables read-only for everyone using the public key: agendas, agenda_sections, agenda_items, templates, template_sections, template_items, goals. Old agendas stay readable; nobody can add, change, or delete them through the public key. Before writing it, a read-only look at production lists each table's current rules, and the script's comment records what it changes. The other old tables with an "Allow all" rule (event_tasks, events, performances, settings, template_tasks) are listed for Dillon in the checkpoint report and left as they are unless he says otherwise.
30. Importing the old agendas is a separate task after 5.1 ships (answer 5). Until then the old builder shows old agendas but cannot save changes.

Tests, accessibility, and quality
31. Database tests cover: President, Vice President, Secretary, Treasurer, a Board Member seat, a CASWJ position without a board seat, an AO Chair, staff, a contributor, an action item owner without a seat; a position that ended yesterday; draft minutes hidden from readers; only the President or an administrator approves an agenda; the roll call lists exactly the current seat holders; Passed locks and Failed does not; locks after approval; conflicts; history and attribution; typed-name owners not in my_board_actions(); feedback source only for administrators; no table name clash with production's agenda builder tables.
32. App tests cover the agenda time arithmetic, vote counts and the "passed 7-0" line, input checks, and labels.
33. Typecheck, npm test, and npm run build pass. 44px targets (BTN-01, BTN-02, BTN-04), focus states, 4.5:1 contrast, and the reduced-motion rule hold, using approved styles only.

## E-sign design (shared approach with Task 5.2)

Brief: "Include e-sign capability for agendas, agreements, and meeting minutes" and "Distinguish acknowledgment, meeting approval, and agreement signing" (§15); "Never fabricate ... e-sign validity" (§17 rule 19). Plan decision 3 (Dillon 2026-11-10): the portal does not claim legal signature validity until CASWJ's attorney confirms the method.

- Three different things, never mixed: acknowledgment (a person confirms they read something), meeting approval (the President's agenda approval and the board's recorded minutes vote, criteria 10 and 12), and agreement signing (Task 5.2).
- A signature, if the bylaws or attorney require one (for example the Secretary signing approved minutes), is added on top of the approved version, never instead of the vote.
- Off switch: lib/meetings/esign.ts holds ESIGN_ENABLED = false, a code setting, so it can only be turned on by a reviewed release, not by a screen. While off, no signing buttons are shown and nothing is sent.
- When turned on (a later task, after the attorney's answer and Dillon's approval of a provider): a signature request points at one exact approved version (meeting, document kind, version number) and keeps its own status history (requested, viewed, signed, declined) and who and when. Approving a new version voids open requests on the old one. The provider connection, its keys, and any email sending are checkpoint items for Dillon; the portal never stores signature images or provider passwords.
- Shared with Task 5.2 (agreements): the same three-way distinction, the same "one exact version" rule, and the same code-level off switch.

## Decisions

Decided 2026-11-12 (Dillon, Checkpoint 1 answers) unless marked otherwise.

1. Old agendas: imported in a separate task after 5.1 ships (read-only look at production first, production approval). Decided 2026-11-15 (Dillon): the old agenda tables become read-only when 5.1 ships, not at the import (criterion 29).
2. Who manages: taken from current CASWJ positions (President, Vice President, Secretary, Treasurer) plus system administrators; no permission assigned by hand. The CASWJ board uses President and Vice President; two new positions are added (criterion 1).
3. Who reads: anyone holding a current CASWJ board seat, plus managers and system administrators. Decided 2026-11-15 (Dillon): board seats are marked per position (positions.board_seat): President, Vice President, Secretary, Treasurer, and a new Board Member position (criterion 2).
4. Minutes format: plain text with line breaks. Rich text (FLD-15) waits for server-side HTML cleaning.
5. Agenda sections: none; the item type groups them.
6. Item types: Report, Decision, Discussion, Consent. How consent items are adopted is Open; no consent rules are built.
7. Voting, quorum, and signatures: Open. The portal records the roll call and counts votes; the manager records Passed or Failed; no quorum or voting rule is checked. Whether the recorded roll call replaces a signature is for the bylaws and the attorney; Foxit continues until then; e-sign stays off.
8. Draft minutes: seen only by managers until approved.
9. Dates: no future approval dates; minutes are not approved before the meeting date; an agenda can be approved on or before the meeting date.
10. Feedback as a source: system administrators only, reference only.
11. Documents: https links only, no uploads.
12. Action item owners: a portal account holder or a typed name. Account holders mark their own items done; a manager marks typed-name items done; only account holders' items are in my_board_actions().
13. Menu: "Board meetings" for readers and managers.
14. Templates: not built.
15. Agenda approval: the President, or a system administrator on the President's behalf. Replaces "Approved by vote on <date>" for agendas.
16. Minutes approval: a recorded roll-call vote, modeled on West Jordan City's minutes (motion, mover, seconder, each member's vote by name, "The motion passed 7-0"). Replaces "Approved by vote on <date>" for minutes.
17. Draft agendas (Dillon, 2026-11-15, question window): board seat holders who do not manage see an agenda, its items, and its document links only once the President has approved it; until then they see the meeting's title and date and "Agenda not approved yet". They see the approval history, not the full change list (which names draft items). Built in migration 20261115000002.

Calls made by Claude (2026-11-15), for Dillon to check: a system administrator's agenda approval is labeled "for the President"; the mover and seconder must hold a board seat and be two different people; a board seat or officer position counts only while the person also has portal access; a Failed vote keeps the minutes a draft; the Board seat setting is made by the migration and shown, not edited, on Onboarding setup (the same as sees_onboarding); the five other "Allow all" old tables are reported, not changed.

## Inputs only Dillon has

- Who holds each CASWJ board seat, entered on the People page before launch (sample people on dev).
- Voting, quorum, and consent agenda rules, if the portal should check them (decision 7).
- The bylaws and the attorney's answer on whether a recorded roll call replaces a signature, and a provider before e-sign is turned on.

## Not in this task

Importing the old agendas and attachments; the five other old "Allow all" tables (reported only); e-sign connections; email or notifications; file uploads; templates; the home page "My tasks" list (Task 3.5); quorum or voting rule checks.

## What could go wrong

| Risk | What it would look like | How the criteria prevent or catch it |
| --- | --- | --- |
| The old builder is still writable | Someone with the public key changes an old agenda | Criterion 29 locks the seven tables at ship; a check after the script tries a write with the public key and expects it to be refused |
| Officers lose their only way to make agendas | Lock runs, but the President or Secretary does not know the portal pages yet | The lock runs at Checkpoint 3, only after Dillon's preview check of /meetings; the Help guide offer at ship covers the new pages |
| Wrong people read board records | A Social Media volunteer at CASWJ, or an AO Chair, sees minutes | Only board seat positions count (criterion 2); tests for a non-seat CASWJ position and an AO Chair (criterion 31) |
| Access stays after someone leaves the board | A former Treasurer still sees drafts | Position end dates are checked on every request (criterion 26); test with a position that ended yesterday |
| Roll call misses or adds people | A new member is not listed, or a former member is | The roll call is built from seat holders on the vote date (criterion 12); tests with exact lists |
| The portal implies a legal approval it cannot confirm | Minutes look signed when the bylaws need a signature | Decision 7: Foxit continues; e-sign off; the page shows "Electronic signatures: off" |
| Built-ahead code does not match these criteria | The earlier meetings.manage key or Board reviewer rule ships | Code is changed to these criteria before Checkpoint 2; the dry run must show only 20261115000001; /code-review before Checkpoint 3 |
| Two officers edit at once | One person's change silently overwrites another's | Row versions refuse a stale save as a conflict (criterion 18) |
| Migration clash on production | Board tables collide with the old agenda tables | board_* names; test for no clash (criterion 31) |

## How it will be checked, and as which roles

1. npm test (database and app tests, criteria 31 and 32), typecheck, and npm run build.
2. supabase-postgres-best-practices review of the migration, then the Checkpoint 2 dry run on dev (expected: only 20261115000001) and apply, then read-only checks on dev.
3. Playwright scripted checks on dev as the administrator: create a meeting, build and time an agenda, approve it (locked), save minutes twice, record a vote that fails and then one that passes (locked), print both pages, add an action item for an account holder and one for a typed name.
4. Other roles are checked in the database as sample people (a browser check would need a sign-in code): President, Vice President, Secretary, Treasurer, Board Member, a CASWJ non-seat position, an AO Chair, an action item owner without a seat, and a person whose position ended. Each check confirms what they read and what they are refused, as criteria 22 to 26 list.
5. Dillon, on the preview: the Board meetings page as administrator, and View as a Board Member to see the reader view.
6. Production, after the lock script: a read with the public key still works; an insert, update, and delete on agendas with the public key are refused.
7. /code-review on the diff against main before Checkpoint 3; findings in the checkpoint report.

## After shipping

- [x] Release row added for the version (Releases page and docs).
- [x] Old agenda tables lock script run on production and checked (criterion 29); result in docs/session-handoff.md; issue #25 updated.
- [x] Help guides: offer Dillon an update for the new Board meetings page and the President, Vice President, and Board Member positions; if he declines, note it in docs/session-handoff.md.
- [x] docs/progress.md updated and the CASWJ Portal Progress page republished.
- [x] Backlog issue opened for the old agendas import task, and one for the five other "Allow all" tables if Dillon wants them handled.
- [x] decision-log, data-dictionary, and permissions-matrix entries marked approved.
