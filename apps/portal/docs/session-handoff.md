# Session handoff

> Standing note (Dillon, 2026-11-15): docs/now.md is the "Now" block; this file is the log below it. docs/progress.md is the only status file: update it and republish the CASWJ Portal Progress page (https://claude.ai/artifact/1SHWUmZARJKgRz29Ar2KxL, private) from it at every Checkpoint 3 and before each new criteria draft. Each new criteria draft starts in its own session.
>
> Current mail (2026-12-18): sign-in codes and reminder emails send through Resend from `noreply@artsis.org` via `@mc/mail`. Older SMTP notes below are history. See [docs/email.md](../../../docs/email.md).

## 2026-11-04, session 1

Changed:
- Moved portal-handoff.md into docs/ (CLAUDE.md already pointed there).
- Created docs/brand.md, docs/tokens.css, docs/decision-log.md, docs/backlog.md, docs/data-dictionary.md, docs/permissions-matrix.md, docs/phases/phase-1-plan.md.

Verified:
- No existing code, repository, or prototypes are in this folder. Nothing was inspected beyond the two original files.

Later in session 1:
- npm install failed on the Shared Drive (EBADF). Code moved to C:\Users\dillo\code\caswj-portal by Dillon's decision.
- Built Phase 1 Task 1 app shell: navy sidebar with current page marked, phone menu, footer with address, Privacy and Terms placeholders, gradient band, version display, placeholder pages for each Phase 1 section, brand tokens, free fallback fonts.
- Verified: typecheck and production build pass; checked at 1024px and 375px in the browser; current page marked with aria-current; menu opens; no horizontal scroll.
- Local git initialized. Nothing committed. Not on GitHub or Vercel.

- Commit identity for this repo only set to CASWJ Admin <admin@wjarts.org> (Dillon's decision). First commit 5ee5628 made locally. Not pushed.
- GitHub repo created by Dillon: https://github.com/caswj-admin/caswj-portal (private). Added as origin. The cached personal GitHub sign-in cannot see it, so this repo's sign-in is scoped to the caswj-admin user (repo-only git config). Dillon pushed; GitHub main is at 5ee5628 (verified with ls-remote).
- Checked Vercel Hobby terms: unclear for organizational use. Dillon chose Hobby for Phase 1. Vercel team "CASWJ Dev" imported the repo and deployed 5ee5628 (Vercel calls it Production; it is the Phase 1 review prototype, not portal.wjarts.org). Footer version shows the commit correctly. No custom domain added.
- Deployment Protection: Standard Protection left caswj-portal.vercel.app public (verified with curl, 200). Dillon switched to All Deployments on Hobby; both caswj-portal.vercel.app and caswj-portal-caswj-dev.vercel.app now redirect to Vercel sign-in (verified 302). Only CASWJ Dev team members (the admin account) can view it.
- Supabase caswj-portal-dev created by Dillon. The Supabase connector here is a personal account (sees only "Personal" org); not used. Dillon added the project URL and publishable key to Vercel for all environments. Secret key not used. Task 2 done.
- Task 3 acceptance criteria drafted in docs/tasks/task-3-criteria.md, awaiting approval. Docker is not installed, so a local test database is not available yet (Supabase CLI 3.0 runs via npx).
- Task 3 approved and built: two migrations, fictional seed, 26 tests on PGlite, all passing; a deliberately broken policy was caught. Committed locally as 2267075, not pushed. Not applied to caswj-portal-dev.

- Added membership suspend and reactivate at Dillon's request (9a17d17); 28 tests pass. Pushed 2267075 and 9a17d17 to GitHub.

- Applied to caswj-portal-dev (ref msdpoxepbemcoatxfydo) with Dillon's approval: Supabase CLI signed in as admin@wjarts.org by Dillon, linked by project ref, dry run showed only the 2 migrations and seed, then pushed. Verified in dev: migration history matches; 13 tables, 0 without row-level security; 12 audit triggers; 3 orgs, 7 people, 4 contacts, all example.com; signed-out API calls get permission denied (42501) on every table checked.
- Noted, not touched: the CASWJ Supabase org also has an existing project "CASWJ Web Software Tools" (us-east-1, created 2026-03-31). Possibly a prototype; inspect with Dillon's go-ahead.
- PowerShell blocks npx.ps1 on this laptop; use npx.cmd in PowerShell.

- Task 4 acceptance criteria drafted in docs/tasks/task-4-criteria.md after rechecking Supabase docs; awaiting approval and four decisions (session length, code expiry, email sender, Dillon's own dev sign-in record).

- Task 4 approved and built (e8ad9ed, local only): sign-in hook, account linking, revoke blocking, my_access(), proxy.ts protection with 14-day limit, sign-in and access-ended pages, sidebar sign out. 45 tests pass. Remaining setup steps are listed in docs/tasks/task-4-criteria.md.
- Dev setup done by Dillon: Before User Created hook enabled (verified: unregistered email gets no account), code expiry 600s, custom SMTP via portal@wjarts.org (replies forward to admin@ group), templates show {{ .Token }}. Dillon's real admin record added (executivedirector@wjarts.org). Dillon signed in successfully on localhost; linking verified.
- Backlog additions: Google sign-in (awaiting decision), profile photo and biography for the website (later).
- Code field auto-submits at 6 digits (e7d5bcd). Busy states and email autofill (ef0cc88). Pushed through ef0cc88 (main at ef0cc88); Vercel deploys automatically. Vercel protection still in front of the site.
- Enter-key fix (739d07b) and 100-year block fix (9ebf973) pushed (main at 9ebf973). Migration 20261104000004 applied to dev. Revoke hand test passed on its second run; Dillon's access restored. Task 4 hand testing complete.
- The H: drive disconnected briefly late in the session; these notes were applied once it came back.
- Dillon: a revoked person must not get a code. Revoking now deletes the sign-in account (migration 20261104000005, commit 2324976, 46 tests pass). Committed locally, not pushed, not applied to dev yet. Google sign-in on hold.
- Task 5 approved (admins only; end-of-day endings; people can be registered without portal access). Task 5b onboarding checklists added to the plan. Local commits, not pushed, not applied to dev: 2324976 (revoke deletes sign-in), a7c7c6a (Task 5 database, 57 DB tests pass), then a People list/actions work-in-progress commit.
- Task 5 screens built (commit 14b7f2d): People list (in-browser name/email search; org, role, status filters by id), Person page (details, portal access grant/revoke/restore with confirmation page, memberships add/end/suspend/reactivate with conflict check, plain-language history), Register (optional portal access, sample checkbox), Bulk assign with preview, Roles list and editor, read-only Organizations. Proposed table, field, status-label, and confirmation styles in app/globals.css await Dillon's review. 66 tests pass (57 database, 9 app); typecheck and build pass.
- 4 commits ahead of GitHub (2324976, a7c7c6a, 47e3eb2, 14b7f2d). Migrations 20261104000005 and 20261104000006 NOT applied to caswj-portal-dev, so the new screens will fail against dev until they are.

## 2026-11-04, session 2

- Applied migrations 20261104000005 and 20261104000006 to caswj-portal-dev with Dillon's approval (dry run showed only those two, no seed). Verified read-only: migration history 000001 through 000006; all 10 new functions and 10 new triggers present; 8 people rows. app.any_lasting_admin cannot be called directly by the CLI login (permission denied), as intended.
- Browser check on localhost:3000 (new build) signed in as Dillon, sample people only. Passed: People list, org/role/status filters, name/email search, Filter button; Person details save, suspend with reason, reactivate, add membership, set end date, end-before-start refused (not saved), revoke and restore with confirmation pages (dev shows revoked, 0 sign-in accounts), grant access later; Register without access, with access, duplicate email in mixed case refused naming the existing person; Bulk assign preview and save (1 added, 2 skipped and listed); Roles create, rename, add permission, deactivate, inactive role hidden from choices; Organizations read-only; last-admin refusal (deactivating System administrator role refused with the clear message, after a rolled-back CLI test of the same change); conflict message on a stale save. History wording correct for every action.
- Found: (1) BUG: every "today" rule uses database current_date in UTC, so in Utah "today" changes at 6 PM (5 PM in winter). A blank start date after 6 PM saved as tomorrow; end dates take effect at 6 PM, not end of day as approved. Needs a migration. (2) "Please check the highlighted fields" shows but nothing is highlighted; end-before-start needs its own message. (3) Register form clears all entries after a refusal. (4) Bulk preview does not show the start date (criterion 7). (5) Membership dates show as 2026-11-01 while history shows Nov 1, 2026.
- Left in dev from the checks (all sample): Sample Volunteer and Sample Usher (example.com), Sample Test Role Renamed (inactive), a CASWJ Contributor membership for Sample WJS Contributor (Nov 5 to Nov 30), Sample Staff added as WJS Contributor.
- Not checked in the browser: the read-only view for non-administrators (needs a sample person's inbox to sign in); covered by the database tests.
- Fixed with Dillon's approval (commit 709cb04, local only): migration 20261104000007 (app.today() in Utah time, used by every date rule; applied to dev with Dillon's approval after a dry run; verified read-only: UTC Nov 5 vs Utah Nov 4, starts_on default app.today(), 0 functions/policies/views still on current_date). Clear end-before-start message; general invalid message no longer mentions highlighting; Register keeps entries after a refusal (no personal data in the URL); Bulk preview shows the start date; dates read "Nov 1, 2026". 74 tests pass (62 database incl. 5 new date tests, 12 app); typecheck and build pass. Rechecked in the browser: all five fixes work. One more sample person added (Sample Duplicate, sample.stagehand@example.com) and a CASWJ Board reviewer membership for Sample WJS Contributor.
- An old next start from session 1 was still on port 3000; stopped and restarted on the new build.
- Style work (all approved by Dillon 2026-11-04, see decision log): CASWJ Mailchimp button styles (commit 4045b70); wjarts.org redesign mockup layout (gradient band, sidebar portal name and Back to wjarts.org, white cards, breadcrumbs); hover and press with the 300ms spring (kept over the Linear reel's 150ms); data-table rules (tabular digits, row hover, 48px rows, dash for missing; commit efbad9b); problem messages in brand pink (commit aaa0b2c). Dillon's UI/UX principles saved as docs/ui-ux-principles.md, with Parts 3 (tables) and 4 (dense work apps) added from his reels. Keyboard shortcuts added to the backlog.
- Sample Usher reactivated and Sample Volunteer's access restored after the style review.

## 2026-11-04, session 3 (Task 5b started)

- Read the rules and docs for Task 5b. Asked Dillon for the portal-user checklist items (first of three lists: portal users, AO leadership, key volunteers). No answer yet; resuming 2026-11-05.
- Nothing drafted, no code, no commits. docs/tasks/task-5b-criteria.md not created yet.
- While waiting (Dillon asked for work that needs no input): drafted docs/tasks/task-6-criteria.md (sample contact import, 6 decisions) and docs/tasks/task-7-criteria.md (feedback and releases, 6 decisions). Both are drafts, not approved.
- Reviewed the Task 5 code. One gap found and fixed: the last-administrator rule did not cover changing the system.admin permission row in place (only removing it). Migration 20261104000008 adds the guard on updates; test added; 62 database and 12 app tests pass. Commit 06ed04f on branch claude/xenodochial-heisenberg-dfd636 (worktree), local only, not merged to main, not pushed, NOT applied to caswj-portal-dev. Reachable only by an administrator calling the database directly; no screen does it.
- More work while waiting (Dillon: build out other tasks with generic info, have fun with chart design, nothing that needs approval to push):
  - docs/chart-styles-proposal.html: chart style proposal for Phase 2 metrics with made-up sample numbers. Proposed 6-color chart palette from the brand (teal #008F94, gold #A87E22, blue #2F6DB5, orange #D9692B, purple #7E5BB5, pink #E0457F; passes the color-blindness and contrast checks; purple is new to the brand), a teal amount ramp, pink/gray/teal for above or below a baseline, status labels reuse the approved tints. Shows stat tiles, running-total attendance vs last year, city of residence with "Not given" kept apart, demographic response coverage, budget vs actual, goals with pledges kept apart from cash, a Sunday-to-Saturday rehearsal heat map, and change from last year with "New" for a zero baseline. Hover and keyboard tooltips, a table view on every chart, organization filter. Checked in the browser at desktop and phone width. Open the file from the Drive in any browser.
  - docs/tasks/task-8-criteria.md: draft criteria for the review release (3 decisions).
  - Task 7 prototype built on local branch claude/task-7-feedback-prototype (commit fbe318e, on top of 06ed04f): feedback form with page and release attached by the server, your own feedback, administrator list with filters and status changes, a sidebar link to send feedback about the current page, and the Releases page reading the release table. No migration. 7 new tests; 66 database and 15 app tests pass; typecheck and build pass. Not checked in a browser (sign-in needs Dillon's code). Not merged, not pushed. Built before the draft criteria were approved, at Dillon's request; treat it as a starting point to adjust once the criteria are decided.
- Review notes, no change made: Releases link in the footer of public pages leads to sign-in (Releases is a portal page); a bad permission key in a role save shows the general "Something went wrong" message.

## Next (start here in a new session)

1. Done in session 2: migrations 005, 006, 007 applied and verified; every Task 5 screen checked; styles approved.
2. Done: pushed to GitHub with Dillon's OK (main at bb262d6); Task 5 marked done in docs/phases/phase-1-plan.md.
3. Next: Task 5b (onboarding checklists). Waiting on Dillon for the portal-user checklist items, then AO leadership, then key volunteers (one list at a time). Then draft docs/tasks/task-5b-criteria.md for approval.
4. Waiting for Dillon: review drafts docs/tasks/task-6-criteria.md, docs/tasks/task-7-criteria.md, and docs/tasks/task-8-criteria.md (chart styles in docs/chart-styles-proposal.html approved 2026-11-05; metrics themselves not decided); merge, push, and apply migration 20261104000008 to dev (each its own approval step); decide whether to keep the Task 7 prototype branch.
- Open design choices: portal name (CASWJ Portal, Leadership Portal, or The Reportal); whether status labels go grey with icons (L3); phone tables as cards and sticky columns (R1, T4).
- Still needed from Dillon: logo files, prototype access, annual report template, open permission answers.
- Dillon wants a reminder to start a new session periodically (after each finished task).

## 2026-11-05, session 4 (Task 5b)

- Dillon supplied the current onboarding checklist (one list; which groups each item applies to is not decided yet): VolunTime access; wjarts.org Google Workspace email; added to the ops chat and the announcements chat; added to the internal newsletter; background check consent; signed code of conduct and ethics policy; signed conflict of interest form; attended CASWJ orientation (reporting practices, CASWJ mission, relationship to AOs); participant enrollment form; Committee Member Enrollment & CASWJ Email Request (Google Form).
- Dillon asked for onboarding through the portal: a private one-time link sent to the new volunteer's personal email, showing only the items chosen for that person. Added to the backlog as a candidate; it sends email (a notification), which Phase 1 excludes without approval.
- Asked Dillon which groups each item applies to and the details listed in the reply. No criteria drafted, no code.
- Dillon refined the groups to Admin, Staff, Board member, AO committee member, Key volunteer (generally always active and involved), Volunteer, and filled in the default items per group with a questionnaire page (claude.ai artifact, private). Results copied into docs/tasks/task-5b-criteria.md.
- Drafted docs/tasks/task-5b-criteria.md (5 decisions: chair/vice chair view and how the chair is known, meaning of "every year", portal access item automatic or by hand, which organization a checklist belongs to, one group per person). Not approved; no code.
- Logged: test inboxes dillonworkman@gmail.com, dworkman@wjarts.org, marketing@wjarts.org (not added to dev yet); site-wide comment tool request (backlog, extends Task 7).
- Positions separated from portal access roles (Dillon). Task 5b criteria approved and built: commit 4fef003 on branch claude/new-session-8fca25 (worktree), local only, not merged, not pushed. Migration 20261105000001 NOT applied to caswj-portal-dev. 86 database tests (24 new) and 17 app tests (5 new) pass; typecheck and build pass.
- Screens: Onboarding list (sidebar link only for administrators and current AO Chairs/Vice Chairs; filters group, organization, has items left; columns follow the chosen group's order), Person page Positions and Onboarding sections, Onboarding > Items and groups (items, groups with number boxes, drag and drop, and Move up/down, positions). New styles marked proposed.
- Not checked in the browser yet: needs the migration applied to dev first (Dillon's approval), then Dillon's sign-in code. The sample checklists are in seed.sql, which is not re-run on dev; dev will have the item, group, and position lists only.
- Branch note: 06ed04f (last-admin fix, migration 20261104000008) is still on its own branch; this branch does not include it. Merge order does not matter (different migration files).
- Applied migration 20261105000001 to caswj-portal-dev with Dillon's approval (dry run showed only that migration, no seed, no roles; CLI needed --remote and --yes). The project link (supabase/.temp) was copied into this worktree from the main checkout. Verified read-only: migration history 000001 to 000007 plus 20261105000001; 8 new tables, 0 tables without row-level security; 10 positions (Chair and Vice Chair see onboarding); 12 items; 6 groups with item counts matching Dillon's questionnaire (Admin 11, Staff 10, Board member 9, AO committee member 12, Key volunteer 8, Volunteer 3); 13 new triggers; signed-out visitors cannot read items or run the overview; 0 checklists (seed not run on dev).
- Order note: migration 20261104000008 (last-administrator fix, branch claude/xenodochial-heisenberg-dfd636) is now older than the newest applied migration. Pushing it later needs `supabase db push --include-all`.
- Next: browser check of Task 5b on localhost against dev (needs Dillon's sign-in code), giving sample people groups and positions there.
- Browser check of Task 5b on localhost:3001 against dev, signed in as Dillon (the dev server must run from a normal shell; the sandboxed preview server could not reach Supabase, "fetch failed"). Passed: Onboarding sidebar link and list, filters, Items and groups page with Dillon's lists; group ordering by number box, Move up/down, and drag and drop, saved in order; add position (Chair, WJS) shown as Current; add group (AO committee member, WJS) copied 12 items in order, portal access granted shown done automatically (Nov 4, 2026); mark done with today, mark done with an earlier date (Jan 15, 2026), future date refused with the clear message (date picker limit bypassed to test the database), undo, Not needed, add one item back; history wording; no sideways page scroll at desktop and phone width.
- Found and fixed (commit 09b2d0c, local only): a wide table made the whole page scroll sideways (hidden screen-reader labels escaped the table's scroll box; fixed for all tables); the person column on the Onboarding list looked like a heading (now a sticky name column); checklist rows were very tall (date folded into Status, actions on one line); giving a group wrote 12 history lines (now one, "Added to onboarding checklist: 12 items"); clearer empty state. 86 database and 18 app tests pass; typecheck and build pass.
- Not checked in the browser: the Chair's read-only view (needs a sample Chair's inbox; covered by database tests). Dillon's test inboxes (dillonworkman@gmail.com, dworkman@wjarts.org, marketing@wjarts.org) could be used for this once added to dev, which needs Dillon's OK.
- Left in dev (all sample): Sample test group (Newsletter, Announcements chat, VolunTime access); Sample WJS Leader holds Chair, WJS (from Nov 5, 2026) and has the AO committee member, WJS checklist with Code of conduct done Jan 15, 2026 and one undone VolunTime check.
- `next dev` writes an AGENTS.md in the repo root; left uncommitted.
- Next: Dillon reviews the proposed onboarding styles; decide whether to add the test inboxes to dev to check the Chair view; then merge to main and push (each its own approval).
- With Dillon's OK, added his test inboxes to dev through the Register screen, all marked sample with portal access: Sample Test Chair (dworkman@wjarts.org, Contributor WJS, Chair position WJS), Dillon Workman (test) (dillonworkman@gmail.com, Contributor WJS, Key volunteer WJS group), Sample Test WJYT Volunteer (marketing@wjarts.org, Contributor WJYT, Volunteer WJYT group).
- Chair view checked in the browser, signed in as Sample Test Chair: Onboarding link shown; list shows only Dillon Workman (test) and Sample WJS Leader (not the WJYT volunteer, admin, staff, or board); no Items and groups button; names not links; Person page onboarding section read-only (12 items, no buttons or forms); Items and groups page blocked. Fixed the wording of that block ("Only administrators can open that page.", commit dd227d7, local only). Task 5b browser check complete.
- Branch claude/new-session-8fca25 now has 4fef003, 09b2d0c, dd227d7 on top of main (bb262d6). Not merged, not pushed.
- Merged and pushed with Dillon's OK: GitHub main fast-forwarded bb262d6..dd227d7 (verified with ls-remote); local main fast-forwarded to dd227d7. Vercel deploys automatically; the deployment was not checked (gh is not installed and the site is behind Vercel protection). Task 5b done.
- While Dillon was away (asked for work needing no permission): added the page comment tool to docs/tasks/task-7-criteria.md (draft, criteria C1 to C8, decisions 7 to 12) and built it as a prototype on local branch claude/task-7-comment-tool (commit 22c2232): main + Task 7 prototype + comment tool. Migration 20261105000002 (comment fields, "In backlog" status, 4,000-character limit in the database) NOT applied anywhere. 94 database and 24 app tests pass; typecheck and build pass. Browser-checked against dev as Sample Test Chair (picking, keyboard, phone, show-on-page); sending fails on dev until the migration is applied, and the refusal keeps the typed text. The local dev server on port 3001 now runs this branch.
- Nothing pushed, merged, or applied for the comment tool.
- Drafted docs/tasks/task-5c-criteria.md: onboarding link (7 days, reusable until expiry, link stored only as a hash, admin copies and sends it in Phase 1, person can mark "I have done this" for an admin to confirm, finishing grants nothing). 6 decisions. Not approved, not in the phase plan.

## Session 4, later: Task 7 finished

- Dillon answered Task 7 decisions 1 to 12 (comment types Fix and Feedback; sender can add to feedback until it is closed; administrators reply and add a note with each status change). Criteria R1 to R8 (replies) added and approved.
- Migrations 20261104000008, 20261105000002 and 20261105000003 applied to dev with Dillon’s OK. Browser-checked on dev as Sample Test Chair and as Dillon.
- Merged to main and pushed: 8b31664. Vercel deployment not checked from here (no gh).

## Next (start here in a new session)

1. Waiting for Dillon: review proposed styles in app/globals.css (Task 5b onboarding, comment tool, reply thread).
2. Waiting for Dillon: Task 6 and Task 8 drafts; Task 5c draft (onboarding link, 6 decisions).
3. Check the Vercel deployment of 8b31664.
4. Not browser-checked: the sender view of an administrator reply ("CASWJ administrator") and of a closed item ("This item is closed"). Covered by tests and code.
5. Dev has Dillon’s test inboxes as sample people (Sample Test Chair, Dillon Workman (test), Sample Test WJYT Volunteer), a Sample test group, and one sample page comment with replies (closed).
6. The dev server on port 3001 runs from the session worktree in a normal shell. The browser pane is signed in as Dillon.
- Open design choices and items still needed from Dillon: unchanged from session 3.
- Task 7 is finished: good moment for a new session.

## 2026-11-05, session 5 (Task 6)

- Task 6 criteria approved by Dillon: decision 5 changed to administrators only; the rest as proposed, plus decision 7 (reopen an unfinished preview, cancel). Docs updated (criteria, decision log, permissions matrix, data dictionary, phase plan).
- Built on branch claude/task-6-contact-import-822c4e (worktree; needed its own npm ci, plus supabase/.temp and .env.local copied from the main checkout): migration 20261105000004_contact_import.sql (preview, commit, cancel, list_contacts; contacts.import removed; one contact per email per organization), Imports screen (upload, column matching, history), import page (preview, save or cancel, row results), Contacts screen (read-only, source shown), Contacts sidebar link, Imports link for administrators only. Server Actions body limit raised to 2 MB for the 1 MB file limit. Five Task 3 tests rewritten (they assumed AO leaders import); seed no longer gives AO leaders contacts.import.
- 114 database tests (13 new) and 32 app tests (6 new) pass; typecheck and build pass.
- Applied 20261105000004 to caswj-portal-dev with Dillon's OK after a dry run (only that migration, no seed, no roles). Read-only precheck: no duplicate contact emails. Verified read-only afterwards: key removed, 5 functions, admin-only policies, one-email index, 0 tables without row-level security.
- Browser check on localhost:3002 against dev. As Dillon (administrator): youth-column, Excel, empty, and headless files refused; column guesses, first+last name joined, unused column not stored, mapping problems block Check rows; preview counts and reasons; renamed copy reopens an open preview; save adds exactly the ready rows; renamed copy after saving refused naming the date and Dillon; cancel; Contacts list with sources and search; phone width. As Sample Test Chair: no Imports link, Contacts shows WJS only, WJYT filter shows none, Imports page and an import page blocked.
- Fixed during the check: mapping dropdowns off screen on phones (example folded into the first column), file headings styled as table headings, cancelled-import headings, repeated field name in reasons, phone numbers wrapping.
- Left in dev (all sample): Sample Usher One and Sample Usher Two (WJS contacts from Sample WJS volunteers.csv), one saved WJS import, one cancelled WJYT import.
- Dev server for this branch: port 3002, started from PowerShell in the background.
- Approval process changed with Dillon's OK: three checkpoints per task (criteria; dev dry run plus apply; merge plus push), recorded in CLAUDE.md and the decision log.
- Committed e04052d, merged to main (fast-forward) and pushed with Dillon's OK; GitHub main verified at e04052d with ls-remote. Vercel deployment not checked. Task 6 done.

## Next (start here in a new session)

1. Task 6 done (main e04052d). Next Phase 1 task per docs/phases/phase-1-plan.md; approvals now use three checkpoints (CLAUDE.md).
2. Waiting for Dillon: review proposed styles in app/globals.css (Task 5b onboarding, comment tool, reply thread, Task 6 import).
3. Waiting for Dillon: Task 8 draft; Task 5c draft (onboarding link, 6 decisions).
4. Check the Vercel deployment of 8b31664 (and of Task 6 once pushed).
- Task 6 finished: good moment for a new session after the merge.

## 2026-11-05, cloud session (docs moved into the repo)

- Dillon asked for loading and feedback patterns from the video "How apps fake being fast". Inspected the code: no loading states yet, Imports is a placeholder (Task 6 not approved), no report submission or media upload exists. Dillon chose not to build anything now: keep the principles in mind for new building and backlog them later.
- Wrote docs/loading-feedback.md (draft, six principles F1 to F6 with status table).
- Dillon asked to keep docs like this in the repo, then to move everything. Copied all 20 files from the Shared Drive (CASWJ Portal/CLAUDE.md and every file in CASWJ Portal/docs) into the repo. Each copy matches the Drive file size byte for byte. The Drive CLAUDE.md is merged into the repo CLAUDE.md (new "Where things live" section; the H: drive import is removed). README points at docs/.
- Not done: the Shared Drive copies were not changed or removed (this session had read-only Drive access). Dillon should mark or archive them so nobody edits the old copies.
- Backlog moved to GitHub Issues (#1 to #10) with Dillon's OK; docs/backlog.md is now the label key and pointer. Issue types (Task/Feature) could not be set through the API, so labels only.
- Commits on branch claude/loading-feedback-principles. Merged to main as PR #11 (2026-11-06).

## 2026-11-05, session 6 (Task 8)

- Task 8 criteria approved by Dillon, decisions as proposed (Dillon only reviewer; 0.2.0, minor steps for Phase 1 changes, patch for fixes, 1.0.0 for first production; walkthrough inside the package). Criterion 5 now allows Dillon's three test inboxes (marked sample). The 0.2.0 release row is added to dev directly after the push (no release screen).
- Worktree claude/mystifying-shannon-0d74da: commit 3d3f186 sets version 0.2.0 (package.json and lockfile). 114 database and 32 app tests pass; typecheck and build pass.
- Read-only checks: dev migration history matches the repository (12 of 12); non-example.com emails are only Dillon plus his three sample test inboxes; secret scan of all history clean; dev already has a 0.1.0 release row.
- Page checks on localhost:3003 as Sample Test Chair: no sideways scroll at 375 px, skip link, visible focus, named controls, buttons 44 px; reduced motion by code check; signed-out visitors redirected to sign-in. No new findings.
- Package drafted: docs/phase-1-review.md (pending items marked: preview link, footer check, release row, preview isolation checks with Dillon signing in).
- Dev server for this worktree on port 3003 (PowerShell background).
- Merged and pushed with Dillon's OK: GitHub main e04052d..3d3f186 (ls-remote verified); main checkout fast-forwarded. 0.2.0 release row added to dev (build 3d3f186); Releases page shows it Current.
- Vercel deployment not yet checked: the browser pane is not signed in to Vercel or GitHub.

- Preview https://caswj-portal.vercel.app checked: footer "Version 0.2.0 (3d3f186, production)" ("production" is Vercel's word for main); Vercel protection on; signed-out visitors go to Sign in; isolation passed as Sample Test Chair (WJS) and Sample Test WJYT Volunteer (WJYT), including direct links and page data; suspended Dillon Workman (test) refused on the next page load. Task 8 done; package docs/phase-1-review.md complete.
- Dev state: Dillon Workman (test) WJS membership was suspended for the check; Dillon to reactivate it. 0.2.0 release row in dev. Dillon reactivated it; verified read-only.
- With Dillon's OK, merged claude/loading-feedback-principles (docs moved into the repo, backlog to GitHub Issues). Before merging, the repo copies were brought up to date from the Shared Drive (it had moved on for the decision log, handoff, phase plan, data dictionary, permissions matrix, and Task 6 to 8 criteria) and phase-1-review.md was added; CLAUDE.md combines the branch's "Where things live" with the three-checkpoint approvals. The Shared Drive docs were moved to an archive subfolder with a pointer note.

- Decisions with Dillon (walked through after the docs move): every Open permission cell answered (staff and AO leaders do not manage people in Phase 1; staff see every organization read-only, not built; board reviewers see nothing yet; feedback stays with administrators; no fresh-code step in Phase 1). Task 5c decisions answered and the task deferred to the email phase. All five proposed style groups approved as built and marked in app/globals.css. Next step chosen: finish Phase 1 loose ends before production or Phase 2.
- Not done: GitHub issue #2 (inputs needed) should gain the signing links (code of conduct, conflict of interest, background check consent); gh is not installed and the browser pane is not signed in to GitHub.

## Next (start here in a new session)

1. Phase 1 loose ends, chosen by Dillon 2026-11-05: Task 9, CASWJ staff read-only access across organizations (write criteria first; needs a migration).
2. Inputs from Dillon (GitHub issue #2): logo files, Privacy and Terms text, font licenses, annual report template, prototype access, and the signing links for Task 5c.
3. Then decide production setup or Phase 2 (each its own criteria and approval).
4. Task 5c is decided and deferred to the email phase.

## 2026-11-05, session 7 (Task 9)

- Task 9 criteria approved as proposed (docs/tasks/task-9-criteria.md). Built: migration 20261105000005_staff_read_all.sql adds orgs.read_all (counts only through a CASWJ membership), widens the three read keys for holders, and gives it to CASWJ staff. Page wording for staff on People, Contacts, Imports. Version 0.3.0.
- Verified: 129 database and 35 app tests, typecheck, build. Migration applied to caswj-portal-dev with Dillon's OK; dry run showed only that migration; 13 of 13 match.
- Browser checks passed as administrator, Sample Test Chair, and Dillon Workman (test) with CASWJ staff, including the suspend check (results in the criteria doc).
- Dev state: Dillon Workman (test) has a CASWJ staff membership in CASWJ, currently suspended (Dillon to choose: reactivate, end, or leave). The dev CASWJ staff role description still reads "Proposed. Permissions open." (the seed now says "Reads every organization, no changes"); edit on the Roles page if wanted.

## Next (start here in a new session)

1. Phase 2 approved 2026-11-05 (docs/phases/phase-2-plan.md). Task 2.0 waits on the annual report template and VolunTime access; Task 2.1 (reporting periods) can start first, criteria first.
2. Inputs from Dillon (GitHub issue #2): logo files, Privacy and Terms text, font licenses, annual report template, prototype access, and the signing links for Task 5c.
3. Production setup comes later as its own task (proposed in the Phase 2 plan, decision 1).
4. Task 5c is decided and deferred to the email phase.

## 2026-11-05, session 7 continued (Phase 2 plan, Task 2.0, Task 10)

- Phase 2 approved (docs/phases/phase-2-plan.md); CASWJ staff can enter data, AO leaders and administrators submit.
- Task 2.0 approved and started: Dillon's Drive folder mapped in docs/phase-2-inputs.md (no real values). Answered: 45-day lead time; Wix traffic and unique visitors to start; prototype code read (an event and milestone manager, not volunteer hours); Dillon checks the service account key. 18 questions still open. Security: the Drive "API Info" doc holds live-looking Wix, Mailchimp, and Google keys in plain text; rotation recommended.
- Task 10 (official logo files) approved, built, browser-checked; version 0.4.0 pushed (main ce5a331), release row in dev.
- Task 2.0 done: all questions answered (docs/phase-2-inputs.md); 2.7 uses Clockify.
- Task 2.1 (reporting periods) approved, built (migration 20261105000006 applied to dev and verified), browser-checked as administrator and as Dillon Workman (test); version 0.5.0. Dev holds 2026 and FY 2026-2027 (added with Dillon's OK).

- Version 0.5.0 pushed (main bd1566a), release row in dev.
- Task 2.2 (metric catalog) approved, built (migration 20261105000007 with the 36-metric starting list applied to dev and verified), browser-checked as administrator; version 0.6.0. 8 metrics are Open until Dillon confirms them.

## Next (start here in a new session)

1. Dillon: add the WJS and WJYT seasons on the Reporting periods page (or send the dates); confirm the 8 Open metrics when convenient (rehearsal definitions, in-kind rate source, contributed and self-generated revenue, venue list). Next task: 2.3 (data entry with autosave) criteria.
2. Dillon actions from Task 2.0: rotate the Wix, Mailchimp, and Google keys in the Drive "API Info" doc; change the 30-day question in the annual report template to 45 days; share VolunTime code or confirm it is retired; add the "Volunteer leader survey" onboarding item (Items and groups screen); send one Wix report export or screenshot; send the missing templates if they exist (Rehearsal Participation, Event and Activity Locations, Annual Report Instructions, Reporting Definitions and Guidance); KPI MASTER formulas when convenient.
3. Still from Dillon (GitHub issue #2): Privacy and Terms text, font licenses, signing links for Task 5c. Logo files received 2026-11-05.

## 2026-11-06, session 7 continued (Task 2.3)

- Task 2.3 (data entry with autosave) approved, built (migration 20261106000001 applied to dev and verified), browser-checked as administrator, including two tabs, a failing and a slow network, keyboard only, and 375 px; version 0.7.0. Results in docs/tasks/task-2-3-criteria.md.
- Dev holds made-up sample numbers for WJS 2026 and FY 2026-2027.

## Next (start here in a new session)

1. Task 2.4 (events and rehearsals) criteria, which adds per-event numbers to the same entry screen.
2. Dillon: review the proposed report entry styles; add the WJS and WJYT seasons; confirm the 8 Open metrics.
3. Dillon actions from Task 2.0 and GitHub issue #2 are unchanged (see the session 7 notes above).

## 2026-11-06, session 7 continued (Task 2.4)

- Task 2.4 (events and rehearsals) approved, built (migration 20261106000002 applied to dev and verified), browser-checked as administrator; version 0.8.0. Results in docs/tasks/task-2-4-criteria.md.
- Dev holds made-up sample venues, a production, an event, and a rehearsal for WJS 2026. The WJS 2026 report is reopened.
- The browser-pane preview server cannot reach Supabase ("fetch failed"); run the dev server from a normal shell, as in Task 5b.
- For the backlog (Dillon, 2026-11-06; not opened as an issue yet because the GitHub command line is not installed in this session): an annual report completion thermometer for each organization on the home page, and live, important-update, and notification items shown on the dashboard. Not approved; labels `later`. Relates to 2.8 (draft annual summary) and Phase 3 (notifications).

## 2026-11-06, session 7 continued (Task 2.4b)

- Jordan River Chamber Orchestra recorded as its own AO (not added to the portal yet, Dillon: not yet).
- Task 2.4b (enrollment counts) approved, built (migration 20261106000003 applied to dev and verified), browser-checked as administrator with a made-up export; version 0.9.0. Results in docs/tasks/task-2-4b-criteria.md. Two display bugs found and fixed during the check.
- Dillon prefers that emails be read so lists can go to Mailchimp later. 2.4b reads them on the device only to count repeats; keeping emails for mailing lists is a later task (decision 14).
- Dev holds made-up enrollment counts for WJS 2026. The WJS 2026 report is reopened.

## Next (start here in a new session)

1. Open backlog issues (the GitHub command line was not available in session 7): (a) annual report completion thermometer per organization on the home page, and live, important-update, and notification items on the dashboard (Dillon, 2026-11-06; later); (b) keeping enrollment emails for Mailchimp lists, adults only, honoring opt-ins, after retention rules are approved (Task 2.4b decision 14; later); (c) CSV import of events, if the pilots ask (Task 2.4 decision 2; later).
2. Task 2.5 (goals and comparisons) criteria.
3. Dillon: review the proposed event and rehearsal styles (on https://caswj-portal.vercel.app, Reporting, WJS 2026); supply each venue's address and usual capacity (names added to dev 2026-11-06).

Added to dev after the 0.9.0 push (2026-11-06): Jordan River Chamber Orchestra (AO, short name JRCO) and Dillon's six venues by name. Sample Hall A (sample) stays because the sample event uses it.

## 2026-11-06, Task 2.5 criteria

- Drafted docs/tasks/task-2-5-criteria.md (goals and comparisons): 30 criteria, 15 decisions. Awaiting Dillon's approval (Checkpoint 1). No code, no migration.
- Criteria approved by Dillon 2026-11-06 with every decision answered (last year's goal and result shown; yearly website figures; no comparison across a definition change; metrics added later get a "How the number gets into the portal" setting). Next: build Task 2.5, then Checkpoint 2 (dev dry run and apply).
- GitHub command line installed and signed in as caswj-admin by Dillon (2026-11-06); later sessions on this laptop can use it (in Git Bash: "/c/Program Files/GitHub CLI/gh.exe" if gh is not on the path yet). Backlog issues opened: #12 home page completion thermometer and dashboard updates; #13 keeping enrollment emails for Mailchimp (adults only); #14 CSV import of events; #15 customizable dashboards by business area (all labeled later; #15 also design). This closes Next item 1 above.
- Reviewed every earlier session for follow-ups Dillon asked for: issue #2 (inputs needed) brought up to date (logo files and permission answers ticked; seasons, Open metrics, venue addresses, Wix export, missing templates, 45-day template fix, survey item, Task 5c signing links added); new #16 (rotate the keys in the Drive API Info doc) and #17 (open design choices and style reviews). Every earlier session's branch is on main or in this branch; their worktrees held only generated files (AGENTS.md, launch.json).

## 2026-11-06, Task 2.5 built

- Task 2.5 (goals and comparisons) built: migration 20261106000004 applied to dev and verified (dry run showed only it); browser-checked as administrator; version 0.10.0. Results in docs/tasks/task-2-5-criteria.md. 194 database and 65 app tests, typecheck, and build pass.
- Dev now has calendar year 2025, one sample 2025 WJS event, and four sample goals. The WJS 2026 report is reopened.
- New styles (totals table columns, chart cards, change rows, goal meters) approved by Dillon 2026-11-06.
- Next: Checkpoint 3 (merge and push), then the 0.10.0 release row in dev. Then Task 2.6 (financial spreadsheet inputs) criteria in a new session.

## 2026-11-06, Task 2.6 criteria

- Drafted docs/tasks/task-2-6-criteria.md (financial spreadsheet inputs): 36 criteria, 15 decisions. Awaiting Dillon's approval (Checkpoint 1). No code, no migration.
- Needed from Dillon before building: who in each AO sees finance figures (decision 1), who imports (decision 2), and a sample of the Budget Template tab and the City Report Calculations category list (decision 3).
- Dillon answered decisions 1, 2, 4, 5, 7, 8 (2026-11-06): finance figures for administrators, AO leaders, CASWJ staff, and the AO's current Treasurer; administrators import; the Board approves budgets annually; variance is Actual minus Projected; funding request stays typed; in-kind and volunteer hours settled later. Negative amounts: not sure yet. Still waiting: sample sheet layout and approval of the rest. Suggested backlog item: a later QuickBooks connection for statements of activity and budget versus actuals (not opened yet).
- Budget Template and City Report Calculations read from the "CASWJ Portal Phase 2" Drive folder with Dillon's OK (labels only, no amounts). Criteria updated with the real layout (seven side-by-side blocks, one notes block, in-kind in one column, city categories that change by year) and three new decisions: which blocks make the AO total (16), the Draft starting city mapping (17), and in-kind columns (18).
- Dillon 2026-11-06: the AO budget is the General Operating columns only (event blocks are planning tools, not imported); CASWJ Funding is the allocation CASWJ approves. Still waiting: decision 9 (negative amounts), decision 18 (in-kind columns), and approval of the rest.
- Dillon 2026-11-06: he will design the grant budget categories later, so the city grant mapping and city report view are out of 2.6 (backlog issue #18, labeled later). The line list stays.
- Task 2.6 criteria approved by Dillon 2026-11-06 (Checkpoint 1). Next: build Task 2.6, then Checkpoint 2 (dev dry run and apply). Backlog: QuickBooks connection idea opened as issue #19 (labeled later).

## 2026-11-06, Task 2.7 criteria

- Dillon: gather decisions for several tasks first, then build them together.
- Drafted docs/tasks/task-2-7-criteria.md (volunteer hours from the Volunteer Log or a Clockify export). Read the Volunteer Hours template and the Clockify Import heading row from Drive (headings and lists only). Dillon answered decisions 1 to 8: either file; adult names and emails kept; administrators import; dollar value later; youth stored as "Youth 1", "Youth 2" with names dropped on the device; names seen by administrators, CASWJ staff, and AO leaders; a newer file replaces the year; Clockify organization from the tag. Then 13 (Youth tag, as proposed) and 14 (Clockify tags carry organization, category, and Youth). Open: 9 to 12.
- Drafted docs/tasks/task-2-8-criteria.md (draft annual summary). Dillon: same readers as the reports; both a single-organization and a combined CASWJ view.
- Tasks 2.7 and 2.8 criteria approved by Dillon 2026-11-06 (Checkpoint 1). Board reviewers get the combined view (finance totals included). Next: 2.9 (pilot review release) and production setup criteria, then build 2.6 to 2.8 together.
- Task 2.9 criteria approved (dev preview, sample data, Dillon only; batch ships as 0.11.0). Production setup drafted (docs/tasks/task-prod-setup-criteria.md): free plans, monthly manual export, Gmail for codes, agent drafts retention rules and Privacy and Terms for review; decisions 4 and 7 still proposed, criteria not yet approved.
- Retention rules drafted and answered by Dillon (docs/retention-rules.md); final approval waits for an adviser review (accountant or attorney), before any real record. Next: Privacy and Terms draft (production setup decision 6), production setup decisions 4 and 7, then build 2.6 to 2.8 together.
- Privacy and Terms drafted (docs/privacy-terms-draft.md): legal name Cultural Arts Society of West Jordan, contact portal@wjarts.org, changes on the page only, Dillon approves it himself. Open: which records must be kept despite a removal request, liability wording, governing law, effective date (proposed: production launch day). Pages keep their placeholder until approved.
- Privacy and Terms approved as drafted by Dillon; the text goes into the portal pages in the next build (2.6 to 2.8 batch). GitHub issue #2 item "Privacy and Terms text" can be ticked when it ships.
- Production setup criteria approved (decisions 4 and 7 as proposed). Every Phase 2 task's criteria is now approved. Next: build 2.6 to 2.8 together (one dev dry run and apply, one push as 0.11.0, with the Privacy and Terms text), then 2.9 review; production setup after that, with Dillon doing each account step.

## 2026-11-06, Tasks 2.6 to 2.8 built (version 0.11.0)

- Built Budgets (2.6), Volunteer hours (2.7), and the Annual summary with the combined CASWJ view (2.8), plus the approved Privacy and Terms text. Migrations 20261106000005 to 000007 applied to dev with Dillon's OK (dry run showed only those three; verified read-only: 22 of 22 migrations match, 0 tables without row-level security, new keys only on AO leader, CASWJ staff, and Board reviewer).
- 214 database and 81 app tests, typecheck, and build pass. Browser-checked as administrator; results and what was not checked are in each task's criteria doc.
- Dev now holds a sample WJS FY 2026-2027 budget (approved, sample date) and a sample 2026 Clockify import (WJYT and WJS, example.com, two "Youth N" volunteers).
- The worktree needs .env.local (copied from the main checkout, git-ignored) and supabase/.temp (the project link) to run against dev.
- Next: Checkpoint 3 (merge and push as 0.11.0, then the release row in dev), then Task 2.9 (pilot review package). Styles to review: draft label, print layout, policy pages. Retention rules still wait for the adviser review.
- Checkpoint 3 (Dillon's OK): merged and pushed to main as 0.11.0 (main 21ee434, fast-forward); release row 0.11.0 added in dev. The Task 2.5 handoff commit 7899e9f (branch claude/zen-hofstadter-e60383) is still not on main; it only records that 2.5 shipped.
- Next: Task 2.9 (pilot review package on the dev preview). Retention rules wait for the adviser review.

## 2026-11-06, Task 2.9 review package

- Wrote docs/phase-2-review.md: preview link (footer shows 0.11.0, 21ee434), change summary, walkthrough, verification (214 database and 81 app tests; 22 of 22 migrations; 0 tables without row-level security; signed-out visitors reach only sign-in, Privacy, and Terms; dev holds only sample records plus Dillon's own and test inboxes; secret scan clean), limitations, rollback plan.
- Pending: isolation checks on the deployed preview with sample sign-ins (Dillon signs in; never enter codes), and Dillon's review.
- 2026-11-07: sample sign-in checks on the deployed preview passed (Sample Test Chair, Sample Test WJYT Volunteer, Dillon Workman (test)); recorded in docs/phase-2-review.md section 8. Board reviewer and Treasurer views covered by database tests only.
- 2026-11-07: Dillon approved the 0.11.0 styles. Volunteer dollar value comes from another app (proposed: Clockify Billable Amount, to confirm); negative budget amounts still open.
- 2026-11-07: Phase 3 plan drafted (docs/phases/phase-3-plan.md); Dillon: not approved yet, but answered reminders (in the portal), approvals (CASWJ administrators), and week 1 (the week containing Jan 1).
- 2026-11-07: wrote docs/production-setup-guide.md (documents only; nothing set up). Found while writing it: production has no seed, so it needs a one-time start script (organizations, roles with keys, Dillon's admin record, periods) that Dillon approves before it runs (Part E).
- 2026-11-07: production start answers recorded in the guide (all nine AOs, 2025 and 2026 plus three fiscal years, drop "Proposed"). Volunteer dollar value comes from VolunTime; waiting for a sample export.
- 2026-11-07: VolunTime is not finished; the volunteer dollar value task waits until it is (backlog issue #20, labeled later).
- 2026-11-10: retention rules approved by Dillon (7-year standard; no adviser review), so production setup can start when Dillon is ready (docs/production-setup-guide.md). Privacy page wording updated to match. Negative budget amounts: not allowed.
- 2026-11-10: Dillon's walkthrough: good, three changes built as 0.11.1 (not pushed yet): menu stays in view plus Back to top; Back to the portal on Privacy and Terms; budget columns Proposed and Projected only. Phase 3 waits; annual and monthly reporting are the priority.
- 2026-11-10: 0.11.1 pushed (main 15768e2), release row added in dev. Drafted docs/phases/phase-4-plan.md (annual review plus monthly check-in), awaiting Dillon's approval and decisions.
- 2026-11-10: design phase started: docs/annual-report-design-proposal.html (cover with the brand gradient and white wordmark, attention and written-answer markers, Wellness and Impact tags, score cards, rubric bands and scoring, status line, section outline, thank-you close). Added to the Phase 4 plan as 4.0b. Awaiting Dillon's review. Note from the template: the rubric has 9 Wellness and 9 Impact criteria (totals out of 90), weights 40% and 60%.
- 2026-11-10: design proposal revision 2 from Dillon's comments; Phase 4 plan decisions 10 to 12 added (section approval by the chair, scoring variety note, design). Overall score fixed at 40% Wellness and 60% Impact.
- 2026-11-10: Dillon approved the annual report design (revision 7); recorded in brand.md, the decision log, and the Phase 4 plan (task 4.0b). Next: Dillon's OK on the Phase 4 plan, then criteria for 4.0 and 4.1 (monthly check-in).
- 2026-11-10: photo uploads added to the design (monthly and annual), photographer name required; photo rules for people and youth, storage, and retention are open (Phase 4 plan decision 16).
- 2026-11-10: Phase 4 approved (CLAUDE.md and handoff updated). Next: Task 4.1 monthly check-in criteria.
- 2026-11-10: Task 4.1 criteria approved. Per the decisions-first approach, next: 4.2 (narrative questions) and 4.3 (certification and submit) criteria, then build 4.1 to 4.3 together.
- 2026-11-10: Dillon sent a screen recording about side menus to apply portal-wide (later). Not viewed yet (no video tool); noted in docs/ui-ux-principles.md as pending.
- 2026-11-10 (update): the side menu recording was read after all, using the ffmpeg in CapCut's app folder (AppData/Local/CapCut/Apps/8.7.0.3685/ffmpeg.exe) to pull frames. Principle "push, don't cover" recorded in docs/ui-ux-principles.md Part 5, applied to the report's section menu; the phone menu follows in the next layout build.
- 2026-11-10: Tasks 4.2 and 4.3 criteria approved. 4.1 to 4.3 are ready to build together (one dev checkpoint, one push).
- 2026-11-10: Tasks 4.4 to 4.6 criteria approved. Every Phase 4 task (4.0b design, 4.1 to 4.6) now has approved criteria; 4.7 (review release) follows the build. Ready to build Phase 4 in batches.
- 2026-11-10: phase review: Phase 3 approved (after 4), Phase 5 approved (after 3), Phase 6 approved (after 5), Phase 7 drafted, not approved yet. Build order: Phase 4 (4.1 to 4.3, then 4.4 to 4.6), then 3, 5, 6. Plans in docs/phases/phase-3-plan.md to docs/phases/phase-7-plan.md.

## 2026-11-10 (late): Phase 3 criteria in progress

- Drafted docs/tasks/task-3-1-criteria.md (week scheduling) and docs/tasks/task-3-2-criteria.md (event workspace). Dillon answered: religious holidays (Easter, Christmas Eve and Day, General Conference, plus admin additions); contributors edit contacts, docs, notes only; event contacts also go in the Contacts list; venues sometimes unavailable, so suggestions need a fallback (criterion 9a added, needs Dillon's review).
- Still open for 3.1: who accepts suggestions (proposed AO leaders, staff for CASWJ events, admins), same weekday, holiday entry, school breaks, venue conflicts flagged not blocked. 3.2: owner, Confirmed rule, rehearsals, CASWJ events.
- Next: confirm the venue fallback and remaining decisions, approve 3.1 and 3.2, then draft 3.3 onward. Local doc commits are unpushed (push with the next approved push).

## 2026-11-10 (later): Phase 3 criteria approved (3.1, 3.2, 3.4 to 3.8)

- Dillon approved the criteria for 3.1 (week scheduling), 3.2 (event workspace), and 3.4 to 3.8 (permits and purchases, My tasks, closeout, calendar, pilot). Answers are written into each docs/tasks/task-3-N-criteria.md and the decision log.
- Changes from the proposals: CASWJ staff and administrators (not AO leaders) accept next year's suggestions; AO leaders can also enter school breaks; events have several co-owners; Board reviewers can read lessons learned.
- Task 3.3 (templates and milestones) stays a draft: Dillon will build templates later with the groups, in a template creator modeled on his Cue Command production builder (in the cloud in Claude Code; he will share it), with an import from it. Whether milestones sit on the production or each night is decided then. The Event Submission Google Form retires at portal launch; a portal submission comes after the annual reports launch.
- Logged issue #21 (procedure library: searchable how-to catalog, later).
- Dillon said the annual reports need to launch this week. Phase 4 build is the priority.
- Next: build Phase 4 (4.1 to 4.3 first). Phase 3 build follows; 3.3 needs the Cue Command builder. Doc commits on branch claude/confident-lehmann-3c5bfe are not pushed.
- Update: Dillon shared his Cue Command production planner export; Task 3.3 rewritten from it and approved (summary in docs/inputs/cue-command-planner.md; templates not imported). Every Phase 3 task, 3.1 to 3.8, now has approved criteria. Productions get one workspace (3.2 criterion 1 adjusted).

## 2026-11-10 (evening): Tasks 4.1 to 4.3 built on dev

- Built the Monthly check-in (/checkins), Annual report (/annual), and Report years (/annual/years, administrators) pages, photos for both, and check-in reminders on Home. Migrations 20261110000001 and 000002 applied to dev with Dillon's OK (dry run showed only those two; 24 of 24 match).
- 239 database and 89 app tests, typecheck, and build pass. Browser-checked as administrator; results and what was not checked are in docs/tasks/task-4-1-criteria.md to docs/tasks/task-4-3-criteria.md.
- Dev now holds sample 2026 report dates (Opens Nov 10, 2026; Deadline Feb 14, 2027), a sample WJS answer and photo, and a sample WJS October check-in (submitted and reopened). Dillon sets the real dates on Report years.
- The browser pane's own preview server could not reach Supabase (sign-in codes failed with "fetch failed"); a dev server started from a shell on port 3001 worked.
- Open for Dillon: whether compliance read from the onboarding checklists is enough, or the separate CASWJ-wide compliance list is still needed; a non-administrator view check (sample sign-in).
- Next: Checkpoint 3 (merge to main and push, version 0.12.0, release row), then Tasks 4.4 to 4.6. Backlog issues opened today: #21 procedure library, #22 View as a role.
- Checkpoint 3 (Dillon's OK, 2026-11-10): merged with main (2 handoff-only commits) and pushed as 0.12.0 (main 4b7e2f3); Vercel build succeeded; release row 0.12.0 added in dev. Includes Tasks 4.1 to 4.3, the Phase 3 criteria docs, and the menu work after the browser check: collapsible main menu (flame badge and icons, edge button, remembered per device), the section menu lightens and fades the page instead of pushing, the collapsed main menu fades the rest of the app.
- Not checked yet: phone width and keyboard-only for the menu changes; a non-administrator view (sample sign-in). Dev holds sample 2026 report dates; Dillon sets the real ones on Report years.
- Next: Tasks 4.4 to 4.6 (staff review, board review and scoring, finalize and PDF).

## 2026-11-10 (night): Tasks 4.4 to 4.6 built on dev

- Applied migration 20261111000001_review_board_final.sql to dev with Dillon's OK (dry run showed only that file; 25 of 25 match).
- Built Staff review (/review), comment threads on the annual report, Board review (/board) with the scoring panel, Board results (/board/results), the presentation view (/board/present), Finalize and Amend, the final report page (/annual/final), and the server-made PDF (added @react-pdf/renderer). New menu items: Staff review and Board review.
- 246 database and 97 app tests, typecheck, and build pass. Browser-checked as administrator on dev; details and what was not checked are in docs/tasks/task-4-4-criteria.md to docs/tasks/task-4-6-criteria.md.
- Dev sample data added through the screens: WJS 2026 report filled with "dev sample data" answers, approved, submitted, marked ready; one resolved staff comment with a reply; the 2026 board window November 10 to 20, meeting November 21, finalized date November 10; the ED's sample scores and recommendation for WJS; feedback and 90%; final versions 1 and 2 with PDFs. Dillon sets the real dates on Report years.
- Open for Dillon: look at a final PDF by eye and print one (not viewable here); a non-administrator check (AO member replying, board member scoring) with a sample sign-in.
- Checkpoint 3 (Dillon's OK, 2026-11-10): pushed to main as 0.13.0 (main e32a4be, fast-forward); Vercel build succeeded; release row 0.13.0 added in dev. The working branch claude/confident-lehmann-3c5bfe was also pushed to GitHub.
- Next: Dillon looks at a final PDF and prints one; a non-administrator check with a sample sign-in; Dillon sets the real 2026 board and finalized dates on Report years.

## 2026-11-10 (late night): View as built on dev

- Dillon approved the View as criteria (docs/tasks/task-view-as-criteria.md, issue #22) and the migration (Checkpoint 2). Applied 20261111000002_view_as.sql to dev (26 of 26 match) and set environment = development on dev only.
- Built the View as page (/view-as, from Roles), the person-page button, the banner with Stop viewing, the end at sign-out, and the read-only message. 254 database and 97 app tests, typecheck, and build pass. Browser-checked as administrator (results in the criteria doc).
- Dev sample data: one sample feedback message sent by the stand-in "Preview: AO leader (Chair) in WJS (by Dillon Workman)", and two finished views in the history.
- Production needs nothing set: without the environment setting it is read only.
- Rule for later migrations: every new table needs the zz_view_as_guard trigger (a test checks).
- Checkpoint 3 (Dillon's OK, 2026-11-10): pushed to main as 0.14.0 (main 0ad9eb0, fast-forward); Vercel build succeeded; release row 0.14.0 added in dev.
- PDF fixes done (2026-11-10, after 0.14.0): page numbers on every page, titles kept with answers, budget question 1 as "See Budgets in the portal" (Dillon's choice), "1 volunteer". Sample final version 4 on dev shows them. Not pushed.
- Checkpoint 3 (Dillon's OK, 2026-11-10): pushed to main as 0.14.1 (main a996a14, fast-forward); Vercel build succeeded; release row 0.14.1 added in dev.
- Dev 2026 board review, board meeting, and finalized dates cleared at Dillon's request (sample dates removed); Opens November 10, 2026 and Deadline February 14, 2027 remain from the earlier sample.
- Help (portal guides) built: docs/tasks/task-help-criteria.md approved; seven guides in docs/guide/, screenshots in public/guide-images/, Help pages and "Help for this page". New rule in CLAUDE.md: offer a guide update at every push, not automatic. On PR (branch claude/confident-lehmann-3c5bfe), not merged.
- Checkpoint 3 (Dillon's OK, 2026-11-10): Help shipped as 0.15.0 (main fda384c, fast-forward; PR #24 merged); Vercel build succeeded; release row 0.15.0 added in dev. Guides are current for 0.15.0 (no guide update needed).
- Next: start a fresh session for the next task. Open: close issue #22 once Dillon has tried View as; Dillon sets the real 2026 dates when known; Help not yet checked at 375 px, keyboard only, or through View as for other roles.

## 2026-11-11: Production live on portal.wjarts.org

- Production is set up and verified (details in docs/production-setup-guide.md, "What was actually done"). Database: the former CASWJ Web Software Tools Supabase project, renamed caswj-portal-prod (free plan allows two projects); the agenda builder's tables and files stay in it and keep working. Vercel project caswj-portal-prod serves portal.wjarts.org; footer reads "Version 0.15.0 (53d5bbd, production)".
- Run on production with Dillon's OK: legacy move, all 26 migrations (dry run showed only those), agenda access restore, and the one-time start script (CASWJ and nine AOs by full name, five roles, Dillon as System administrator, five reporting periods, 2026 dates: opens Nov 16, 2026; deadline Jan 31, 2027 11:59 pm; board review Feb 6 to 27; meeting Feb 13; finalized Feb 28). 28 questions and 18 rubric criteria come from the migrations.
- Dillon signed in on production (codes set to 6 digits). Only person: Dillon.
- Opened issue #25 (agenda builder into the portal, with access rules; its tables are open to anyone with the public key until then).
- Next: invitations for AO Chairs and Vice Chairs (Dillon sends a list; agent prepares a script for approval; agent drafts the welcome email, Dillon sends it). Then: the first manual database export (guide step 16); Privacy and Terms effective date and version 1.0.0 (needs a push); rotate the old dev keys (#16). Branch commits not pushed.

## 2026-11-11: Design review and fixes (branch claude/beautiful-leakey-4de7a2)

- Reviewed every menu page on production (0.16.0) plus sub-pages, at desktop and 375 px. Findings in docs/design-review-2026-11.md, ranked, with a top 10.
- Dillon asked mid-review to apply the fixes, use the approved report and chart styles on report views, and add prominent headings for the other numbers tracked on the annual report. Done on the branch: fewer-cards CSS rule, Home, tables, Annual summary redesign, annual report "Numbers tracked" section (components/TrackedNumbers.tsx), wording, 404.
- Verified: typecheck, 102 app tests; browser check on dev (localhost:3003) of Home, Annual summary (one org and combined, desktop and phone), annual report, Reporting form. No database changes.
- Later the same day (Dillon): frozen first column in every standard table on wider screens, rows as cards on phones (components/TableCardLabels.tsx copies the column names onto cells); Budgets sheet link (migration 20261112000003, applied to dev with Dillon's OK; 269 database tests pass; save, show, and clear checked in the browser on dev with a sample link, then cleared). Production needs the migration at ship time.
- Then: Budgets sheet link shown as the approved document link cards (doc-link, from the annual report design); administrators work outside the annual report dates until a final report exists (migration 20261112000004, applied to dev with Dillon's OK; 268 database tests pass; checked on dev: JRCO editable before Opens with the administrator note, WJS read-only with its final report). Production needs migrations 20261112000003 and 000004 at ship time.
- Checkpoint 3 (Dillon's OK, 2026-11-11): shipped as 0.17.0 (fast-forward of main). Production database: migrations 20261112000003 and 000004 applied with Dillon's OK (dry run showed only those two, no seeds or roles). Verified read-only: 30 of 30 match; budget_sheet_links has row-level security, its read policy, audit and View-as triggers, no direct writes; administrator date rule present. Help guides updated for 0.17.0 with Dillon's OK (Budgets sheet cards, administrator report dates, tables, Numbers tracked; Home, Staff review, annual report, and Board results screenshots retaken on dev); also fixed a stray heading-rule mark beside the frozen column on Board results. Checkpoint 3 (Dillon's OK): shipped as 0.17.1 (fast-forward of main); no migration.
- Next: Dillon's ship approval (merge and push); the open Low and Medium items in the review doc; the production data items (duplicate Dillon record, double spaces in three names) for the production setup session; the Contacts "sample" wording question.

## 2026-11-11: Feedback handoff to development (Task 7b, branch claude/task-7b-feedback-handoff-criteria)

- Dillon asked how an administrator starts development work from the Feedback page. Found: there is no step; feedback stays in the database and "In backlog" is a label only.
- Drafted docs/tasks/task-7b-criteria.md (Copy for developer, recorded issue number, routine in docs/backlog.md; 6 decisions). Dillon approved it as proposed.
- Found while building: the local main was out of date (0.11.1); main on GitHub was at 0.17.1. Rebased the branch onto it; the migration was renamed to 20261112000005_feedback_issue_number.sql (20261111000001 was taken). Version 0.18.0.
- Built: Copy for developer and the GitHub issue number field, link, and filter on Feedback (app/(portal)/feedback/Handoff.tsx, lib/feedback.ts); routine in docs/backlog.md; data dictionary and permissions matrix updated. Decision 6 backlogged as issue #29. Styles marked proposed.
- Verified: 273 database (5 new) and 109 app (7 new) tests, typecheck, and build pass. Not browser-checked yet: the page reads issue_number, so it needs the migration on dev first.
- Next: Checkpoint 2 (dev dry run and apply of 20261112000005 only), then the browser check, then Checkpoint 3 (merge, push, production migration with its own dry run; offer to update the Help guide's Feedback section in docs/guide/administrators.md).
- Checkpoint 2 (Dillon's OK): migration 20261112000005 applied to caswj-portal-dev after a dry run that showed only it; verified read-only (31 of 31). Browser-checked on localhost:3004 (3003 was in use; the browser pane's preview server could not reach Supabase, so the server was started from the shell). Results in docs/tasks/task-7b-criteria.md. Fixed: handoff dates now in Utah time.
- Next: Checkpoint 3 (merge and push as 0.18.0; production migration 20261112000005 with its own dry run; offer to update the Help guide's Feedback section). Styles for the handoff area are proposed, for Dillon's review.
- Checkpoint 3 (Dillon's OK, 2026-11-11): shipped as 0.18.0 (main b2467f0, fast-forward); Vercel builds for caswj-portal and caswj-portal-prod succeeded. Production database: migration 20261112000005 applied after a dry run that showed only it (no seeds or roles); verified read-only: 31 of 31 match, issue_number with its check, set_feedback_issue callable by signed-in users only, audit and View-as triggers on feedback. CLI link set back to dev (msdpoxepbemcoatxfydo) afterwards. Release row 0.18.0 added in dev (production has no release rows, as before).
- Help guides: offered at this checkpoint; Dillon chose to update (next line).
- Not done: a real clipboard paste by Dillon; review of the proposed handoff styles.
- Help guide updated with Dillon's OK: docs/guide/administrators.md version 1.2, reviewed for 0.18.0 (Copy for developer, GitHub issue number and filter). No new screenshots. Guides are current for 0.18.0.
- Dillon pasted a real handoff from production (FB-a0390574), confirming Copy for developer. Fixed the doubled "Part of the page" label (handoff line now "Element:"); on local branch claude/handoff-element-label, not pushed.
- FB-a0390574 (variable seating charts): Dillon chose "needed sooner". Drafted docs/tasks/task-2-4c-criteria.md (venue setups, 7 decisions). Not approved; nothing built. Suggested note to the sender when it is set to In review: "Planned as venue setups (several seating layouts per venue)."
- Task 2.4c approved as proposed and built on branch claude/handoff-element-label (with the Element label fix): migration 20261112000006 (not applied), Venues setups, Setup choice on events, 8 database and 3 app tests; all 281 database and 113 app tests, typecheck, and build pass. Version 0.19.0. Next: Checkpoint 2 (dev dry run and apply), browser check, Checkpoint 3 (push, production migration, Help guide offer).
- Checkpoint 2 (Dillon's OK): migration 20261112000006 applied to caswj-portal-dev after a dry run that showed only it; verified read-only (32 of 32). Browser-checked on localhost:3004; results in docs/tasks/task-2-4c-criteria.md. Dev now holds two sample setups on Sample Hall A; the sample event was removed with a reason.
- Next: Checkpoint 3 (push 0.19.0 with the Element label fix; production migration 20261112000006 with its own dry run; offer Help guide updates for Venues and events). Then set FB-a0390574 on production to In review or Closed with a note, and record its outcome.
- Checkpoint 3 (Dillon's OK, 2026-11-11): shipped as 0.19.0 (main f24a4d1, fast-forward; includes the Element label fix); Vercel builds for caswj-portal and caswj-portal-prod succeeded. Production database: migration 20261112000006 applied after a dry run that showed only it (no seeds or roles); verified read-only: 32 of 32 match, venue_setups with row-level security, three policies, audit, touch, and View-as triggers; both program_items setup constraints; one version each of add_program_item and update_program_item; 0 setups. CLI link set back to dev. Release row 0.19.0 added in dev.
- Help guides out of date for 0.19.0 (Dillon declined the update 2026-11-11; update at a later checkpoint): docs/guide/administrators.md "Imports, periods, venues, and metrics" step 3 (Venues: setups) and docs/guide/ao-members.md step 3 (adding an event: the Setup choice).
- Still to do on production: set FB-a0390574 to Closed (or In review) with a note to the sender.
## 2026-11-11: Design system drafted

Changed:
- New docs/design-system.md: every element style in the portal by ID (BTN, LNK, FLD, MSG, BDG, TBL, CRD, NAV, CHT, LST, ICN, LOG, LDG), with class, status (Approved, Proposed, Recommended), use and source. Generated from the same catalog as the Design System page, so the two match.
- New docs/design-system-tokens.json: snapshot of the page's tokens (colors COL, type TYP, spacing, radius, shadow, size, duration, easing, breakpoint), with contrast ratios in each note. It is the baseline for "apply design changes": diff the page's tokens against this file.
- Portal Style Guide page (private, claude.ai): https://claude.ai/artifact/B2xsv5F7bkUVCdkUymi8C9. A live mockup of every element in the portal layout, with hover, motion and a style editor that saves changes into the page. The earlier Design System page (https://claude.ai/artifact/Q3FPba8pEodCPg15fzfjFH) has the same IDs in reference form. Live previews of all 14 component families using the portal's real class names, the official logo files, the 30 Lucide icons the portal uses (lucide-static 0.460.0), a page-by-page breakdown, the 2026 review, and open issues.
- CLAUDE.md Design section: one line pointing to docs/design-system.md.

Verified:
- Every value was copied from app/tokens.css and app/globals.css at 0fbbfb2. Text contrast was computed for every text token pair (all 4.5:1 or better). Previews were rendered locally in Chromium with no overflow or errors.
- CodeInput already uses one-time-code autofill (WCAG 2.2 3.3.8 met). No forced-colors support exists. Two focus-ring styles are in use.

Not changed: no app code, CSS or database. Recommended items (P-01 to P-21) and open issues (O-1 to O-14) wait for Dillon.

Next: Dillon reviews the page and decides on P-02 (one focus ring), O-1 (radius token), O-3 (breakpoints) and which Recommended items to approve. Then apply the approved ones as one bounded task with criteria.

## 2026-11-11 (later): Portal Style Guide page

Changed:
- Replaced the reference-style Design System page with an interactive Portal Style Guide (https://claude.ai/artifact/B2xsv5F7bkUVCdkUymi8C9, private): every element live in the portal layout with hover, press, focus and motion; IDs that copy on click; a filter for approved, proposed and recommended styles; an Edit styles panel whose changes save into the page (Save) or copy out as a change list.
- Added from Dillon's review: brand dropdown list (FLD-13), code boxes with select-and-replace (FLD-14), rich text answer with lists, indent levels, Tab and Backspace behavior (FLD-15), document link with an Open or View action (CRD-10), the full chart styles document as its own section, edit button on stacked phone rows (TBL-06). Proposed changes to approved styles: monospace sign-in code (FLD-05), simpler photo card (CRD-08), frozen first column (TBL-01), larger collapse button (BTN-08).
- docs/design-system.md kept in step with each change.

Verified: each change rendered in Chromium at desktop and phone width with no script errors and no sideways scrolling. Not verified: the page's Save button (works only inside claude.ai).

Not changed: no app code, CSS, or database. Nothing merged to main.

Next:
- Dillon reviews the Proposed and Recommended items and the open decisions (P-02 one focus ring, O-1 radius token, O-3 breakpoints), then the approved ones become a bounded task with criteria (Checkpoint 1).
- Rich text (FLD-15) needs server-side HTML cleaning before any rich answers are stored.
- The earlier Design System page (https://claude.ai/artifact/Q3FPba8pEodCPg15fzfjFH) can be deleted if no longer wanted.

## 2026-11-12: Style guide approved; design docs merged to main

Changed:
- Dillon accepted everything in the Portal Style Guide (https://claude.ai/artifact/B2xsv5F7bkUVCdkUymi8C9): all element styles, the dark theme (THM-01, theme choice saved per account), the brand chart palette (brand teal #4ebfae leads, light and dark), the chart library and metric display picker (CHT-00 to CHT-20), 16:9 photo previews, and the fixes from his review (score /10 spacing, section-menu dot centering, menu wordmark alignment, one hover for clickable cards).
- Backlog: caswj-admin/caswj-portal#30, CASWJ annual report builder (organization-wide, public); not approved.
- This branch merged with main (main had 0.17.0 to 0.19.0); only docs/decision-log.md and docs/session-handoff.md overlapped, both kept in full. Then merged to main with Dillon's approval (Checkpoint 3). Documentation only: no app code, CSS, or database change in this merge, so the live portal looks the same.

Help guides: nothing in this merge changes screens or permissions, so no guide sections are out of date because of it.

Next (each a bounded task with criteria first, Checkpoint 1):
1. Small fixes already designed: section-menu dot centering (.rail a padding 6px to 4px), menu wordmark offset (6px), score /10 spacing, one hover for clickable cards, photo card 16:9 preview with expand icon. Some styles shipped in 0.17.0 by another session (frozen column, phone cards, document link cards): compare them with the style guide first.
2. Color tokens and the dark theme, with the theme setting on each person's profile (database change, Checkpoint 2).
3. Brand chart palette and the chart library in the portal's charts.
4. Metric display picker on the Metrics pages (needs a database field for the chosen display, Checkpoint 2).
5. Rich text answers (FLD-15) need server-side HTML cleaning; code boxes (FLD-14) replace the single code field.

## 2026-11-12: Developer tooling review (branch claude/new-session-p0r7t3)

- Dillon shared a PDF recommending four Claude Code add-ons (Ponytail, OmniRoute, Graphify, Agent Skills). Reviewed each against CLAUDE.md and the data rules; wrote docs/dev-tooling-review.md (draft). Nothing installed; no code or database changes.
- Recommendations: none installed now. OmniRoute not for this project (sends repository content to providers we don't control). Three open questions for Dillon at the end of the doc.
- Next: Dillon's answers; if yes, a CLAUDE.md wording change and/or a backlog issue for a Graphify trial.
- Dillon wanted Ponytail's effect without the plugin. Read its rules (SKILL.md, MIT) and adapted them into docs/simplicity-principles.md (draft), with portal additions to the "never cut" list and checkpoint steps; added one pointer line to CLAUDE.md Build rules. Not on main; needs Dillon's wording approval, then Checkpoint 3.
- Dillon approved the simplicity principles wording (2026-11-12); recorded in docs/decision-log.md. Ships at the next Checkpoint 3.

## 2026-11-12: Design fixes 1 (branch claude/gracious-bardeen-0be7uh)

- Built the approved criteria (docs/tasks/task-design-fixes-1-criteria.md) as 0.19.1: menu dots centered, menu wordmark aligned, score "/10" spacing, one hover for photo and document cards with "Open"/"View" action words, 16:9 photo previews with expand icon, original size and "Needs credit" label. CSS and small markup only; no database change.
- Verified: typecheck, build, 113 app and 281 database tests; measured each criterion with the real CSS and logo in a Playwright test page (results in the criteria doc). Not done: the signed-in administrator check on dev (needs Dillon's code).
- Found: `npm test` fails on Node 22 because `node --test` is given folders; run `node --test tests/app/*.test.ts` and `node --test tests/db/*.test.*` until the scripts are fixed. package-lock.json still says 0.18.0 (older drift, left alone).
- Dillon then asked to make the found fixes, update the guides, and align icons to the optical center of their frame (details in the criteria doc and decision log); npm test and the lockfile fixed.
- Next (was): Checkpoint 3 (merge to main and push as 0.19.1; release row 0.19.1 in dev). Draft release note: "Design fixes: section menu dots centered, logo lined up with the menu, clearer '/10' on score cards, photo and document cards lift on hover, document links say Open or View, photo previews are 16:9 with the original size shown and a 'Needs credit' label." Help guides: offer updates (photo cards and budget document links changed).
- Checkpoint 3 (Dillon's OK, 2026-11-12: "make fixes and ship and update before ship"): shipped as 0.19.1 (main 572cc86, fast-forward); Vercel builds for caswj-portal and caswj-portal-prod succeeded. No database change. Help guides current for 0.19.1.
- Not done: release row 0.19.1 in dev. The Supabase connector in this session was refused permission ("You do not have permission to perform this action") and there is no CLI login here. Add it from the dev SQL editor, or in a session where the connector works.
- Still to check signed in on dev (needs Dillon's code): budget cards, monthly check-in photos, annual report section menu, a score card.

## 2026-11-12 (later): Dillon's review of 0.19.1 on dev

- Dillon added the 0.19.1 release row in the dev SQL editor.
- Logo: still off in the narrow-window layout (left alone by criterion 2.3), and the public pages' `margin: 8px 0` cancelled the offset. Fixed on the branch (not shipped): offset at every width; public rule changed to top and bottom margins. Measured: the file's empty left edge is 6.1px at 160px; the first letter and "CASWJ Portal" now both start at 28px at 390px and 1400px.
- Drafted for Checkpoint 1: docs/tasks/task-design-fixes-2-criteria.md (narrow-window menu as a left panel, three page fixes from his screenshots, style guide audit and build batches) and docs/tasks/task-launch-checklist-criteria.md (Launch page for system administrators: automatic ticks from existing records, hand ticks with history, announcement date written to the sign-in list).
- Email checked: sign-in codes go through portal@wjarts.org and work (Dillon signed in on dev and production). The portal sends no other email; reminders are in the portal only; no invitation email exists.
- Next: Dillon's answers on both criteria docs.
- Dillon answered both criteria docs (2026-11-12) and asked for email reminders; drafted docs/tasks/task-email-reminders-criteria.md.
- Built design fixes 2 Parts A to C on the branch (results in the criteria doc). Not shipped. Part D (style guide audit) is next.
- Dillon asked for an unresolved-feedback count beside Feedback in the menu; drafted docs/tasks/task-feedback-count-criteria.md.
- Shipped 0.20.0 (design fixes 2, Parts A to C; Help guide getting-started 1.3) with Dillon's OK: main 1f42a4e, Vercel builds for caswj-portal and caswj-portal-prod succeeded. Release row 0.20.0 for dev not added (connector refused); Dillon adds it.
- Built the unresolved feedback count (approved criteria) on the branch; not shipped.
- Dillon asked for a 4-hour autonomous run in a new session: an audit of the project brief with a visual progress list, file consolidation, a progress view at every ship and before each draft, and each new draft in its own session.

## 2026-11-12: Phase 5 agenda, Tasks 5.0 (agenda part) and 5.1 built ahead of approval (branch claude/phase-5-agenda)

Built ahead of approval at Dillon's request (2026-11-12); awaiting Dillon's review (Checkpoint 1). Not merged, not shipped; no database touched (dev or production).

Changed:
- 5.0: docs/phases/agenda-builder-inspection.md. The prototype's code was not found (only caswj-admin/caswj-portal is reachable; issue #25 says the code is elsewhere), and no database was queried, so the note covers table names only, what to reuse and drop, and a migration-plan outline. Reuses the agenda questions from the earlier 5.0 draft (branch claude/draft-phase-5-0).
- 5.1: docs/tasks/task-5-1-criteria.md (26 criteria, e-sign design, 14 decisions). Migration supabase/migrations/20261114000001_board_meetings.sql (not applied). Pages /meetings, /meetings/<id>, /meetings/<id>/agenda and /minutes (print). lib/meetings/ (format, data, esign switch off), components/PrintButton.tsx. Menu item "Board meetings" (same people as Board review), messages, draft Help section in docs/guide/board-reviewers.md (the menu test needs one). Decision log row (Proposed), data dictionary, permissions matrix, docs/phases/phase-5-agenda-status.md.

Verified: typecheck, npm run build, 294 database and 123 app tests pass (13 new database tests: readers, managers, owners, others, a revoked reviewer, an ended membership, draft minutes hidden, locks, conflicts, history and attribution, feedback source for administrators only, View-as guard; production-start test passes, so no clash with production's agenda tables).
Not verified: the pages in a browser (no database here), phone width, keyboard-only.

Decisions for Dillon (each "Decided by the agent pending Dillon's review" in the criteria): 1 no prototype import; 2 managers are administrators plus new key meetings.manage given to no role; 3 readers are Board reviewers and administrators; 4 minutes plain text; 5 no agenda sections; 6 item types Report, Decision, Discussion, Consent; 7 voting, quorum and consent rules Open, not built; 8 draft minutes for managers only; 9 approval dates (no future; minutes not before the meeting); 10 feedback source administrators only, reference only; 11 documents as links only; 12 owners hold portal access and mark their own items done; 13 menu for the Board review audience; 14 no templates.

Checkpoint 2 (Dillon): 20261114000001_board_meetings.sql. Expected dry run: that file only; one new permission key, six board_* tables, functions; no seed data, no roles, no grants to existing roles.

Needs Dillon: where the prototype's code lives and whether it is still used; OK for a read-only look at production's agenda tables; which role or positions get meetings.manage; how agendas are approved today; any voting or quorum rules; the attorney's answer before e-sign.

Help guides: board-reviewers.md has a draft "Board meetings" section for review at Checkpoint 3; administrators.md does not cover meetings yet.

Next: Dillon's Checkpoint 1 review; then Checkpoint 2; then a browser check on dev; then My tasks (3.5) can call my_board_actions().
## 2026-11-12 (autonomous session): audit, tracker, consolidation, style audit, launch checklist (branch claude/progress-audit-2026-11-12)

### Docs moved (git mv, history kept)

| Old path | New path |
| --- | --- |
| docs/task-10-criteria.md | docs/tasks/task-10-criteria.md |
| docs/task-2-0-criteria.md | docs/tasks/task-2-0-criteria.md |
| docs/task-2-1-criteria.md | docs/tasks/task-2-1-criteria.md |
| docs/task-2-2-criteria.md | docs/tasks/task-2-2-criteria.md |
| docs/task-2-3-criteria.md | docs/tasks/task-2-3-criteria.md |
| docs/task-2-4-criteria.md | docs/tasks/task-2-4-criteria.md |
| docs/task-2-4b-criteria.md | docs/tasks/task-2-4b-criteria.md |
| docs/task-2-4c-criteria.md | docs/tasks/task-2-4c-criteria.md |
| docs/task-2-5-criteria.md | docs/tasks/task-2-5-criteria.md |
| docs/task-2-6-criteria.md | docs/tasks/task-2-6-criteria.md |
| docs/task-2-7-criteria.md | docs/tasks/task-2-7-criteria.md |
| docs/task-2-8-criteria.md | docs/tasks/task-2-8-criteria.md |
| docs/task-2-9-criteria.md | docs/tasks/task-2-9-criteria.md |
| docs/task-3-1-criteria.md | docs/tasks/task-3-1-criteria.md |
| docs/task-3-2-criteria.md | docs/tasks/task-3-2-criteria.md |
| docs/task-3-3-criteria.md | docs/tasks/task-3-3-criteria.md |
| docs/task-3-4-criteria.md | docs/tasks/task-3-4-criteria.md |
| docs/task-3-5-criteria.md | docs/tasks/task-3-5-criteria.md |
| docs/task-3-6-criteria.md | docs/tasks/task-3-6-criteria.md |
| docs/task-3-7-criteria.md | docs/tasks/task-3-7-criteria.md |
| docs/task-3-8-criteria.md | docs/tasks/task-3-8-criteria.md |
| docs/task-3-criteria.md | docs/tasks/task-3-criteria.md |
| docs/task-4-1-criteria.md | docs/tasks/task-4-1-criteria.md |
| docs/task-4-2-criteria.md | docs/tasks/task-4-2-criteria.md |
| docs/task-4-3-criteria.md | docs/tasks/task-4-3-criteria.md |
| docs/task-4-4-criteria.md | docs/tasks/task-4-4-criteria.md |
| docs/task-4-5-criteria.md | docs/tasks/task-4-5-criteria.md |
| docs/task-4-6-criteria.md | docs/tasks/task-4-6-criteria.md |
| docs/task-4-criteria.md | docs/tasks/task-4-criteria.md |
| docs/task-5-criteria.md | docs/tasks/task-5-criteria.md |
| docs/task-5b-criteria.md | docs/tasks/task-5b-criteria.md |
| docs/task-5c-criteria.md | docs/tasks/task-5c-criteria.md |
| docs/task-6-criteria.md | docs/tasks/task-6-criteria.md |
| docs/task-7-criteria.md | docs/tasks/task-7-criteria.md |
| docs/task-7b-criteria.md | docs/tasks/task-7b-criteria.md |
| docs/task-8-criteria.md | docs/tasks/task-8-criteria.md |
| docs/task-9-criteria.md | docs/tasks/task-9-criteria.md |
| docs/task-design-fixes-1-criteria.md | docs/tasks/task-design-fixes-1-criteria.md |
| docs/task-design-fixes-2-criteria.md | docs/tasks/task-design-fixes-2-criteria.md |
| docs/task-email-reminders-criteria.md | docs/tasks/task-email-reminders-criteria.md |
| docs/task-feedback-count-criteria.md | docs/tasks/task-feedback-count-criteria.md |
| docs/task-help-criteria.md | docs/tasks/task-help-criteria.md |
| docs/task-launch-checklist-criteria.md | docs/tasks/task-launch-checklist-criteria.md |
| docs/task-leader-import-criteria.md | docs/tasks/task-leader-import-criteria.md |
| docs/task-prod-setup-criteria.md | docs/tasks/task-prod-setup-criteria.md |
| docs/task-view-as-criteria.md | docs/tasks/task-view-as-criteria.md |
| docs/phase-1-plan.md | docs/phases/phase-1-plan.md |
| docs/phase-2-plan.md | docs/phases/phase-2-plan.md |
| docs/phase-3-plan.md | docs/phases/phase-3-plan.md |
| docs/phase-4-plan.md | docs/phases/phase-4-plan.md |
| docs/phase-5-plan.md | docs/phases/phase-5-plan.md |
| docs/phase-6-plan.md | docs/phases/phase-6-plan.md |
| docs/phase-7-plan.md | docs/phases/phase-7-plan.md |

- References updated in code comments, tests, docs (including older handoff and decision-log entries), CLAUDE.md (paths only, no rule changes), next.config.ts, app/globals.css, and docs/guide/developers.md (two path globs only).
- Not updated on purpose: comments inside applied migrations in supabase/migrations/ still name the old paths. Applied migration files are left byte-for-byte as they were applied.
- Files removed: none. The only duplicate found, docs/tokens.css (same as app/tokens.css), is referenced by docs/brand.md and the Phase 1 plan, so it stays.
- Verified after the move: 281 database and 116 app tests pass.

### Draft sessions started (each writes one criteria doc on its own branch; drafts only)

| Draft | Session | Branch | File |
| --- | --- | --- | --- |
| Style guide batch 1 | session_016QCvJBFN1s9C5VnAX1Pwpw | claude/draft-style-batch-1 | docs/tasks/task-style-batch-1-criteria.md |
| Email reminders (rewrite) | session_016QCvJAWu82rDfDxDAGKBwe | claude/draft-email-reminders | docs/tasks/task-email-reminders-criteria.md |
| Phase 5.0 inputs | session_016QCvJ7StwHLWz3mpMzSW6w | claude/draft-phase-5-0 | docs/tasks/task-5-0-criteria.md |
| Phase 5.2 agreements | session_016QCvJ9Qoyb3nVyUAoabrrY | claude/draft-phase-5-2 | docs/tasks/task-5-2-criteria.md |

The progress page was updated before they started (version 2). Phase 3 needed no drafts: 3.1 to 3.8 already have approved criteria.

### Summary of the session (2026-11-12)

Changed (all on branch claude/progress-audit-2026-11-12, which also carries the unshipped feedback count; nothing merged, shipped, applied, or emailed):
- Brief audit: docs/progress.md (every brief section and phase task with status and evidence, releases, what waits on Dillon, backlog, drift and gaps). Progress page: https://claude.ai/artifact/1SHWUmZARJKgRz29Ar2KxL (version 3). Standing note added at the top of this file.
- Docs consolidated into docs/tasks/ and docs/phases/ (path map above). docs/backlog.md approval line corrected.
- Style guide audit: docs/style-guide-audit.md (108 IDs: 75 in code, 9 partly, 24 not; five build batches).
- Launch checklist built per its approved criteria: migration 20261112000007_launch_checklist.sql (not applied), Launch page and menu link, lib/launch.ts, 6 database and 8 app tests, a draft Help section (administrators.md 1.4 draft). Build choices for review are listed at the end of docs/tasks/task-launch-checklist-criteria.md.
- Four criteria drafts, each written in its own session on its own branch (table above). Not merged into this branch.
- Backlog: opened #31 (scheduled retention clean-up). No other GitHub writes.

Verified: typecheck, 287 database and 124 app tests, and the production build pass on this branch. Launch page markup measured in Chromium with the real CSS at 1280 and 375 px (no sideways scroll, 44 px buttons). Not verified: anything signed in.

Checkpoint 2 request (launch checklist), for Dillon:
- What: apply supabase/migrations/20261112000007_launch_checklist.sql to caswj-portal-dev only.
- Dry run (`supabase db push --dry-run` linked to dev) should list exactly that one file: no seed, no roles, nothing else. If it shows anything more, stop.
- After the apply, read-only checks: 33 of 33 migrations match; launch_ticks has row-level security, one read policy, the audit and zz_view_as_guard triggers, and no insert/update/delete grants for signed-in users; tick_launch_step, untick_launch_step, and launch_facts exist and refuse non-administrators.
- Then: Dillon's browser check of /launch as administrator, and View as Contributor to confirm the page and the menu link are absent. Production gets its own dry run at Checkpoint 3.

Proposed CLAUDE.md line (not added; Dillon decides): under Session habits, "Update docs/progress.md and republish the CASWJ Portal Progress page at every Checkpoint 3 and before each new criteria draft; start each new criteria draft in its own session."

Waits for Dillon:
1. Browser check of the unresolved feedback count, then Checkpoint 3.
2. Checkpoint 2 for the launch checklist migration (request above), then its browser check.
3. Checkpoint 1 on four drafts: style guide batch 1 (claude/draft-style-batch-1), email reminders rewrite (claude/draft-email-reminders), Phase 5.0 inputs (claude/draft-phase-5-0), Phase 5.2 agreements (claude/draft-phase-5-2).
4. Review the launch checklist build choices (criteria doc, end) and the draft Help section, at Checkpoint 3.
5. Signed-in checks of 0.20.0: menu Escape and focus, check-in photos, budget cards, score cards.
6. Release row 0.20.0 in dev (SQL editor).
7. Leaders import: the CSV location for the Part B dry run, and the welcome email (Part C). Neither has a record of being done.
8. Production setup guide steps 16 (first database export) and 17 (Privacy and Terms effective date, 1.0.0).
9. Help guides out of date since 0.19.0 (venue setups; the Setup choice).
10. FB-a0390574 on production: Closed or In review with a note.
11. Production tidy-up: duplicate Dillon record; double spaces in three names.
12. Open decisions: P-02, O-1, O-3; the separate compliance list; Contacts "sample" wording; whether Phase 4.7 (review release) gets criteria.
13. Close finished issues if you agree: #6, #7, #10, #22; tick the done items in #2 and #17.
14. Inputs in #2 and key rotation #16.
15. The proposed CLAUDE.md line above.

Next: Dillon's answers on items 1 to 3. When the drafts are approved, merge their branches into the working branch before building.

### Late update (2026-11-12): parallel sibling sessions

- After this session's drafts were done, the parent session reported that Dillon asked for four sibling sessions on their own branches: Phase 3 (3.0 to 3.7, claude/phase-3-*), Phase 5.0 and 5.1 with the agenda builder (claude/phase-5-agenda-*), Phase 5.2 to 5.6 (claude/phase-5-ops-*), and Phase 6 (6.0 to 6.8, claude/phase-6-*). Their migration prefixes: 20261113 (Phase 3), 20261114 (agenda), 20261115 (Phase 5 ops), 20261116 (Phase 6).
- Overlap: this session's Phase 5.0 and 5.2 drafts (claude/draft-phase-5-0, claude/draft-phase-5-2) were written before that message arrived and cover ground the Phase 5 siblings own. Nothing was merged. Dillon or the siblings choose which version to keep; the two branches can be dropped if the siblings' versions are preferred.
- To avoid a collision with the Phase 3 prefix, the launch checklist migration was renamed (not applied anywhere): 20261113000001_launch_checklist.sql is now 20261112000007_launch_checklist.sql. All references updated; tests pass. The summary session's text names the old file; this note supersedes it.

### Second round of sessions (2026-11-12, Dillon: "continue to build new sessions until the usage limit is met")

Each is drafts, documents, or a read-only review on its own branch; none writes code into the app, touches a database, ships, or emails. Tracker updated (version 5) before they started. Nothing merged.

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

### Dillon's answers to the consolidated summary (2026-11-12, session_016QCvJ7fiN5KjRqbrkDom2S)

Session state when asked: eight sessions in the second-round table above never started (rich text, metric picker, Phase 4.7, welcome email, database export steps, permissions review, accessibility review, stale status lines); they hit the usage limit at launch and have no branches. Phase 3 stopped after its database commit (no screens); Phase 6 stopped after 6.5. Phase 5 operations restarted on its own after the limit reset and pushed 5.5; it was asked to stop at a safe point.

Answers:
- Feedback count: Dillon looked for it on dev and did not see it. Expected: dev runs main (1f42a4e) and the count is only on this branch. Still needs a browser check on a branch preview or after Checkpoint 3.
- Launch checklist Checkpoint 2: approved (dry run, then apply to dev). Not done: this session's Supabase connector is signed in to a different account that cannot see the CASWJ projects, and there is no CLI login here. The approval stands for a session that can reach dev.
- CLAUDE.md line (progress page at every Checkpoint 3 and before each draft; each draft in its own session): approved and added under Session habits.
- Phase 5 overlap: Dillon compares the versions before choosing. Nothing dropped.
- Checkpoint 1 review order: style batch 1 first, one decision at a time. The open design decisions (P-02, O-1, O-3, compliance list, Contacts "sample" wording, Phase 4.7 criteria) join that queue.
- Agreements: attorney not asked yet. 5.2 stays unapproved for real use.
- Resume unfinished builds: none. Restart the eight unstarted sessions: none.
- 0.20.0 signed-in checks, leaders import CSV, Help guide updates: later.
- Agenda builder prototype: hosted at https://caswj-agenda-builder.vercel.app/ ; its data is still in a Supabase project (which one is not confirmed). Dillon approved a read-only look at production's agenda tables. Not done yet.
- Production housekeeping (release row, database export, Privacy and Terms date, FB-a0390574, duplicate record, double spaces): walk through one step at a time.
- Issues #6, #7, #10, #22, #2, #17: Dillon asked what they are; no issue changed.

### Dillon's second round of answers (2026-11-12)

- Feedback count: works on the branch preview. Dillon asked for a tooltip ("one item needs your attention", with the statuses). Written as a proposed addition at the end of docs/tasks/task-feedback-count-criteria.md (criteria 8 to 11, decisions 3 and 4); awaiting Checkpoint 1. Not built.
- Supabase: the Supabase connector in these cloud sessions is signed in to another Supabase organization (it lists cue-command and our-house only). Dillon to reconnect it with admin@wjarts.org at claude.ai, Settings, Connectors, then start a new session. The launch checklist apply waits for that.
- Output-style skill (claude/new-session-si71im): approved to ship with the next Checkpoint 3.
- Phase 5: 5.0 keep both documents (the earlier inputs draft and the agenda inspection note); 5.2 keep the built version on claude/phase-5-ops. claude/draft-phase-5-2 is superseded (not deleted).
- Issues #6, #7, #10, #22: Dillon asked for a check first. Checked against main 1f42a4e: #6 collapsible sidebar with the flame badge is built (Sidebar.tsx, app/globals.css, 0.12.0). #7: app/icon.png and app/apple-icon.png are byte-for-byte the official 100 px and 500 px flame badge files; the separate 16, 32, 48 px files from the 2026-11-05 decision were never made. #10 comment tool is built (components/CommentTool.tsx, migration 20261105000002). #22 View as is built (app/(portal)/view-as, 0.14.0). Nothing closed yet.
- Agenda builder database: per docs/decision-log.md (2026-11-10), production caswj-portal-prod (ref jhbctgaevtfgdlqogadr) is the renamed CASWJ Web Software Tools project, and the agenda builder's tables and files stayed in it. Issue #25 notes those tables are open to anyone with the public key. The read-only look waits for the Supabase connector.
- Housekeeping step 1 (release row 0.20.0 in dev): done by Dillon. Step 2 (first database export) next.
- Style batch 1 decision 1 (Neutral status icon): A, CircleMinus.

### Third round (2026-11-12)
- Feedback count tooltip: approved (decisions 3 and 4: no) and built on this branch; see the criteria doc's build results. Needs Dillon's check on the branch preview, then Checkpoint 3.
- Issues #6, #7, #10, #22 closed at Dillon's request with a comment each (#7 notes the 16, 32, 48 px icon files were never made).
- Supabase: Dillon reconnected the connector. In this session it now lists no projects (connectors load when a session starts). The launch checklist apply and the agenda tables look move to a new session.
- Housekeeping step 2 (first database export): deferred. Dillon will install Docker Desktop or move to a paid Supabase plan (which has downloadable daily backups) later.
- Style batch 1 decision 2: A, keep 18 px (ICN-03) and correct the Style Guide page.


## 2026-11-12 (later): launch checklist on dev; agenda builder tables in production (read-only)

Changed:
- Launch checklist migration 20261112000007 applied to caswj-portal-dev (Checkpoint 2). Dry run showed only that file. Applied in one transaction with its history row written as 20261112000007 (Dillon's choice; the connector's own apply tool records a new timestamp). Details and checks in docs/decision-log.md. Production gets its own dry run at Checkpoint 3.

Verified (read-only): 33 of 33 migrations match on dev; launch_ticks row-level security, one read policy, both triggers, no write grants for signed-in users; tick_launch_step, untick_launch_step, launch_facts present; launch_facts refuses a non-administrator. Tick and untick refusals not called (they write); covered by the 6 database tests.

Production agenda builder look (caswj-portal-prod, read-only, counts and structure only; no row contents read):
- Data present: 11 agendas, 129 sections, 452 items; 2 templates (26 sections, 75 items); 2 events, 36 event tasks, 2 performances, 91 template tasks; goals and settings empty; 47 files in the agenda-attachments bucket (newest 2026-10-09). The table list's "0 rows" figures are stale estimates.
- Access (confirms issue #25 and adds to it): agendas, agenda_sections, agenda_items, goals, templates, template_sections, template_items have row-level security off; events, event_tasks, performances, settings, template_tasks have an "Allow all" rule. Anyone with the production public key (shipped in the portal's pages) can read, add, change, or delete all of them.
- New finding: agenda_items has an is_private column, but with no access rules private items are readable by anyone with the key.
- New finding: storage rules "Authenticated upload" and "Authenticated delete" on agenda-attachments apply to every role, not only signed-in users (no role set), so anyone with the public key can upload or delete agenda files. "Public read access" also lets anyone read them, and the bucket is public.
- Agenda people fields (presenter_id, assignee_id, owner_id, presiding_officer_id, minutes_recorder_id) are ids that likely point to the legacy people table; not checked.
- Nothing changed in production. Supabase's advisor offers SQL to turn on row-level security; not run, because with no policies it would stop the agenda builder working.

Next:
1. Dillon's browser check of /launch on dev as administrator, and View as Contributor (page and menu link absent).
2. Dillon decides on the agenda builder exposure: whether to tighten it now (a production change, its own approval) or wait for the Agendas task (issue #25).

### Later the same session (2026-11-12)
- Session names: new rule in CLAUDE.md (phase or task first). Renamed this session and 25 CASWJ Portal sessions; left alone: Cue Command, daily planner, and the two "Readiness check" sessions (project unclear).
- i-have-adhd skill loaded from Skillselion (ayghri/i-have-adhd). It differs from the repository copy in rule 9 and one example; the repository keeps the zip version.
- Agenda builder: Dillon chose two steps and the editors (Chair, Vice Chair, Secretary, Treasurer, system administrators). Step 1 done in production (agenda-files-lock.sql; details in the decision log). Step 2 is Task 5.1 (criteria and build on claude/phase-5-agenda, awaiting Checkpoint 1); its meetings.manage permission should be given to those four positions and administrators. Then import the old agendas and lock the 12 tool tables.
- Not done: no comment on issue #25 (not asked).
- Archived the 8 second-round sessions that never started (no branches): stale status lines, accessibility review, permissions review, database export steps, welcome email, Phase 4.7, metric picker, rich text. Their tasks are still listed in the second-round table above; archiving can be undone.
- Style batch 1: approved and built on this branch (results at the end of docs/tasks/task-style-batch-1-criteria.md). Needs Dillon's browser check on a branch preview, then joins the next Checkpoint 3 with the feedback count, launch checklist, skill, and naming rule. Help guide screenshots show dots where the portal now shows icons; the words do not change.
- Vercel previews stopped after commit 12eb478: the CASWJ Dev team hit the free plan's 100 deployments a day (402 api-deployments-free-per-day, 2026-11-12). Style batch 1 (de5b8b9) has no preview yet; Dillon's screenshot of People came from an older build (dots). Screenshots of the new styles were sent from the session instead. Push again or redeploy after the limit resets.

## 2026-11-12: Reset (Dillon: "the workflow has been derailed")
- docs/now.md replaces docs/dillon-queue.md as the single source of truth: current state, the one step under "Now", the next steps in order, parked work. CLAUDE.md gains "One step at a time".
- Now: Step 1, ship what is built (waiting on the Vercel daily limit for a preview). Next: Step 2 board meetings (closes the agenda gap), Step 3 style batch 2, Step 4 email reminders.

## 2026-11-13, fishbone tool (Phases A and B)

Changed (branch claude/fishbone-tool, not merged):
- Phase A inspection reported to Dillon (answers folded into docs/fishbone-tool-handoff.md).
- Migration supabase/migrations/20261113000001_fishbone_tool.sql written, not applied anywhere. Tests in tests/db/fishbone.test.mjs; tests/db/supabase-stub.sql now creates the supabase_realtime publication.
- Decision log, data dictionary, and permissions matrix entries.

Verified:
- npm run test:db: 290 pass, 0 fail (includes 9 fishbone tests: open/locked writes, one color per board, cross-board notes, no board create/delete/lock/truncate, history, Realtime, no portal tables for signed-out).
- Read-only: Realtime publication exists with no tables on both dev and prod.

Checkpoint 2 (approved by Dillon 2026-11-13): applied to caswj-portal-dev.
- First dry run refused: dev already had 20261112000007_launch_checklist, applied 2026-11-12 from an unmerged branch (claude/progress-audit-2026-11-12, draft-style-batch-2 to 5). With Dillon's OK the file was copied in for the push only and deleted afterwards, never committed. The dry run then listed only 20261113000001_fishbone_tool (no seeds, no roles), which was applied.
- Verified read-only: latest migration 20261113000001; main board seeded and unlocked with 6 bones; 5 tables with row-level security, history and View as triggers; 20 policies; all 5 in the Realtime publication; signed-out grants only select, insert, update, delete on fishbone tables and none on other public tables.
- Until the launch checklist merges to main, every dev push from a branch without that file needs the same temporary copy.

Next:
- Phase C (page, browser client, PUBLIC_PATHS, preview). Production apply and merge in Phase D, each with Dillon's OK. Meeting is 2026-11-14.

## 2026-11-13, fishbone tool (Phase C)

Changed (branch claude/fishbone-tool):
- /fishbone-tool page (app/fishbone-tool/): page.tsx (noindex), FishboneTool.tsx (markup), engine.ts (the reference's drawing, pan and zoom, and export, with storage on the fishbone_* tables, Realtime for changes and Presence for who is typing where), fishbone.css (the reference's styles, every rule under .fb; .btn/.card/.hint renamed fbtn/fcard/fhint so portal styles don't leak in).
- lib/supabase/browser.ts: public browser client, publishable key, no session. /fishbone-tool added to PUBLIC_PATHS (test updated). jspdf 4.2.1 added (loaded only when exporting a PDF). Reference kept at docs/fishbone-reference.html.

Verified locally against dev (localhost:3000):
- Opens without sign-in; /, /people, /fishbone-toolx still redirect; robots noindex.
- Join with name and color; taken colors greyed out with the holder's name; returning visitor keeps their color.
- Rename bone, add note, set goal, title; changes made directly in the dev database show on the open page within 2.5 s; a second person's note appears live.
- Presence both ways (a script joined as a second person): chips, "typing…" tag on the right field, focus clears on leaving.
- Lock and unlock in SQL apply live: status message, fields read-only, add and delete controls hidden.
- Save, clear (six bones back), find and reopen the saved copy: identical board.
- PDF has real text (masthead, title, date, participants with note counts, motto); PNG exports.
- Phone width: header buttons wrap, no sideways scroll.
- Dev board reset afterwards: six empty bones, no notes, colors, or saved copies.
- npm test 403 pass; typecheck and build clean.

Not checked: two real browsers on separate machines (Phase D step 2), and the Vercel preview.

## 2026-11-13, fishbone tool (Phase D step 1)

- Dillon approved the preview and the production apply. Production dry run listed only 20261113000001_fishbone_tool (no seeds, no roles); applied to caswj-portal-prod. CLI linked back to dev afterwards.
- Verified read-only on production: 33 migrations, latest 20261113000001; main board seeded and unlocked with 6 bones; 5 tables with row-level security, history and View as triggers; 20 policies; all 5 in the Realtime publication. Signed-out grants outside fishbone_* are exactly the 12 tool tables from supabase/production/tools-access.sql (issue #25), nothing new.
- Next: Phase D step 2 (Dillon's two-browser test on production once merged, or on the preview against dev before), then step 3: merge claude/fishbone-tool to main and push (Checkpoint 3), confirm portal.wjarts.org/fishbone-tool opens without login and other pages still require it. Lock after the meeting: update public.fishbone_boards set locked = true where slug = 'main';

## 2026-11-13, fishbone tool shipped (Checkpoint 3)

- Dillon's OK: main had moved to 0.20.0 (design fixes 2) from another session, so main was merged into claude/fishbone-tool (log conflicts kept both sides; lockfile rebuilt), version set to 0.21.0, then main fast-forwarded and pushed (fa3b70b). One leak from main's new styles fixed: the portal's .dot border on the board's name chips.
- 403 tests, typecheck, and build passed after the merge. Vercel builds for caswj-portal and caswj-portal-prod succeeded.
- Production checked signed out: /fishbone-tool 200 with noindex; /, /people, /fishbone-toolx redirect to sign-in. The live page connects to Realtime (SUBSCRIBED) and shows the production board's six empty bones; the development debug handle is absent. Nothing was written to the production board.
- Release row 0.21.0 added in dev. Help guides: not updated; nothing in the role guides describes this page (it sits outside the portal and its sidebar).
- The dev board has content from Dillon's preview test; left as is.
- Still to do: Phase D step 2, Dillon's two-browser test on portal.wjarts.org/fishbone-tool. After the meeting, lock the board: update public.fishbone_boards set locked = true where slug = 'main';
- Not done: the launch checklist migration (20261112000007) is still applied on dev only, from its unmerged branch.

## 2026-11-13, fishbone tool: board links and held colors (branch claude/fishbone-boards)

- Approved by Dillon: held colors with a dashed navy ring (option A, typed name, no time limit) and a "Joined so far" list in the join dialog; separate live boards at /fishbone-tool/<slug>, anyone can start one (20 a day), every board listed under Diagrams, Find a board.
- Built: migration 20261113000002_fishbone_board_links.sql (not applied), app/fishbone-tool/[board]/page.tsx, engine and menu changes. 292 database and 113 app tests, typecheck, build pass.
- Browser-checked on dev (held colors need no migration): joined list; a second person's selection shows the dashed ring, disabled, "Being picked by Test Pat"; first to select keeps the color, the other moves with "Test Pat just picked that color"; a color frees when that person leaves; this browser's selection reaches others.
- Next: Checkpoint 2 for 20261113000002 on dev (the launch checklist file needs the temporary copy again), browser check of new boards and links, then Checkpoint 3 (production migration with its own dry run, merge, push as 0.22.0).
- Simultaneous notes (Dillon's requirement: notes typed at the same time by several people all get added, nobody's text overwritten): unsent text in every "Add a note" box and open edit is kept across redraws (before, only the box with the cursor kept its text); reloads that finish out of order are ignored; an open edit no longer pulls the cursor back on each redraw. Checked on dev: while Test Riley had text in two boxes (one focused, one not), 5 and then 3 people added notes to the same bone at the same moment; all appeared, both drafts survived, Riley's own note was added; page and database both showed 11. Test notes removed afterwards.
- Checkpoint 2 (Dillon's OK): 20261113000002 applied to dev (launch checklist file copied in for the push only, then deleted; dry run listed only 20261113000002, no seeds or roles). Verified read-only: created_at column, fishbone_new_board is security definer and callable signed out, no direct board inserts.
- Browser-checked on dev: Start a new board opened /fishbone-tool/9mm8b592 with six empty bones and a live connection; title and note saved to that board only (main unchanged); Copy link to this board copied the link on a real click; Find a board listed both boards with links; unknown slug shows "There's no board at this address"; /fishbone-tool/main and malformed slugs 404; /people still redirects. Test board and test color removed afterwards.
- Next: Checkpoint 3 (production dry run and apply of 20261113000002, merge claude/fishbone-boards, push as 0.22.0).
- Checkpoint 3 (Dillon's OK, 2026-11-14): production dry run listed only 20261113000002 (no seeds or roles); applied; verified read-only (latest 20261113000002, created_at column, fishbone_new_board security definer and callable signed out, no direct board inserts; the main board's 6 notes untouched). CLI linked back to dev. Shipped as 0.22.0 (main e349799, fast-forward; main had no new commits). Vercel caswj-portal-prod built; live checks signed out: /fishbone-tool 200 with Start a new board in the menu, /fishbone-tool/<unknown> 200 (page says no board there), /fishbone-tool/main 404, / and /people redirect. Release row 0.22.0 added in dev. Help guides unchanged (the board is outside the portal).
- Lock a board after its meeting: update public.fishbone_boards set locked = true where slug = '<slug>';  (main board: slug 'main').

## 2026-11-14, fishbone guide shipped as 0.22.1 (branch claude/fishbone-guide-598436)

- Approved by Dillon: a "How to use a fishbone diagram" guide on the public board. Opened from a ? button first in the header actions and from a "How does a fishbone diagram work?" link in the Join dialog. Not opened automatically; tool tips (pan, zoom) not included for now. UI only, no database change.
- Built: app/fishbone-tool/FishboneGuide.tsx (Dillon's text, rainbow band, numbered steps, categories table, motto-only footer), FishboneTool.tsx (button, link, state), fishbone.css (.fguide-* rules under .fb).
- Browser-checked on dev: opens from both places; closes by ×, Close, Esc and backdrop (not by clicking inside); focus goes to the title, stays inside, returns to the opener; 375px has no sideways scroll and the table stacks; dark OS still navy on white; ? button 38px like Add a bone; board unchanged; no console errors. Did not join a board. Typecheck, 113 tests, build pass.
- Help guides unchanged (the board is outside the portal and docs/guide/ doesn't cover it).
- Separate session in progress: new and cleared boards start with no bones (migration 20261114000001, branch claude/ecstatic-curie-a09fd7), waiting on Dillon's Checkpoint 2.

## 2026-11-14, fishbone empty boards (branch claude/ecstatic-curie-a09fd7)

- Approved by Dillon: new boards and cleared boards start with no bones; Clear also removes empty bones; saved diagrams keep their own bones; existing boards untouched; no new hint.
- Built: migration 20261114000001_fishbone_empty_boards.sql (fishbone_new_board no longer inserts bones; security definer, 20-a-day cap, advisory lock, grants unchanged); engine.ts drops the six-bone reseed and keeps `seeded` true on clear so pages loaded before 0.22.2 don't reseed. Database test expects 0 bones on a new board. Typecheck, 292 database and 113 app tests, build pass.
- Checkpoint 2 (Dillon's OK): launch checklist file copied in for the push only, then deleted; dev dry run listed only 20261114000001 (no seeds or roles); applied. Verified read-only: latest 20261114000001, function security definer with lock and cap, callable signed out, not by public, no direct board inserts, no bone insert; main board still 6 bones.
- Browser-checked on dev: Start a new board opened with no bones; + Add a bone worked and a second tab saw it live; Clear with only empty bones offered the clear dialog and left 0 bones (still 0 after reload); a saved diagram (title, 3 bones) reopened with its bones and title after a clear; no console errors. Test board, its saved copy and color removed afterwards. Main board not touched.
- Merged origin/main (0.22.1 fishbone guide); version 0.22.2.
- Checkpoint 3 (Dillon's OK, 2026-11-14): production dry run listed only 20261114000001 (no seeds or roles); applied; verified read-only (latest 20261114000001, function security definer with lock and cap, callable signed out, not by public, no direct board inserts, no bone insert). CLI linked back to dev. Shipped as 0.22.2 (main 887220f, fast-forward). Vercel caswj-portal and caswj-portal-prod built; live checks signed out: /fishbone-tool 200 with the guide, unknown board 200, /people redirects to sign-in. Release row 0.22.2 added in dev. Help guides unchanged (the board is outside the portal).
- Seen on production: the main board now has 2 bones and 0 notes (it had 6 bones and 6 notes at 0.22.0); changed by people using it, not by this migration, which touches no existing bones.
- Not done: the launch checklist migration (20261112000007) is still applied on dev only, from its unmerged branch; every dev push needs the temporary copy.

## 2026-11-15, Step 1 ship (Ops · Step 1 ship · checkpoint 3, branch claude/step1-ship-7328e3)

- Merged origin/main (0.22.2) into claude/new-session-si71im's work; conflicts in data dictionary, decision log, permissions matrix, session handoff (both sides kept) and package files (lockfile rebuilt with npm). Version 0.23.0.
- Verified: 298 database and 125 app tests, typecheck, build. Code review: two launch page fixes; four minor notes in the decision log.
- Role checks on dev (SQL as each person): CASWJ staff and Contributor refused by launch_facts, tick and untick (42501), see 0 ticks and 0 admin feedback; System administrator allowed. Browser checks as non-admin roles not scripted: they need a sign-in code.
- Checkpoint 3 (Dillon, 2026-11-15): production dry run listed only 20261112000007; applied; verified read-only. CLI linked back to dev. Merged to main and pushed as 0.23.0.
- Help guides (Dillon, 2026-11-15: not now). Out of date: administrators.md (Launch page in the menu; Feedback count in the menu) and getting-started.md (icons on problem messages and status labels). Also still out of date from 0.19.0: venue setups (administrators.md), Setup choice (ao-members.md).
- Release row 0.23.0 added in dev. Style Guide page: TBL-03 class `.table .num`, BTN-08 icon 18px (version 24).
- Branch cleanup (Dillon's OK): 20 claude/* branches deleted from GitHub; 12 were on main or held stale notes, 8 parked ones saved first as archive/<branch> tags with backlog issues #34 to #41. Left: claude/phase-5-agenda, claude/draft-style-batch-2, claude/draft-email-reminders (Steps 2 to 4) and this session's branch. PR #32 shows as merged.
- Process changes approved 2026-11-15 written into CLAUDE.md (wording approved in the question window): now.md is the Now block, progress.md the only status file with a Progress line, phase plans link there, decisions written over old wording, three closing sections in criteria docs and the status "Shipped, checks open", about 3 unmerged branches, /code-review before every Checkpoint 3, standard skills, ship checks, session length.
- Next: Step 2, P5.1 board meetings, in a fresh session from main.

## 2026-11-15 · P5.1 · Board meetings · criteria

- Changed: merged main into claude/phase-5-agenda (conflicts in Sidebar.tsx and four docs, both sides kept); board meetings migration renamed 20261114000001 to 20261115000001 (main's fishbone migration uses 20261114000001). Criteria rewritten with the 2026-11-12 Checkpoint 1 answers, two new answers (old agenda tables read-only at 5.1's ship; board seats marked per position, with a new Board Member position), and the three closing sections. Checkpoint 1 approved by Dillon (question window). decision-log, progress.md, now.md updated.
- Verified: no conflict markers left; docs only, no code changed beyond the migration rename and two comments naming it. Tests not run (next session changes the code).
- Next: "P5.1 · Board meetings · build" from claude/phase-5-agenda: change the built-ahead code to the approved criteria, then Checkpoint 2. main's docs/now.md still shows the step before this one until the branch is merged.

## 2026-11-15 · P5.1 · Board meetings · build

- Changed (branch claude/phase-5-agenda): migration 20261115000001 rewritten to the approved criteria. New positions President, Vice President, Board Member; positions.board_seat (those three plus Secretary, Treasurer). Managers: current CASWJ President, Vice President, Secretary, Treasurer, plus system administrators; readers: board seat holders; meetings.manage dropped, reports.board_read not used. Only the President, or an administrator "for the President", approves agendas (date no later than the meeting). Minutes approval is a roll-call vote (board_minutes_votes, board_minutes_vote_members): motion, mover and seconder (two different seat holders), each seat holder's vote, Passed or Failed recorded by the manager; the roll call must equal the seat holders on the vote date. Action item owners can be typed names; only account holders appear in my_board_actions(). Pages, print pages, menu flag ("Board meetings" for readers), Onboarding setup "Board seat" label and wording, permissions matrix, data dictionary, decision log updated.
- Found while testing: position-based access now also needs current portal access (a suspended person with a current position read meetings before the fix). The seed makes Sample Admin the CASWJ Treasurer, so on dev the admin is on the roll call.
- Verified: 313 database tests (15 for board meetings, covering the roles in criterion 31), 134 app tests, typecheck, build. supabase-postgres-best-practices applied to the migration (security definer with empty search_path, RLS checks wrapped in select, indexes on lookups). Not checked in a browser: the dev database does not have the migration yet.
- Next: Checkpoint 2 (dev dry run and apply of 20261115000001 only), then Playwright checks on dev and the role checks in the database (criteria doc, "How it will be checked"). The production lock script for the old agenda tables is written at Checkpoint 3 (criterion 29).
- Checkpoint 2 (Dillon, question window, 2026-11-15): `supabase db push --dry-run --remote` on caswj-portal-dev listed only 20261115000001 (no seeds, no roles); applied. Verified read-only (Supabase connector): 37 of 37 migrations match; the 8 board tables each have row-level security, 1 read policy, the audit and zz_view_as_guard triggers, no anon select, no insert for signed-in users, 0 rows; President, Vice President, Board Member, Secretary, Treasurer marked as board seats, none with onboarding; no meetings.manage key; meeting functions are security definer with an empty search path and not callable signed out. Note: `supabase db dump` needs Docker, which is not installed, so checks used the connector.
- Next: step 4 in docs/now.md (Playwright checks on dev as administrator; other roles as sample people in the database; one push for a preview).
- Role checks on dev (2026-11-15), as sample people in one database block that rolled back by design (nothing kept; checked after): President approves; Vice President and Treasurer refused agenda approval; Secretary, VP, Treasurer, President manage; Board Member reads but does not manage, sees no draft minutes and gets no roll call; roll call is exactly the 5 seat holders; wrong roll call refused; Failed vote keeps the draft; Passed locks it and readers see it with the vote; AO Chair with a non-seat CASWJ position, Board reviewer only, action owner without a seat, and former member read nothing; owner sees only their own item and cannot mark the typed-name one; Board Member whose position ended yesterday reads nothing and drops off the roll call; signed out refused.
- Browser check on dev as administrator (Dillon signed in): added a meeting; two items with planned times 7:00, 7:15, end 7:35 pm; guest presenter; document link; "Approve for the President" locked the agenda; minutes v1, Failed vote (1-2) kept the draft; v2, Passed vote (2-0, 1 abstain) locked it with names; action items for an account holder and a typed name (both shown Overdue; both owners at once refused); agenda and minutes print pages; Onboarding setup shows "Board seat" on the 5 positions; no console errors. Fixed one wording repeat in the approval history ("Agenda approved on <date>"). Test meeting and the three temporary seat positions deleted from dev afterwards (board tables back to 0 rows).
- Local dev server: sign-in codes failed ("fetch failed", certificate not verified, UNABLE_TO_VERIFY_LEAF_SIGNATURE) because Node did not trust a certificate that is in the Windows store. .claude/launch.json now starts the dev server with NODE_OPTIONS=--use-system-ca. No portal code changed for this.
- Next: one push for a preview, then Dillon's preview check and Checkpoint 3 (production migration, old agenda tables lock script, merge, push).
- Preview check (Dillon): View as has no "Board Member" choice; it offers only AO Chair and Vice Chair positions. Instead, set up on dev (sample data, to remove after Checkpoint 3): Sample Board Reviewer = CASWJ President, Sample Staff = Secretary, Sample Volunteer = Board Member; "Sample board meeting (November)" (approved agenda, two minutes versions, Passed vote, two action items) and "Sample board meeting (December)" (draft agenda). Dillon uses View as, A person, Sample Volunteer. Dillon's own "CASWJ Board meeting" on the preview left alone.
- Dillon decided (question window): Board Members see agendas only once approved. Built: migration 20261115000002 (read policies on agenda items, documents, and history), pages show "Agenda not approved yet" and hide "All changes" for non-managers; new database test. 314 database and 134 app tests, typecheck, build pass. Not applied: Checkpoint 2 for 20261115000002 next.
- Checkpoint 2 for 20261115000002 (Dillon): dry run listed only that file (no seeds, no roles); applied. Verified as Sample Volunteer (rolled back): November agenda 3 items and 1 document, December draft 0 items, history only agenda_approved and vote_recorded, minutes only approved version 2; 38 migrations, latest 20261115000002. Pushed once to refresh the preview.
- Dillon checked the preview (administrator, and View as Sample Volunteer): looks right. Checkpoint 3 preparation moves to a fresh session, "P5.1 · Board meetings · ship".

## 2026-11-15 · P5.1 · Board meetings · ship

- main had not moved, so no merge. Typecheck, 314 database and 134 app tests, build pass before the review.
- /code-review (high): 7 findings. Dillon chose "fix now" (question window). Migration 20261115000003 fixes 6 (decision log); one left as is (readers see votes on draft minutes). Now 315 database and 134 app tests, typecheck, build pass. supabase-postgres-best-practices applied (security definer, empty search path, access check wrapped in select).
- Checkpoint 2 for 20261115000003 (Dillon): dev dry run listed only that file (no seeds, no roles); applied; verified read-only: 39 migrations, latest 20261115000003; the 7 functions security definer, empty search path, not callable signed out; the old move_agenda_item(uuid, boolean) is gone. The Move up/down buttons were not clicked in a browser after the change (database test covers the function).
- Criterion 29, read-only look at production (caswj-portal-prod): agendas 11 rows, agenda_sections 129, agenda_items 452, templates 2, template_sections 26, template_items 75, goals 0. All seven: row-level security off, no policies, all privileges (including truncate) for anon and authenticated. Lock script supabase/production/agenda-tables-lock.sql keeps select only; undo agenda-tables-lock-undo.sql. The other five "Allow all" tables (event_tasks, events, performances, settings, template_tasks) have row-level security on with an "Allow all" policy and all privileges for anon and authenticated; left alone.
- Version 0.24.0; release row in docs/progress.md.
- Checkpoint 3 (Dillon, question window, 2026-11-15): production dry run listed only 20261115000001, 000002, 000003 (no seeds or roles); production had no position named President, Vice President or Board Member; applied. Verified read-only: 39 migrations, latest 20261115000003; no signed-out grants on board tables; the 5 board seat positions marked. CLI linked only in this worktree; linked back to dev afterwards.
- Lock script run on production. Verified: anon and authenticated hold only select on the seven tables; with both public keys (legacy anon and publishable) a read of agendas returns 200 and 11 rows; an update of agendas, agenda_sections, templates, goals and a delete on agenda_items (filters matching no row) are refused, 42501 permission denied. Issue #25 closed.
- Backlog: #42 old agendas import; #43 the five other "Allow all" tables (Dillon chose a backlog issue).
- Help guides (Dillon, 2026-11-15: not now). Out of date: board-reviewers.md and administrators.md do not describe the Board meetings page, President's agenda approval, minutes vote, or the President, Vice President and Board Member positions (Onboarding setup "Board seat").
- Next: Step 3, style batch 2, in a fresh session from main.
- Progress page republished (version 7). All After shipping boxes ticked; Help guides declined for now, so 5.1 stays "Shipped, checks open" in progress.md. Sample board data removed from dev (3 seats, 2 sample meetings and their rows); Dillon's "CASWJ Board meeting" left. Vercel caswj-portal and caswj-portal-prod built 3ca4769; /meetings signed out redirects to sign-in.

## 2026-11-15 · Style batch 2 · Tables and lists · criteria

- Checked out claude/draft-style-batch-2 and merged origin/main (0.24.0, 5a2ab49); clean merge.
- Wrote Dillon's 8 Checkpoint 1 answers (docs/tasks/task-style-batch-2-checkpoint-1-answers.md) into docs/tasks/task-style-batch-2-criteria.md: 2.6 edit column on every width; 3.3 circle avatars (Part 6 to be updated in the build); 3.5 panel tint on row hover (Part 6 exception); 4.2 border stays. Added the required "What could go wrong" and "After shipping" sections.
- New since the draft: the 0.24.0 Meetings list also opens an edit page (access.manages). Dillon (question window): not now; issue #44.
- Checkpoint 1 approved by Dillon (question window), 2026-11-15. Nothing built, no database change.
- Rechecked after the merge: the facts hold; globals.css line numbers in the criteria have moved by about 16 lines.
- Next: Step 3 build, in a fresh session on claude/draft-style-batch-2. Progress page not republished (only at Checkpoint 3 or before a new draft).

## 2026-11-15 · Style batch 2 · Tables and lists · build

- Built in the criteria session (the branch was checked out there; Dillon said "go"). Version 0.25.0. Commits 48e7abc, b75606e; pushed for preview.
- BTN-10 .icon-btn; TBL-06 td.row-edit on People, Metrics, Roles (administrators; narrow last column from 768px, top right on phones); CRD-09 .row-list on Profiles and Home (circle avatars, hover tint; .profile-list, .profile-row, .role-rows removed); CRD-03 .card-link on Help (link name is the guide title); LDG-04 .skeleton with loading.tsx on People and Person.
- Verified: typecheck; 315 database and 134 app tests; build. Measured on a local test page with the real tokens.css and globals.css and sample names (in-app browser and Playwright, 390px and 1400px): button 44x44, 20px icon, accessible name "Edit" plus name; on phones 10px inside the row border, no overlap with the select box, a long name or email; no label line; desktop edit column 68px; row list padding 12px 8px, gap 12px, no bullets, circle avatars, hover tint; Home last row no divider; linked card one link with the heading inside, hover lifts 2px with the shadow, border unchanged, arrow 4px; reduced motion: no lift, no arrow move, skeleton still mist; skeleton shapes hidden, status "Loading people".
- Found while measuring: in the People grid row the edit cell was placed against the grid area (71px from the edge); fixed with grid-column: auto.
- /code-review (high), 7 findings: Help link names fixed (Dillon); the rest are notes for Checkpoint 3. Dillon accepted that the People heading moves 8px for administrators when the page arrives (the Register button), criterion 5.8 met for non-administrators.
- Not done yet: Dillon's preview check (including a non-administrator view, and Slow 4G before and after), Playwright role checks on dev, Checkpoint 3, release row, Style Guide page edit (CRD-03 hover border text), Help guides offer, issue #1 F1 tick, Progress page.

## 2026-11-15 · Style batch 2 · Tables and lists · ship

- Dillon checked the preview (administrator): looks good. The non-administrator view was not signed in; the pencil is rendered on the server only for administrators (each page's existing check).
- Checkpoint 3 (Dillon, question window): shipped. main fast-forwarded to 3cd84a6 and pushed; Vercel caswj-portal and caswj-portal-prod built 3cd84a6; portal.wjarts.org shows 0.25.0; /people signed out redirects to sign-in. No database change.
- Style Guide page republished (version 25): the CRD-03 hover rule no longer sets a navy border (a later rule on the page already kept it; now the source matches). Only those two CSS lines changed.
- Help guides (Dillon: not now). Out of date: administrators.md does not mention the pencil edit button on People, Metrics and Roles.
- Issue #1: F1 noted done with 3cd84a6 (F2 to F5 stay open). Progress page republished (version 8).
- Code review notes left as is (Checkpoint 3 report): the phone pencil needs :has() (old browsers show a plain line); Metrics' pencil column is past the right edge on about 900px windows until scrolled; circle avatars in lists, rounded squares on the profile page; the Person skeleton writes its own breadcrumb; Profiles rows sit 8px further right.
- Next: Step 4, email reminders criteria review, in a fresh session from main.

## 2026-11-15 · Step 4 · Email reminders · criteria

- Branch claude/draft-email-reminders: origin/main (0.25.0, 8f2686f) merged in cleanly.
- Code facts rechecked against main: my_checkin_reminders now lives in 20261111000002_view_as.sql (0 to 7 day window fixed); Board meetings added action items with owner and due date (0.24.0); still no mail package, no vercel.json or cron, no secret key in app/ or lib/; Profiles are public cards, no personal settings page.
- Dillon (question window): two parts (Part 1 now, Part 2 personal reminders next); personal reminders are about a portal item the person can see, plus a date and an optional note; people change the frequency of their own personal reminders only; Board action item reminders later (issue #45).
- Criteria rewritten with every answer, the profile opt-out removed (decision 8), the three closing sections added, the retention entry wording included. Checkpoint 1 approved, including nodemailer.
- Not checked: Google SMTP sending limit, Vercel Hobby scheduled-job limits, whether any rule requires a turn-off link. All listed under "Before build".
- Next: Part 1 build, only when Dillon says to start.

## 2026-11-16 · Step 4 · Email reminders Part 1 · build

- Before build: Google Workspace SMTP allows 2,000 messages a day per account (third-party summaries of Google's page); Vercel's free plan runs a scheduled job once a day, within the set hour. Both fit.
- Built (branch claude/draft-email-reminders, 0.26.0): migrations 20261116000001 (settings, ticks, log, narrow run functions), 000002 (log history administrator-only; annual section names), 000003 ("Send me a test email", Dillon's choice 2026-11-16). nodemailer added. /reminders (log, retry), /reminders/settings (switches, timing, weekly day, dev test list, onboarding positions, test email, run key, history), /reminders/send (preview, note, send), role ticks on each role's page, links on check-in, annual and onboarding pages, /api/reminders/run plus vercel.json (12:00 UTC daily). Draft Help section in administrators.md for review at Checkpoint 3.
- Checkpoint 2 (Dillon, three times): each dry run listed only the expected file, no seeds or roles; applied; verified read-only (42 migrations, Paused, no ticks, empty log, environment development, only the two run functions callable signed out).
- Verified: 17 reminder database tests and the full database suite; 141 app tests; typecheck; build.
- Not done yet: Dillon's manual steps (app password, Vercel settings), the preview check and test email, Playwright role checks, /code-review, Checkpoint 3.

- Dillon's manual steps: new app password for portal@wjarts.org; REMINDER_SMTP_USER and REMINDER_SMTP_PASSWORD in Vercel caswj-portal (Production and Preview). Test email from the preview arrived and looked right (Dillon). The log showed one earlier try skipped on dev (address not yet on the test list), then sent.
- Role checks on dev in the database as Sample Test WJYT Volunteer (sign-in codes cannot be entered), rolled back: no settings, ticks, log lines or history visible; saving settings refused. Signed out with a wrong key: the run is refused.
- /code-review (high), 10 findings. Dillon chose "fix now": migration 20261116000004 and page fixes (8 fixed); onboarding emails keep the adult's name and the three build numbers approved (2); one simplification skipped. 474 tests pass; build passes.
- Checkpoint 3 (Dillon): production dry run listed only 20261116000001 to 000004 (no seeds or roles); applied; verified read-only: 43 migrations, Paused, no ticks, empty log, no run key, only the two run functions callable signed out. CLI linked back to dev. Help guide section shipped as written (Dillon).
- Production switch-on (Checkpoint 4) waits for Dillon: Vercel settings on caswj-portal-prod, a run key from the live Reminder settings as CRON_SECRET, role ticks, a test email, then On. The dev daily run also needs a run key from the dev Reminder settings as CRON_SECRET in caswj-portal before it does anything.
- Next: Step 5, email reminders Part 2 (personal reminders), in a fresh session from main.
- Shipped: main fast-forwarded to eac0c99 and pushed; Vercel caswj-portal and caswj-portal-prod built; portal.wjarts.org shows 0.26.0; /reminders signed out redirects to sign-in; /api/reminders/run without the key answers 401. Progress page republished (version 9).

## 2026-11-16 · Step 5 · Email reminders Part 2 · criteria

- Started from main (0.26.0, f3eed2b). Read Part 1's migrations 20261116000001 to 000004, lib/reminders/, the /reminders pages and /api/reminders/run so Part 2 reuses the same log, sender, dev test list, daily run and retry.
- Dillon (question window): add reminders on My reminders only; personal reminders get their own On/Off switch; administrators see log lines without the note; a reminder pauses when access ends and restarts when it comes back (not the recommended "stops for good"); build numbers approved (20 active, 7-day once catch-up, one email per item per day, 1-year deletion).
- Criteria 26 to 45 written with the three closing sections for Part 2; Part 1's closing sections relabelled "(Part 1)". Checkpoint 1 approved.
- Build note: access checks today use the signed-in person; the scheduled run needs person-input versions without loosening the signed-in ones (listed under "What could go wrong (Part 2)").
- Not done: Progress page not republished this session (progress.md updated); no code, no database change.
- Next: Step 5 build, only when Dillon says to start.

## 2026-11-16 · Step 5 · Email reminders Part 2 · build

- Dillon: start build; built here in one session with one review at the end (plan docs/superpowers/plans/2026-11-16-personal-reminders.md).
- Built: migration 20261116000005_personal_reminders (table, personal switch, log type, picker, add/change/remove, daily run, retry, personal_reminders_on); lib/reminders/personal.ts; personal email wording in lib/reminders/email.ts; /my-reminders page and actions; Personal reminders switch on Reminder settings; sidebar link; draft "My reminders" section in docs/guide/getting-started.md (the Help test needs every menu page; Dillon reviews at Checkpoint 3).
- How access is checked by the daily run: app.personal_state_for sets the sign-in claim to the owner for one call and restores it (checked on dev: auth.uid() reads request.jwt.claim.sub first).
- Verified: 349 database and 146 app tests; typecheck; build. Checkpoint 2 (Dillon): dry run listed only 20261116000005, no seeds or roles; applied; read-only check (44 migrations, RLS on, 1 owner policy, history and View-as triggers, 0 rows, Paused, nothing new callable signed out). Browser on localhost:3000 against dev, signed in as Dillon: add (weekly, note), change (daily, new note), Personal reminders switch off and on with history sentence, 375 px with no sideways scroll, remove; no console errors; dev history rows hold no note. The test reminder is removed.
- Roles other than administrator: checked by the database tests as sample people (owner only, picker visibility, Chair onboarding items, contributor none, signed out refused); no sign-in codes needed.
- Not done: /code-review, supabase-postgres-best-practices check, Checkpoint 3, Help guide offer (getting-started draft, administrators guide switch line), Progress page republish.

## 2026-11-16 · Step 5 · Email reminders Part 2 · ship

- /code-review (high) on the branch, with the plan's Review Focus. app.personal_state_for checked: every identity helper reads only auth.uid(), which reads request.jwt.claim.sub first, so swapping the claim for one call is enough; the claim is put back on error too. 8 findings: Dillon chose "fix the 3 bugs". Migration 20261116000006: a failed one-time reminder can be retried (the run marks it Sent when it claims the line); the picker lists each onboarding item once; a reminder on an annual report section whose year is no longer current ends as Done (Dillon's choice). 3 new tests fail without the migration and pass with it. The 5 small items are in issue #46.
- supabase-postgres-best-practices: no findings. Dev security advisor: only the expected "security definer callable" notices (the run functions signed out; the page functions signed in).
- Checkpoint 2 (Dillon): dev dry run listed only 20261116000006; applied; read-only check: 45 migrations, Paused, fixes present, nothing new callable signed out.
- Checkpoint 3 (Dillon): 352 database and 146 app tests, typecheck and build passed. Version 0.27.0. Production dry run listed only 20261116000005 and 000006, no seeds or roles; applied; read-only check: 45 migrations, emails_on false (Paused), personal_on true, 0 reminders, row-level security on with 1 policy, no signed-out access. CLI linked back to dev. main fast-forwarded to 0da40da and pushed. Live: portal.wjarts.org shows Version 0.27.0 (0da40da, production); /my-reminders signed out redirects to sign-in; /api/reminders/run without the key answers 401.
- Help guides (Dillon: ship both as written): "My reminders" in getting-started.md; the Personal reminders switch line in administrators.md. Launch checklist step 10a notes the switch. Progress page republished (version 10).
- Not checked: a signed-in look at /my-reminders on production (nothing to see while no one has reminders; the dev browser check covered the page).
- Next (Dillon, question window): Step 6, lock the five old tables still writable with the public key (#43), starting with criteria in a fresh session from main. Production switch-on (Checkpoint 4) whenever he wants; personal reminders go out from then too.

## 2026-11-16 · Step 6 · Old tables lock · criteria

- Read issue #43, supabase/production/agenda-tables-lock.sql and its undo, tools-access.sql, the decision log and the 5.1 ship notes. The portal's code does not use events, event_tasks, performances, settings or template_tasks (searched app, lib, components, supabase). No production query this session.
- Dillon (question window): read-only (rows kept); no tool he knows of still saves to them; release 0.27.1.
- Criteria: docs/tasks/task-step-6-old-tables-lock-criteria.md. Checkpoint 1 approved by Dillon, 2026-11-16. Nothing built, no database change. Branch claude/infallible-lovelace-7c62e4, not pushed.
- Progress page not republished (next republish at Checkpoint 3).
- Next: Step 6 build in a fresh session on this branch: read-only production look (criterion 1), lock and undo scripts, /code-review, supabase-postgres-best-practices, then Checkpoint 3 (production run, verify, 0.27.1, close #43).

## 2026-11-16 · Step 6 · Old tables lock · build and ship

- Read-only look at caswj-portal-prod (criterion 1) matched the criteria: rows 2, 36, 2, 0, 91; newest row 2026-03-31 (a task completed 2026-04-01); row-level security on with one "Allow all" policy each; anon and authenticated held every privilege (ACL arwdDxtm); no grant to PUBLIC; no column grants; triggers zz_view_as_guard plus foreign key triggers.
- Wrote supabase/production/old-tables-lock.sql and old-tables-lock-undo.sql (same pattern as the agenda tables). Version 0.27.1. /code-review (low): no findings. supabase-postgres-best-practices: least privilege, one short transaction; fine.
- Checkpoint 3 (Dillon): script run on caswj-portal-prod. Verified: anon and authenticated hold only SELECT (ACL rm, maintain kept as on the agenda tables); GET events with the public key 200, 2 rows; no-match update and delete on all five tables refused with 42501; row counts unchanged; signed-in Home and Board review load on portal.wjarts.org as administrator.
- Help guides: no screens or permissions changed; Dillon chose no update.
- main fast-forwarded and pushed; #43 closed; Progress page republished (version 12).
- Not changed (noted, out of scope): the public schema's default privileges still give anon and authenticated every privilege on new tables created by postgres; portal migrations revoke per table.
- Next: Dillon picks the next step from Parked.

## 2026-11-16: Step 7 · Style batch 3 · criteria

- Changed: Step 7 (Style batch 3, brand chart palette, issue #40) is under "Now" in docs/now.md and out of Parked. Draft resumed from tag archive/draft-style-batch-3, merged into branch claude/style-batch-3-criteria-964286 (main 0.27.1). Facts checked against today's app/globals.css, app/tokens.css, components/TotalsCharts.tsx and docs/design-system.md: all still hold; the chart comment moved to line 1420.
- Decided by Dillon (question window): full scope (colors plus dashed second line); 6px dash, 4px gap, 8px squares; meter track stays #e3f4f3; annual summary bars included.
- Decided too: CHT-04 legend key is a dashed line with a small square; CHT-01 end label hidden with one series.
- Checkpoint 1: Dillon approved the criteria 2026-11-16. Next: the build session, from branch claude/style-batch-3-criteria-964286 (or main with this branch merged). Progress page republished (version 14).
- docs/progress.md updated; Progress page republished (version 13). Issue #40 retitled as the active step with a comment. Portal Style Guide page opened for Dillon.
- No code, no database change.
- Built (same session, Dillon: "start the build"): app/globals.css chart rules on brand tokens, series 2 dashed 6 4, dash-square-dash key; components/TotalsCharts.tsx square points for series 2 and no end label with one series; summary per-organization bars teal. Docs: design-system.md, design-system-tokens.json, style-guide-audit.md, decision log.
- Verified: typecheck; npm test (352 db, 146 app); next build. Playwright-style test page (built-in browser, real tokens.css and globals.css, sample data) at 1400px and 390px: every color in 1.1 to 1.4a, dasharray 6px 4px on line 2 and none on line 1, 4 squares and no circles for series 2, squares same size as dots, end labels 2 with two series and 0 with one, key 22px with a 6px square, focus ring navy 2px on a square by Tab, text contrast 7.03 / 11.35 / 17.74, no sideways scroll at 390px. `npm ci` was needed first (worktree lacked nodemailer from 0.26.0).
- Not done: Dillon's signed-in look on dev after a push; /code-review; Checkpoint 3; Help guide offer (no guide shows the charts, to confirm at the checkpoint).
- /code-review (high) on main...HEAD: 7 findings. Fixed 5: end label counts lines actually drawn (an earlier period with no values no longer counts); `.key-line` gets flex: none so keys never shrink; comment tying the key to the 6 4 dashes; chart-q5 gets its own value #008f94 so the amount ramp still goes light to dark; stale line pointer in the audit. For Checkpoint 3: chart-s3 to s6 in design-system-tokens.json now follow the approved brand order (pink, navy, light blue, orange), wider than the criteria. Skipped: an app test for squares and the end label (criteria accepted the test-page check).
- Checkpoint 3 (Dillon): shipped as 0.28.0, merged to main and pushed. #40 closed. Progress page version 15. Help guides: none describe the changed charts (board-reviewers.md mentions only the score bands, unchanged). Role checks: no permission or server change, so none run; charts look the same to every role that can open Reporting and the annual summary.
- Next: Dillon picks the next step from Parked. Open for Step 7: Style Guide page rows for CHT-01 to CHT-04 and CHT-07 (read-only Review session does not republish; do it in the next working session), and Dillon's signed-in look on production.

## 2026-11-16, Step 7 checks closed

- Style Guide page republished (version 26): CHT-01, CHT-02, CHT-03 and CHT-04 captions say "in the portal since 0.28.0" (CHT-01 "with CHT-07"); the CHT-04 key on the page is now dash, square, dash, matching app/globals.css `.key-s2`; the P-06 row says built 0.28.0; the 2026 review line "None are built yet" now lists what is built (P-04, P-05, P-09, P-10 partly, P-06). Checked by reading the published version back.
- Dillon's look: no charts on production, because production has no report data yet (charts hide when there are no goals, attendance or earlier period). On the dev site (caswj-portal.vercel.app, Reporting, WJS 2026, annual summary) Dillon: looks right.
- Backlogged: #47 larger chart dots and squares on phones; #48 busy spinner (LDG-01) on everything that loads after a click, especially the Reporting drop-downs and loading a report.
- Progress page not republished (not a ship; next at Checkpoint 3). Noticed, not changed: the Style Guide page's brand chart ramp chart-q5 is #4ebfae, while the code uses #008f94 since the 0.28.0 review fix.
- Next: Dillon picks the next step from Parked.

## 2026-11-16: Step 8 · Chart points · criteria

- Changed: docs/progress.md updated before the draft (Step 8 row, #47 and #48 in the backlog table); Progress page republished (version 16). Wrote docs/tasks/task-chart-points-criteria.md. docs/now.md, docs/decision-log.md updated.
- Found: the attendance chart is an SVG in a 520 by 240 viewBox stretched to the card, so its 8-unit points are about 5px on a 390px phone and about 14px on desktop. One multiplier cannot hold one size across 360 to 767px, so the build may use a few CSS width steps (criterion 1.3, Claude's call).
- Decided by Dillon (question window): CSS on phones only; about 10px points; starts at 767px and below; CHT-04 key unchanged. Checkpoint 1: approved as written.
- No code, no database change, nothing pushed.
- Next: the build session "Step 8 · Chart points · build" from branch claude/step-8-chart-points-criteria-8ab4b6. After shipping: Style Guide page (version 26) CHT-01 note.
- Built (same session, Dillon: "start the build"): app/globals.css only. `--chart-point-scale` on `.chart` in four width steps; `.dot-s1`, `.dot-s2` scale around their own centers. Key comment updated. docs/design-system.md CHT-01 row, criteria build record, progress.md (Built, not shipped), now.md, decision log.
- Verified: test page (built-in browser, real tokens.css and globals.css, portal layout) at 360 to 1400px: points 9.0 to 11.9px from 360 to 766px, unchanged at 768 and 1400px, centers moved 0px, key, bars and meters unchanged; Tab to a square at 390px shows the navy ring. typecheck; npm test (352 db, 146 app); next build. This worktree needed `npm ci` first (nodemailer was missing from node_modules; no package change).
- Not done: /code-review; Checkpoint 3; Dillon's look on his phone on dev after the push; Style Guide page CHT-01 note.
- /code-review (high) on main...HEAD: 4 findings. Fixed 3: steps now go by the chart's own width (container query) instead of the screen width, so padding changes can't push points out of 9 to 12px; five steps with margin (the 600px edge was 9.02px); `screen` only, so print is unchanged. Fixed 1 by noting it: the measurements were scripted in the built-in browser, not Playwright (not installed). Re-measured 9.3 to 11.8px from 360 to 766px; desktop unchanged; typecheck, npm test (352, 146), next build pass.
- Fixed my own slip: a doc script had cut the criteria doc's last sections (Out of scope to After shipping) in c1f1f89 and 965e22b; restored from 637a5b0, with the build record kept.
- Checkpoint 3 (Dillon): shipped as 0.28.1, merged to main and pushed; #47 closed. Help guides: none describe the chart points. Role checks: no permission or server change, charts look the same to every role that opens Reporting.
- Next: Dillon picks the next step from Parked. Open for Step 8: Style Guide page (version 26) CHT-01 note in the next working session (the Review session never republishes); Dillon's look on his phone on the dev site.

## 2026-11-16, Step 8 checks closed

- Style Guide page republished (version 27): CHT-01 caption adds "points about 10px on phones since 0.28.1".
- Dillon checked the charts on his phone on the dev site: looks better. Step 8 is Done.
- Progress page republished (version 18). Docs committed locally on main, not pushed (docs only).
- Next: Dillon picks the next step from Parked.

## 2026-11-16, Step 9 · Loading feedback · criteria

Changed:
- docs/progress.md: Step 9 row and Progress line; Progress page republished (version 19 at the draft, version 20 at approval).
- docs/tasks/task-loading-feedback-criteria.md: Step 9 criteria, approved by Dillon at Checkpoint 1 as written (four decisions in the question window, all the recommended option).
- docs/decision-log.md, docs/now.md updated.

Found in the code (main 3f78d4a): 19 GET "choose" or "filter" forms with plain Open, Show, Filter or Search buttons (no spinner; full page reload), plus Board review Save and exit; skeletons only on People and Person; the Reporting drop-downs load nothing until Open.

Verified: docs only; no code, no database, nothing pushed.

Next: Step 9 build in its own session from main (merge this branch first or cherry-pick the criteria commit). Builder to confirm on dev that useFormStatus reports pending with next/form (criterion 1.4).

## 2026-11-16, Step 9 · Loading feedback · build

Changed (branch claude/step-9-loading-feedback-build-797be6, criteria commit cherry-picked):
- LDG-01: the 20 GET choose and filter forms use `next/form` (prefetch off) with the existing SubmitButton. Labels: Open, Next, Show → "Opening…"; Filter → "Filtering…"; Bulk assign selected → "Opening…"; Preview → "Loading preview…". Board review Save and exit → "Saving…"; SubmitButton takes an optional name and value so only the clicked one of Next and Save and exit spins. Forms are keyed by their search terms so Back shows the right choices.
- LDG-04: components/Skeletons.tsx; own shapes on the 15 pages in criterion 2.1, plus a board meeting (heading bar); the general skeleton on every other signed-in page, each page with its own loading.tsx (Dillon chose this in the question window: one app/(portal)/loading.tsx hid the page skeletons on a reload). Home and the parent pages Reporting, Annual report, Board review, Board meetings, Imports, Metrics and People moved into folder groups (addresses unchanged), so a parent's shapes never flash on a child page.
- Reporting: each of the four zones in its own Suspense boundary keyed by organization and period, each marked busy; one status line ("Loading the report").
- Docs: design-system LDG-01 and LDG-04 rows, loading-feedback F1, criteria 3.1 (Dillon's decision written over), decision log, progress, now.

Verified (dev data, administrator, scripted in the built-in browser on the dev server and a local production build; Playwright and a Slow 4G throttle were not available there):
- Criterion 1.4: useFormStatus reports pending with next/form until the next page arrives.
- All 20 GET buttons: spinner, busy label, disabled, aria-busy, in-app navigation, and the same address as the old plain form. Enter in the Profiles search does the same; Back restores the address and the field. Clicks before the page is ready fall back to a plain page load, as today.
- Save and exit: "Saving…" with the spinner, then Home. The Next + Save and exit pair cannot show on dev (one organization in the 2026 list).
- Reload: every page streams exactly its own skeleton (production build); shapes all hidden from screen readers; one status line each; headings at the same place (83px) on Reporting, Budgets, Contacts, Imports, People.
- Reporting: after Open the drop-downs stay, zones show skeletons then fill in one by one; the production filter keeps the numbers zone on screen (nothing typed is lost).
- Reduced motion: the served CSS turns the spinner only under no-preference and stops the skeleton under reduce; no new style.
- typecheck, npm test (352 db, 146 app), next build.
- Not checked: other roles signed in. No permission, data or server change; the skeleton files hold no data, so they are the same for every role.

/code-review (high): 7 findings. Fixed 4 (Dillon: fix the 4): zone skeletons marked busy; the Reporting page skeleton no longer draws zones before a report is chosen; prefetch off on the forms; the general skeleton reuses SkeletonPage. Left: a dev-only console warning on Reporting (TableCardLabels labels tables before the streamed zones hydrate; production quiet, labels kept); no automated test for the two-button spinner choice; a named SubmitButton on a GET form would rely on form data (no page does this).

Next: Checkpoint 3 (merge to main and push as 0.29.0), then the After shipping list.

## 2026-11-16, Step 9 shipped

- Checkpoint 3 (Dillon): shipped as 0.29.0; merged to main (fast-forward) and pushed (98795df); #48 closed. No database change.
- Help guides: Dillon chose not now. Out of date: the Getting started guide does not mention the busy spinner on Open/Filter buttons or the gray loading shapes (nothing it says is wrong).
- Open (After shipping, Dillon chose a fresh session): release row for 0.29.0 on the Releases page; Progress page republished from docs/progress.md (version 21); Style Guide page LDG-01 and LDG-04 notes (version 28); Dillon's look on dev on Slow 4G (Reporting: choose WJS and a period, Open; two other pages; one reload on his phone).
- The old criteria branch claude/step-9-loading-feedback-criteria-7fbc93 is now on main (cherry-picked); it can be deleted.

## 2026-11-16, Step 9 After shipping (Done)

- Release row 0.29.0 added on dev (Dillon: dev only, as before). Dev's list had stopped at 0.24.0 and production's is empty: backlogged as #49.
- Style Guide page version 28: LDG-01 and LDG-04 show where they are used (wording from docs/design-system.md).
- Progress page version 21, republished from docs/progress.md.
- Dillon's look on the dev site on Slow 4G (Reporting with WJS and a period, Open; two other pages; one reload on his phone): looks right.
- Step 9 is Done. Help guides still out of date as noted above (Getting started: spinner and gray shapes). Next: Dillon picks the next step from Parked.

## 2026-11-16, Step 10 Style batch 4 (fields), criteria (Checkpoint 1)

- Changed: docs/tasks/task-style-batch-4-criteria.md brought from tag archive/draft-style-batch-4 and updated to main 0.29.0 (85 selects in 34 files; Step 9's next/form filter forms and SubmitButton spinner, so the pressed chip shows LDG-01; skeletons must match the closed field; the three CLAUDE.md closing sections). docs/progress.md, docs/now.md, docs/decision-log.md updated. Issue #50 opened for FLD-15.
- Dillon's decisions (question window): FLD-15 own step later (#50); FLD-13 on all dropdowns; FLD-14 built now, he tests sign-in by hand on dev; BTN-11 on Metrics Status and Feedback Sent to, Kind, GitHub issue; Backspace slides digits left; People Status stays a dropdown. Checkpoint 1: approved as written.
- Pages: Progress page versions 22 (draft) and 23 (approved). Style Guide page version 29: cards sorted by ID number within each section (no content changed; same bytes, reordered). Dillon asked that the Style Guide be opened at every style review (saved to memory).
- Not verified: nothing built. The criteria commit is on branch claude/youthful-jones-4fb600, not merged or pushed.
- Next: Step 10 build session from main once this branch is merged (docs only), following the criteria; Dillon's sign-in hand test on dev before Checkpoint 3.

## 2026-11-16, Step 10 · Style batch 4 · build

Changed (branch claude/step-10-style-batch-4-build-5e91f0; commits 5833127, 41d742f):
- FLD-13 (Part A): app/globals.css, inside `@supports (appearance: base-select)`: brand chevron, white list, 44px rows, mist hover, bold chosen item with the deep-teal check, 200ms fade (none with reduced motion) for every select under `.field`, `.inline-form` and `.mapping`. No markup change.
- FLD-14 (Part B): components/CodeInput.tsx: six `aria-hidden` boxes over the one real input (id, name, label, autocomplete, inputmode, pattern, required, autofocus, busy lock and auto-submit kept). Box selection, arrows, Home, End, Backspace slides later digits left, Ctrl+A, double-click, paste, Clear code (BTN-05), early Sign in shakes and shows the FLD-08 line with the server's own message and sends nothing. Plain FLD-05 field without JavaScript.
- BTN-11 (Part C): components/ChipGroup.tsx (ChipGroup and FilterForm) on Metrics Status and Feedback Sent to, Kind, GitHub issue; one controlled hidden input per group; the pressed chip shows the LDG-01 spinner (SubmitButton stays still via a React context); links that keep the other filters until JavaScript runs. A filters row with chips wraps as a flex row.
- Unchanged (diff check against main is empty): app/(public)/sign-in/actions.ts, lib/auth/session.ts, proxy.ts, supabase/, package.json, package-lock.json.

Verified:
- typecheck; npm test (352 db, 146 app); next build. `npm ci` was needed (worktree had no node_modules).
- FLD-14 in Playwright (pre-installed Chromium) on the real sign-in page of a local production build, with a stub that records the form instead of sending it: every behavior in B.2 to B.13 (results in this session); auto-submit sends `code=123456` once; early Sign in or Enter sends nothing; touch tap; reduced motion (no caret blink, pop or shake); 320px and 390px boxes 40x50, no sideways scroll; the Sign in button sits at the same height before and after JavaScript.
- FLD-13 and BTN-11 as administrator in the built-in browser on a local production build (dev data): dropdowns 44px rows, check and bold on the chosen item, Escape keeps the value, Enter chooses, focus ring; closed fields measure the same with the block removed (People 238x44, Annual report and Profiles 323x44). Chips 44px, navy pressed, `aria-pressed`, keyboard Space and Enter, URL keeps the other filters with no parameter twice, wrapping at 390px.
- Not checkable from a session: sign-in with a real emailed code, phone autofill, VoiceOver, a browser other than Chromium (Dillon's hand test, checks 1 to 8).
- Note: a hidden browser pane gets no animation frames, so streamed pages never finish hydrating there; show the pane before scripted checks.

/code-review (high) on main...HEAD: 9 findings; Dillon chose fix all 9 (all fixed in 41d742f and re-checked).

Next: push the branch for a dev preview (ask first), Dillon's sign-in hand test, then Checkpoint 3 with the After shipping list in the criteria.

## 2026-11-16, Step 10 shipped and Done

- Dillon's sign-in hand test on the dev preview: all 8 checks pass.
- Checkpoint 3 (Dillon): shipped as 0.30.0; main fast-forwarded and pushed (4732412); #38 closed. No database change. Production and dev deploys succeeded.
- Help guides (Dillon: update now): Getting started sign-in step (code boxes, paste, Clear code), Administrators Feedback filters (chips), AO members Metrics filters. "Reviewed for portal version" left as it was (only these sections changed).
- After shipping, all ticked: release row 0.30.0 on dev (4732412; production per #49); Style Guide page version 30 (FLD-13, FLD-14, BTN-11 notes "in the portal since 0.30.0"); Progress page version 24; design-system, style-guide-audit, decision-log rows.
- The branch claude/step-10-style-batch-4-build-5e91f0 is merged and can be deleted (local and on GitHub).
- Next: Dillon picks the next step from Parked.

## 2026-11-16, Step 12 · FLD-15 rich text · criteria

- Dillon ran Steps 11 (Style batch 5, dark theme, #39) and 12 (FLD-15 rich text, #50) side by side, each in its own session, by name.
- Read the current code: written answers are plain text in `checkin_answers.body` and `report_answers.text_value` (3,000 limit, history tables), saved by `save_checkin_answer` and `save_report_answer`, shown in `AnswerField`, `ReportView`, the finalized snapshot (`app.build_snapshot`) and the PDF (`lib/annual/final-pdf.tsx`). No editor or sanitizer package.
- Dillon's choices (question window): every written check-in and annual answer; the full approved FLD-15 set; Tiptap (new package); a JSON document in four new jsonb columns, checked by the server action and the database, with a plain-text copy made by the database in the old column.
- Criteria written: docs/tasks/task-fld-15-rich-text-criteria.md. Approved at Checkpoint 1. Database change, so Checkpoint 2 applies at build.
- Updated now.md (Step 12 under Now beside Step 11; removed from Parked), progress.md, decision-log.md; Progress page versions 25 and 26.
- Not pushed or merged (branch claude/fld-15-rich-text-criteria-e6fc67). Expect to rebase onto whichever of Steps 11 and 12 merges first; both edit now.md and progress.md.
- Next: Step 12 build in its own session from main once these docs are on main.

## 2026-11-17, Step 12 · FLD-15 rich text · build

Changed (branch claude/step-12-fld-15-build-2ed729, from the criteria branch):
- lib/annual/rich-text.ts: the allow-list cleaner (cleanDoc), the plain-text copy (docToText, same format as the database), the compare key (docKey), docBytes/docTooBig (measured as Postgres stores jsonb), safeHref, wordCount. Format helpers carry the document (toForm, formKey, parseAnswer; new refusal bad_format).
- Migration 20261116000007_rich_text_answers.sql: four jsonb columns; app.rich_keys_ok, rich_inline, rich_lines, rich_text_plain (refuse anything outside B.2 with bad_format, make the plain copy); save_checkin_answer gains p_doc (default null, so old calls work); save_report_answer reads p_value.doc; history rows keep the document; app.build_snapshot adds "doc".
- components/RichTextEditor.tsx (Tiptap 3.32.2, loaded through next/dynamic by AnswerField only, about 125 KB gzipped), components/RichText.tsx (read-only, React elements only), ReportView and the PDF (lib/annual/final-pdf.tsx: Helvetica's own bold, italic and bold-italic faces; bullet shapes drawn; numbers 1, a, i). `.rte` rules at the end of app/globals.css, tokens only.

Verified:
- npm test (359 db, 162 app), typecheck, next build.
- Checkpoint 2 (Dillon): dev dry run listed only 20261116000007, no seeds or roles; applied; read-only check (46 migrations, columns, one 7-argument save_checkin_answer, helpers not callable signed out or signed in, RLS on, 4 earlier finals untouched).
- SQL on dev as sample people in a rolled-back transaction: WJS leader saves formatted check-in and annual answers (plain copy and history right); crafted script block, image, javascript: link, four levels and 30,001 bytes refused with bad_format; 3,001 plain characters refused with answer_too_long; no document works as before; WJYT leader, board reader and former member refused; new snapshot carries the document. Nothing left behind on dev.
- Browser as administrator on localhost against dev (built-in browser): old answers load without saving; 14 autosaves through the real server action, each history row with its document. Left on dev: the WJS October 2026 draft answer "Where CASWJ can help" now reads "Visit our site today" (sample data).
- Playwright (its own Chromium) on a temporary, uncommitted page rendering the real editor, at 1400, 390 and 320px: every toolbar button, Ctrl+B/I/U, toolbar arrows/Home/End with one tab stop, 44x44 buttons, navy focus ring, three list levels (disc, circle, square; 1, a, i), Tab and Shift+Tab, every Backspace rule in A.7, Enter on an empty item, indent 0 to 3 (84px), link row (bad address refused with FLD-08, no scheme gets https://, Escape returns to the text, Remove, mailto, ftp refused), plain-text paste of formatted HTML, word count, read-only view escapes text, no sideways scroll at 390 and 320 (toolbar wraps to two rows), reduced motion. PDF from the real renderer with sample data: fonts, link annotation, list markers and order checked from the file.
- Not checked by script: two-tab "Keep theirs" / "Use mine", reload of a typed answer, ReportView and the PDF on dev data, and non-administrator screens (their sign-in needs a code; their rules were checked in the database as sample people). The built-in browser stalled as a hidden background page, so these are in Dillon's hand check on the dev preview, as the criteria plan.

Notes for the checkpoint report:
- The criteria's "CASWJ staff (read-only) are refused saves" does not match today's rules: the sample CASWJ staff role can save any organization's answers (as monthly-checkins.test.mjs already checks). B.8 keeps permissions unchanged, so staff can still save.
- New copy: "There is too much formatting to save. Clear the formatting from part of the answer." (shown when a document is over 30,000 bytes).
- Ship order: apply the production migration before pushing main; the new code calls save_checkin_answer with p_doc.
- Dillon asked mid-step for annual report additions; backlogged as #51 (Parked).

- Paste test (Dillon asked, 2026-11-17): a long answer pasted with every format type. Plain-text paste (as first approved) dropped all formatting and brought Word's bullets in as "o" and "§" lines; Dillon chose to keep the allowed formatting (A.8 written over). Now checked in Playwright: Google Docs bold, italic, underline, links and nested lists come through; strike, code, highlight, fonts, colors, headings, quotes, images and javascript: links drop; nothing in the HTML runs; lists past three levels fold into level three; tables become one line per row; plain-text paste unchanged; about 1,600 to 3,500 characters paste in under 30 ms; over 3,000 characters is refused with the typing kept.

Next: Checkpoint 3 (merge to main and push, production migration first), then the After shipping list.

## 2026-11-17, Step 12 shipped

- Checkpoint 3 (Dillon, question window): production dry run listed only 20261116000007, no seeds or roles; applied to caswj-portal-prod; verified read-only (46 migrations, latest 20261116000007, four jsonb columns, save_checkin_answer with p_doc callable by signed-in users only, app.rich_text_plain not callable, RLS on, no documents yet). CLI linked back to dev. Version 0.31.0; main fast-forwarded and pushed.
- Help guide: AO members 1.3, new "Formatting written answers" section (Dillon: yes).
- After shipping, still open: release row 0.31.0 on dev (production per #49); Style Guide page FLD-15 note "in the portal"; docs/design-system.md FLD-15 "in code" and docs/style-guide-audit.md row; Progress page republished from docs/progress.md; Dillon's hand check on the dev preview (type a formatted answer, lists with Tab and Backspace, a link, reload, the annual report PDF, one try with VoiceOver). Also not scripted: two-tab Keep theirs / Use mine.
- Parked: issue #51 (annual report additions). Step 11 (dark theme) rebases onto this.

## 2026-11-17, Step 12 fixes (Dillon's hand check), branch claude/step-12-hand-check-fixes-c1e14c

Changed:
- components/RichTextEditor.tsx: Backspace at the start of a paragraph right after a list joins onto the list's last line (joinTextblockBackward; always handled, so the text never goes back into the list). Tab on the first item of a top-level list indents the whole list (0 to 3), Shift+Tab steps it back out first; the toolbar indent buttons do the same. A paragraph wrapped into a list hands its indent to the list (only on wrapping steps). Help line under the editor mentions the whole-list Tab.
- lib/annual/rich-text.ts: a top-level list keeps `indent` 1 to 3; nested lists and Tiptap's start/type attrs are dropped; plain copy unchanged. components/RichText.tsx and lib/annual/final-pdf.tsx draw the list indent (28px, 21pt).
- Migration 20261117000001_rich_text_list_indent.sql: app.rich_lines accepts attrs {indent 0..3} on a top-level list only. Version 0.31.1.
- Markdown lists ("- ", "* ", "1. "): could not reproduce a failure (dev server, production build, many positions); they do nothing only inside an existing list item. Dillon: "it did work originally, we're good".

Verified:
- npm test (360 db, 163 app; new tests for list indent in both), typecheck, build.
- Checkpoint 2 (Dillon): dev dry run listed only 20261117000001; applied; read-only check (decision log).
- Playwright (own Chromium) on a temporary page rendering the real editor, production build, real key presses: Backspace marker then join (also after a nested list, and an empty line after a list); "- ", "* ", "1. "; Tab on a first item to 3 then focus moves on; Shift+Tab 3 to 0 then paragraph; numbers too; three nested levels then focus moves on; Tab outside a list moves on; Enter on an empty item leaves the list; paste keeps only allowed formatting; no sideways scroll at 320, 390, 1400px. Temporary page and .playwright-mcp removed.
- /code-review (high): 6 found; 5 fixed, 1 skipped (no automated editor key test: it would need Playwright as a new package).

Next: Checkpoint 3 (production dry run and migration first, then merge to main and push as 0.31.1), release row 0.31.1 on dev, Progress page, Dillon's hand check; if it passes, Step 12 is Done.

## 2026-11-17, Step 12 fixes shipped as 0.31.1

- Checkpoint 3 (Dillon, question window): production dry run listed only 20261117000001, no seeds or roles; applied to caswj-portal-prod; verified read-only (47 migrations, latest 20261117000001, indented list accepted, app.rich_lines not callable by anon or authenticated, no documents yet). CLI linked back to dev. main fast-forwarded to 182c315 and pushed.
- Help guide: AO members 1.4, "Formatting written answers" (typing "- " or "1. ", whole-list Tab, Backspace join) (Dillon: yes).
- After shipping: release row 0.31.1 on dev; Progress page version 28. Open: Dillon's hand check on the dev site; if it passes, mark Step 12 Done in progress.md and now.md.

## 2026-11-17, Step 12 fixes round 2 (hand check of 0.31.1), same branch

- Dillon's hand check of 0.31.1: the Backspace join passed. Tab on a first bullet did not read as a level change (whole-list slide kept the disc), and Enter twice at level 2 left an empty bullet.
- Dillon chose (question window): Tab on a first bullet nests it as in Google Docs; Enter on an empty bullet ends the list at any level.
- Changed: components/RichTextEditor.tsx (lead items: nest on Tab, decoration hides the empty line, cleanup of emptied leads after a lift; Enter lifts fully out; Tab never passes three levels counting sub-levels; Backspace on a nested first bullet steps it out); lib/annual/rich-text.ts (isLeadItem; plain copy skips the lead line and its number); components/RichText.tsx, lib/annual/final-pdf.tsx, app/globals.css (no bullet, number or empty line for a lead); migration 20261117000002 (app.rich_lines, same rule). Version 0.31.2; AO members guide 1.5.
- Verified: npm test (361 db, 164 app), typecheck, build; Checkpoint 2 on dev (decision log); Playwright on a temporary page with the production build and real key presses: Tab on a first bullet to ○ then ■ then focus moves on; Shift+Tab back out with no empty bullet; numbered: a. then 1. in editor and read view; Enter, Enter at levels 1 to 3 and under a lead; Backspace join; "- ", "* ", "1. "; paste; 390px. /code-review (high): 7 found; 4 fixed, 3 skipped (old-Safari list counter, arrow keys can reveal the lead line by design, decoration walk on small answers).
- Next: Checkpoint 3 (production migration 20261117000002, then main) as 0.31.2, release row, Progress page, Dillon's hand check.
- Shipped as 0.31.2 (Checkpoint 3, Dillon): production dry run listed only 20261117000002, no seeds or roles; applied; verified read-only (48 migrations, lead copy right, helper not callable, no documents yet). CLI linked back to dev. main 8e8949a pushed. Release row 0.31.2 on dev; Progress page version 29. Open: Dillon's hand check of 0.31.2.
- Dillon's hand check of 0.31.2 passed ("good enough for me"). Step 12 Done in progress.md and now.md. Skipped review items (old-Safari list counter, arrow keys can reveal the lead line, decoration walk) are not tracked as issues.

## 2026-11-17, Step 11 Style batch 5 build ("Step 11 · Dark theme · build")

Changed:
- app/tokens.css: light tokens unchanged; new role tokens (fill-brand, on-brand, fill-strong, on-strong, on-accent, fill-action), `--caswj-focus`, status, chart and shadow tokens; THM-01 dark values in two identical screen-only blocks (data-theme="dark", and the device setting with no data-theme). Print stays light.
- app/globals.css: every color through tokens (only white-on-navy, cover art and the photo expand overlay stay literal, the same in both themes); one 2px focus ring; radius tokens (O-1); breakpoints only 767/768 and 560 (O-3); the select chevron is a mask in the text color; Appearance chip radios; wordmark switch.
- Migration 20261117000003_person_preferences.sql: table, own-row read by real sign-in, set_my_theme (refused signed out, during any View as, and for other values), audit trigger keyed by the person, zz_view_as_guard.
- Theme cookie caswj-theme: written at sign-in from the account and on save; cleared at sign-out; the root layout writes data-theme on <html>. Appearance group on your own profile (not during View as); My profile link in the menu (Profiles is no longer also highlighted there). Public pages show the navy or white wordmark by theme.
- Docs: design-system.md (THM-01 built, chart row, P-02, O-1 to O-3, NAV-04), design-system-tokens.json, data dictionary, permissions matrix, decision log.

Verified: typecheck; npm test (366 database, 175 app, including tests/db/person-preferences and tests/app/theme); next build. Local test page with the real tokens.css and globals.css (Playwright): every text pair 4.5:1 or more in both themes (lowest light 6.5:1 breadcrumb on panel; dark: primary gold button 8.3:1, secondary text 8.3:1, problem 13.9:1, status fills 11.7:1 or more); focus ring 13.6:1 or more on surface, page and shaded areas, white on navy 17.7:1; data-theme light wins over a dark device and dark over a light one; print with dark chosen draws light; no sideways scroll at 390px.
Not done: Checkpoint 2 (dev apply), role checks on dev, the moved-breakpoint look at old and new widths on the dev preview, /code-review, Checkpoint 3, Help guides offer.
- Checkpoint 2 (Dillon, question window): dev dry run listed only 20261117000003_person_preferences.sql (no seeds or roles); applied to caswj-portal-dev. Verified read-only: 49 migrations, latest 20261117000003; row security on; triggers person_preferences_audit and zz_view_as_guard; one own-row read policy; anon cannot read or call set_my_theme; no rows. Security advisor: only the expected note that signed-in people can call set_my_theme.
- Role checks on dev in the database as sample people, rolled back (no sign-in codes): Sample Test Chair starts with no row (Match my device), saves Dark, "blue" refused (bad_theme), direct insert refused; the administrator sees only their own row, cannot change the Chair's (permission denied), and during View as the save is refused (view_as_read_only) while their own Light still reads. Two history lines per the two saves.
- /code-review (high): 6 found. Fixed 3: collapse-button focus ring now has a white band so it shows over the navy menu; quick repeated theme choices only show the latest answer; only one wordmark preloaded. Kept 3: the root layout reads the cookie (every page dynamic; needed for no flash), a second Supabase client on the own profile page (harmless), sessions open at ship time get the saved theme at their next sign-in or save (accepted in the criteria).
- Version 0.32.0.
- Not done: the administrator browser check and Dillon's look on the dev preview (needs a push), the moved-breakpoint look at old and new widths on the preview, production migration, Checkpoint 3, Help guides offer.
- Shipped as 0.32.0 (Checkpoint 3, Dillon): production dry run listed only 20261117000003 (no seeds or roles); applied to caswj-portal-prod; verified read-only (49 migrations, latest 20261117000003, row security, both triggers, own-row policy, anon refused, no rows). CLI linked back to dev. main fast-forwarded and pushed.
- Done after shipping: release row 0.32.0 on dev; Help guides (Dillon chose to update): Getting started 1.4 (My profile, Light or dark appearance).
- Also done: Style Guide page version 32 (THM-01 built in 0.32.0, P-02 row Built, the page's own 3px teal rings now 2px navy), Progress page version 31, #39 closed.
- Next (After shipping), still open: Style Guide page THM-01 built; Progress page; close #39; the admin browser check and Dillon's look on the dev site (light, dark, Match my device; desktop and 375px; keyboard).

## 2026-11-17, Step 13 · Annual reports · build

Changed (branch claude/step-13-annual-reports-build-925cc1, criteria branch merged first, version 0.33.0):
- Part A: Profile page /organizations/[short_name]/profile (mission, privacy, AI as FLD-15 answers through AnswerField kind "profile"; channels checklist with the pink-bar follow-up note; documents PDF/DOCX 10 MB with versions, Replace and Remove). The Organizations list links each AO.
- Part B: migration 20261117000004 (org_profiles with a version per field, org_profile_history, org_documents, private org-documents bucket, finance_form_links, annual_reports.organization_snapshot, organization first in app.report_sections(), copy kept at submit, cleared on reopen, used by finals). 20261117000005: Chair and Vice Chair see the finance forms (Dillon). 20261117000006: the profile locks only while that report is open (code review).
- Part C: Organization section first in the report, Board screen (5-minute document links) and PDF (names only); finance form chips and a 900px frame in Financial compliance with the privacy note and "Open in a new tab"; administrators' Finance forms list on Report years; #55 placeholder.
- A renamed file is refused by the server action, which reads the file's first 8 bytes.

Verified: typecheck; npm test (373 database incl. tests/db/org-profiles, 179 app incl. tests/app/org-profile); next build. Dev: each dry run listed only its migration; read-only checks; security advisor shows no new kinds of warning. Role checks on dev as sample people (rolled back): Sample Test Chair edits WJS, is refused for WJYT and the WJYT bucket folder, and sees the forms after 000005; staff reads every AO, no edit, no forms; the WJYT contributor and a person with no role see nothing. Board reviewer checked only in the test database (no linked sample board person on dev). Administrator in the built-in browser on the dev server: profile autosave, placeholder shows and clears, channel ticks and note, PDF upload, renamed file refused, signed link opens, Organization section and Needs attention, finance form chip and frame (a wjarts.org-only form shows Google sign-in in the frame; the new-tab link is the way around), forms list add and turn off, PDF from the real renderer with the Organization section first.
Not checked in the browser: approve and submit keeping a copy (dev's WJS 2026 report was submitted before this step; covered by the database tests).
Dev sample data left: WJS profile answers, two sample PDFs, one finance form row "Sample form (event submission)", turned off.

/code-review (high): 8 found; 7 fixed (Dillon), 1 kept: a Chair calling add_org_document directly can skip the file-signature check (the database cannot read file bytes).

Next: Checkpoint 3, then production migrations 20261117000004 to 20261117000006 and the After shipping list (release row, Help guides offer, Progress page, Style Guide note, data dictionary and permissions matrix, close #51 and #55).
- Shipped as 0.33.0 (Checkpoint 3, Dillon, question window): production dry run listed only 20261117000004 to 000006 (no seeds or roles); applied to caswj-portal-prod; verified read-only (52 migrations, latest 20261117000006, four tables with row security and the View as guard, private org-documents bucket, organization first, no rows, save_org_profile not callable signed out, both fixes in place). CLI linked back to dev. main fast-forwarded to b4d5b26 and pushed. Open: the After shipping list.
- Done after shipping (Dillon chose to do it in this session): release row 0.33.0 on dev; Help guides updated (Dillon): AO members 1.6, AO Chairs 1.3, Administrators 1.6; data dictionary and permissions matrix; design-system FLD-15 and BTN-11 rows note the Proposed placeholder and finance form chips; Style Guide page version 33 (same notes, Proposed); Progress page version 35; #51 and #55 closed. Open: Dillon's hand check (Profile page, one finance form in Safari or on an iPhone, the Organization section in the PDF), the five finance form links on Report years, and approving the two Proposed styles at that look.

## 2026-11-17, Step 14 · 2027 calendar · criteria

Changed:
- docs/tasks/task-14-calendar-criteria.md drafted from Dillon's question-window answers: a season calendar in the portal (List, CAL-01 month grid as Proposed, Google embed as a backup tab), import from the YoY CASWJ Event Calendar sheet with preview and duplicate check, AO leaders propose Tentative events and administrators confirm, confirmed events pushed one way to the venue Google calendar and CASWJ Events, a "Plan marketing" link on every event. Database change (Checkpoint 2) and a new Google Calendar API connection.
- docs/now.md: Step 14 under Now, Step 13 as last step. docs/progress.md: Step 14 Drafted, Waiting on Dillon item 0. Progress page version 36.

Verified (read-only):
- YoY sheet: 43 rows for 2027; weekdays match dates; no same-venue clashes; its week numbers are 1 lower than the portal's rule (2 for Sunday events). calendar@wjarts.org has Art in the Park on 5/1/2027, the sheet has 5/22. Corner Building calendar holds weekly rehearsals on room resources. CVCU and Viridian calendars not opened (not subscribed).

Next:
- Checkpoint 1 (Dillon). Then "Step 14 · 2027 calendar · build" from main. Open at build time: the marketing planner address, Sky Island Quartet as an organization, CVCU and Viridian calendar IDs, the Art in the Park date.

## 2026-11-17, Step 14 · 2027 calendar · build

Changed (branch claude/step-14-calendar-build-fdae01, local commits, not pushed; version 0.34.0):
- Migration 20261117000007_season_calendar.sql: season_events with history, imports, Google sync records, calendar_partners, calendar_settings (Google sending Paused), venues.google_calendar_id; calendar.propose for the AO leader role; app.portal_week.
- Calendar page (List, CAL-01 Month, Google calendars), event page (details, status, Google state with Try again, change form, remove with reason, history), Add an event, Import events (CSV preview, venue matching, duplicates), Calendar settings (Google switch, CASWJ Events ID, marketing planner address, venue calendar IDs, partners). One-way Google push in lib/calendar/google.ts (no package; off production every copy goes to GOOGLE_CALENDAR_TEST_ID only).
- Administrators guide: a short Calendar section (the help test needs one for every menu page); offer the full guide update at Checkpoint 3.

Verified:
- npm test: 384 database (new tests/db/season-calendar.test.mjs) and 188 app (new tests/app/calendar.test.ts); typecheck; next build.
- Dev: Checkpoint 2 applied and checked read-only. The 43 2027 rows imported through the page and matched to the sheet row by row (organization, dates, venue, status, notes); the 9 open items are Tentative; Art in the Park 5/22 Confirmed; the 7 rows for 2026 skipped.
- Role checks on dev as sample people in a block that rolled back: an AO leader of WJS sees all 43, adds only for WJS and only as Tentative, cannot confirm or change a WJYT event, sees no sync rows; staff read only; a contributor who is also a board reviewer sees nothing; an ended leader membership loses access.
- Administrator browser check: List, Month (keyboard: arrows move days, one tab stop), 375px (Month shows the month's list), event page, Google tab (empty until calendar IDs are set).
- /code-review: 9 found, 4 fixed (leader change shows Google Waiting, stale problem rows cleared, today in Utah time, sync rows for the year only), 5 kept (timed event with no end time to be checked on the test calendar; two efficiency items; the Help guide section; chip fallback links).

Google setup (Dillon, 2026-11-17, one step at a time): Cloud project "CASWJ Portal" in wjarts.org with the admin@wjarts.org group as Owner; Calendar API on; service account caswj-portal-calendar@caswj-portal.iam.gserviceaccount.com with a JSON key (key only in .env.local, never in the repository); calendar "CASWJ Portal test" shared with it. The first send was refused (403) until Dillon set the Workspace option "External sharing options for secondary calendars" to "Share all information, and outsiders can change calendars". Then a Confirmed test event (timed, Viridian) appeared on the test calendar (Dillon saw it), Cancel removed the copy, and the test event was removed from dev with a reason. Fix found on the way: off production, CASWJ Events is a target even before its real ID is set. Dev sending is On (test calendar only).

Next: Checkpoint 3. After the ship: the same three Google settings in Vercel (dev project, and production with PORTAL_ENVIRONMENT=production), the production import, Dillon's production Google setup (CASWJ Events and venue calendar IDs, shared with the service account), and the switch from Paused to On.

## 2026-11-17, Step 14 shipped as 0.34.0

- Checkpoint 3 (Dillon, question window): production dry run listed only 20261117000007 (no seeds or roles); applied to caswj-portal-prod; verified read-only (53 migrations, six tables with row security and the View as guard, sending Paused, calendar.propose on AO leader, import not callable signed out). CLI linked back to dev (worktree). main fast-forwarded to 2c2272c and pushed; portal.wjarts.org shows 0.34.0.
- After shipping: release row 0.34.0 on dev; Help guides updated (Dillon): Administrators 1.7, AO members 1.7, Getting started 1.5; data dictionary and permissions matrix.
- Production import (Dillon chose it next): partner Sky Island Quartet and venue Conservation Garden Park added through the pages; the same CSV imported through Import events: 43 added, 7 rows for 2026 skipped; the 43 rows' signature (organization, name, dates, venue, note, status, notes) is identical to dev's, which was matched to the sheet row by row. Sending Paused; no sync rows.
- Workspace change (Dillon): "External sharing options for secondary calendars" now allows outsiders to change calendars that are shared with them; needed for the service account.
- Open: Progress page republish; Style Guide page CAL-01 as Proposed; Privacy wording (Part D7) for approval; GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_KEY and (dev only) GOOGLE_CALENDAR_TEST_ID in Vercel; production calendar IDs (CASWJ Events, CVCU, Viridian, Corner) shared with the service account; then sending On (Dillon).

## 2026-11-17, Step 14 · After shipping

- Progress page republished from docs/progress.md (version 38); progress.md releases table gained 0.30.0 to 0.34.0.
- Style Guide page: CAL-01 month grid added under Tables, Calendar, with a March 2027 sample (version 34). First publish dropped its styles (they had gone into the page wrapper, which publishing replaces); moved into the page's own stylesheet (35) and made to scroll inside its card (36). Dillon approved CAL-01 (37); docs/design-system.md, app/globals.css and MonthGrid.tsx comments say Approved.
- Privacy page (Part D7, approved by Dillon as drafted): Service providers says Confirmed season calendar events (organization, event name, venue, dates) are copied to CASWJ's Google calendars and notes and people's details are not sent; "season calendar events" added to What you enter; Last updated November 17, 2026.
- Verified: typecheck; 188 app tests; next build. Vercel read-only: no GOOGLE_ settings on either project yet; PORTAL_ENVIRONMENT exists on caswj-portal-prod (Sensitive).
- Google production setup: Dillon chose later. Steps are in docs/now.md ("Open"). Lesson: put a manual step's instructions inside the question window, not only in chat.
- Help guides: not affected (the Privacy page is not described in the guides).
- 0.34.1: Budgets sidebar icon (ICN-01) changed from Wallet to Lucide HandCoins (Dillon, question window). Typecheck and 188 app tests passed. Release row for 0.34.1 not added on dev.

## 2026-11-18, Step 14 · Google switch-on · ops

- now.md first: the switch-on became the Now step (committed 0844ea3); now Step 13's hand check is Now and Step 14 is Done.
- Dev (caswj-portal): GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_KEY, GOOGLE_CALENDAR_TEST_ID (Production and Preview), redeployed. Dillon's test on dev: an all-day event and a timed event with no end time (7:00 PM) went to "CASWJ Portal test" and Remove took them off; dev records: sent, then cancelled, no problems. The build's kept code-review item (timed event with no end time) is closed.
- Production (caswj-portal-prod): email and key. Dillon first added all three there by mistake; the test ID was removed. The first Send failed for all 61 copies with "error:1E08010C:DECODER routines::unsupported" (key text not readable); Dillon re-pasted the key, redeployed, and the second Send (after the deploy was Ready) worked.
- Production calendars shared with caswj-portal-calendar@caswj-portal.iam.gserviceaccount.com: CASWJ Events, CASWJ Corner Building, CVCU, Pioneer Hall, CASWJ Private Events (not used by the portal). IDs on Calendar settings. Viridian has no calendar of its own (Dillon), so its events go to CASWJ Events only. Four venue rows (Viridian, Conservation Garden Park, Veteran's Memorial Park, City Hall Community Room) briefly held the CASWJ Events ID, which would have made two copies on that calendar; emptied before any send.
- Read-only check before sending (Google, as reader): CASWJ Events had 2 hand-made 2027 events (Art In The Park 5/1, Plein Arts Festival 9/25, by Chelsea); CVCU had all 13 of the portal's Confirmed CVCU events by hand (treasurer@wjarts.org), under other names; the Corner calendar has only weekly rehearsals and board meetings; Pioneer Hall empty. Dillon chose to send and keep the 15 duplicates for now.
- Sending On (Dillon). Send to Google now: 61 sync rows (34 caswj, 27 venue), 61 distinct Google IDs, no problems; CASWJ Events read back: 34 portal events plus the 2 hand-made.
- Lessons (saved to memory): instructions in full sentences saying who does each step; never open the question window over instructions (it covers them, its preview cannot be copied, and typed replies while it is open get lost).
- Not done: Help guides unaffected (no screen change). The CVCU calendar also has Sky Island concerts (2/6, 5/15, 7/17, 9/11) and Jazz Band concerts (5/16, 10/15) that are not in the portal's 2027 list; for Dillon to decide whether they belong there.
- Next: Step 13 hand check and finance form links, in a fresh session from main. Whenever Dillon wants: the Google calendars tidy-up with Chelsea and the treasurer.

## 2026-11-18, Step 13 · Hand check and form links · ops

- No code or database schema change. Production data: five finance form links added by Dillon on Report years (Expense Card Tracking 10, Check Request 20, Reimbursement Form 30, General Operating Expense Tracking 40, Income Form 50; all on; checked read-only). The Order box starts at 10, so two forms first saved with 10; Dillon fixed them with Change (Change and Save form work).
- Hand check on production: Profile page (WJS) passed; the Facebook Messenger tick and untick saved, with the follow-up note, and are in history (WJS now has an empty org_profiles row). Reimbursement Form in Safari on an iPhone: cookie notice, then Google sign-in inside the frame; "Open in a new tab" worked (pass, as planned in the criteria).
- PDF: production has no 2026 reports, and dev's finals (11-11) predate 0.33.0. Dillon chose a sample made on Claude's computer: lib/annual/final-pdf.tsx compiled with Next's built-in SWC (TypeScript 7 has no transpile API) and run on dev's WJS 2026 version 4 snapshot plus the live dev WJS profile (read with `supabase db query --remote --read-only`), no photos. Organization section first; Dillon: "Passes". Step 13 is Done.
- New requests from Dillon during the check, all under Parked in now.md: Finance in the sidebar (Budgets plus the finance forms for use all year; chosen as the next step, now the Now step), the phone header sliding out on scroll down and back on scroll up, and days remaining to the annual report deadline.
- Help guides: not affected (no screen change).
- Next: Finance in the sidebar, criteria, in a fresh session from main.

## 2026-11-18, Step 15 · Finance in the sidebar · criteria

Changed:
- docs/tasks/task-15-finance-sidebar-criteria.md drafted (Status: Drafted). Dillon's choices in the question window: a Finance group in the menu in the new NAV-08 style, option C (folding group), always starting closed; a Finance forms page for every AO member, CASWJ staff and administrators; chips with icons in the new BTN-11 with icon style, option 2 (icon in a teal circle), with each icon picked by administrators; finance forms out of the annual report ("We don't need finance forms in the annual report at all"); the administrators' list moved from Report years to the new page.
- Style Guide page version 39: NAV-08 options A to C and BTN-11 with icon options 1 to 3 added as Proposed (Dillon picked C and 2 there).
- docs/now.md (Now block; Parked: fold other similar menu items with NAV-08 option C, Claude to recommend the groups), docs/progress.md (Step 15 Drafted), Progress page version 41.

Verified: no app code written. Readers of Budgets (sees_finance) and of the old report forms (report_finance_forms) checked in the migrations.

Checkpoint 1: approved by Dillon 2026-11-18, as written. Next: a build session from main ("Step 15 · Finance in the sidebar · build").

## 2026-11-18, Step 15 · Finance in the sidebar · build

Changed (branch claude/step-15-finance-sidebar-build-c946a1, version 0.35.0, not pushed):
- Part A: lib/nav.ts has menu groups as data (NavGroup, navLinks()); Finance (Landmark) holds Budgets and Finance forms (Receipt). components/Sidebar.tsx draws a group as a button with a chevron (NAV-08 option C), always closed on every page, marked current while closed on its pages; the collapsed strip opens a flyout beside the icon (Escape, the icon again, clicking elsewhere, tabbing out, scrolling or resizing close it; Escape returns focus); the phone menu folds like the open menu.
- Part B: migration 20261118000001_finance_forms_page.sql: icon column (8 keys from app.finance_form_icons(), default receipt), public.sees_finance_forms(), public.my_finance_forms(), save_finance_form with p_icon (bad_icon), report_finance_forms dropped, the five production icons set by name where they exist.
- Parts C and D: /finance-forms page (lead line, privacy line, BTN-11 chips with the icon in a teal circle, 900px frame, new-tab link, empty text, skeleton) with the administrators' list and an Icon dropdown (FLD-13) at the bottom; the list and its action left /annual/years.
- Part E: the annual report no longer requests or shows finance forms.
- Decision (Dillon, question window): CASWJ staff, not board reviewers (B.2 rewritten; decision log).

Verified: typecheck; npm test: 386 database tests pass (tests/db/finance-forms.test.mjs new), app tests 187 of 188 (the Help coverage test needs a Finance forms guide section). Dev: dry run listed only 20261118000001; applied; read-only checks; security advisor shows only the usual signed-in notes for the three new functions. Role checks on dev as sample people (temporary links, rolled back): administrator saves and is refused an unknown icon; Sample Staff, WJS Leader, WJS Contributor, Test Chair, WJYT Volunteer and a CASWJ Treasurer see the forms and cannot save or read the table; Sample Board Reviewer, the former WJS member and a person with no role see nothing; Budgets only for staff, the WJS leader, the Treasurer and the administrator. Administrator browser check on the dev server: group closed on every page, mouse and keyboard, current marking, flyout (focus, Escape, outside click, tab out, window edge), phone menu, chips with icons one at a time, frame and new-tab link, add, change icon, reorder, turn on, Report years without the list, WJS 2026 Financial compliance without forms. Dev now has two sample forms on (Sample income form, Sample form (event submission)).

/code-review (8): fixed the flyout staying open on tab-out, the flyout position on resize, stale fields after a conflict (keyed by version), and the menu rule chain; kept: the Help test (guides are Dillon's call at Checkpoint 3), one extra database call per page for the menu (run alongside the others), and the icon check calling a function (re-validate if the list ever changes).

Next: Checkpoint 3 (guides offer, production dry run and apply, merge, push), then the After shipping list.

Shipped as 0.35.0 (Checkpoint 3, Dillon, question window): Help guides updated first (AO members 1.8, AO Chairs 1.4, Administrators 1.8, Getting started 1.6; app tests 188 of 188). Production dry run listed only 20261118000001 (no seeds or roles); applied to caswj-portal-prod; verified read-only (54 migrations, the five forms with credit-card, file-check, arrow-left-right, banknote, trending-up; report_finance_forms gone; one save_finance_form; signed-out callers refused; row security on). CLI linked back to dev. main fast-forwarded and pushed. Open: the After shipping list.

## 2026-11-18, Step 15 · After shipping · docs

- Release row 0.35.0 added on dev (git 220224c, plain-language notes); production has no release rows (#49). Dev read-only: 54 migrations; release rows 0.25.0 to 0.28.1 and 0.34.1 still missing (#49).
- Style Guide page version 40: NAV-08 shows option C only and BTN-11 with icon shows option 2 only, each marked built in 0.35.0 and still Proposed, with the code's classes (`.nav-group-button`, `.nav-group-list`, `.nav-fly`; `.chip.chip-icon .ci-dot`). Options A, B, 1 and 3 removed. The page's publish wrapper was stripped before republishing so it does not nest.
- docs/design-system.md: NAV-08 row and a BTN-11 with icon row (Proposed, in code 0.35.0); the BTN-11 row now says the finance chips moved to the Finance forms page.
- docs/data-dictionary.md: finance_form_links.icon, app.finance_form_icons(), sees_finance_forms(), my_finance_forms(), save_finance_form with p_icon, report_finance_forms removed. docs/permissions-matrix.md: Step 15 table (who sees the Finance group, Budgets and Finance forms; board reviewers with no AO role do not); the Step 13 rows point to it.
- docs/progress.md: live 0.35.0, Step 15 Done, release row, Waiting on Dillon item 0 (his look). docs/now.md: Now block and "Where things stand". Progress page version 43.
- Help guides: already done at Checkpoint 3 (AO members 1.8, AO Chairs 1.4, Administrators 1.8, Getting started 1.6).
- Not merged or pushed: these doc changes are a local commit on this session's branch, waiting on Checkpoint 3.
- Dillon's look at BTN-11 with icon on the Style Guide page: "needs some padding", then "the icon isn't spaced correctly". Page versions 41 and 42: the chip row's missing 8px gap added; a wrapped name gets 6px above and below, lines at 1.25, left-aligned; a leftover -6px margin on the circle removed (now 8px from the edge). Dillon: spaced right. He chose to put it in the portal as 0.35.1: app/globals.css `.chip-icon`, package.json 0.35.1 (CSS only, no database change). Checked on the dev server at 375px with a long name put in the page for the check: two left-aligned lines, chip 51px tall, circle 8px inside the border. Release row 0.35.1 goes on dev after the push.
- Checkpoint 3 (Dillon, question window): main fast-forwarded to 5f827cb and pushed (docs and 0.35.1); main checkout fast-forwarded; release row 0.35.1 on dev; Progress page version 44. Help guides not affected (spacing only).
- Next: Dillon's look at NAV-08 and his approval of BTN-11 with icon; then pick the next step from Parked.
- Dillon's look (site and Style Guide page): NAV-08 option C and BTN-11 with icon option 2 approved as built (question window). Marked Approved in docs/design-system.md, the app/globals.css comments, the decision log and the Style Guide page (version 43). Progress page version 45. Step 15 is closed; Now has no step until Dillon picks one.

## 2026-11-18, Step 16 criteria (session "Step 16 · Days to report deadline · criteria")

- Changed: Dillon chose "days left to the annual report deadline" from Parked as Step 16 (question window). Criteria written in docs/tasks/task-16-days-left-criteria.md: "12 days left" / "1 day left" / "Due today" on the report cover (CRD-05) after the Deadline date, Utah calendar days, only while the report is open and not submitted, brand gold in the last 7 days. Claude's calls: a 12:00 AM deadline counts as due the day before; version 0.36.0; no new style ID. No database change, no new package. Parked row removed; now.md and progress.md updated; Progress page versions 46 and 47.
- Verified: Checkpoint 1 approved by Dillon on 2026-11-18, as written. No app code written.
- Next: build session "Step 16 · Days to report deadline · build", from branch claude/step-16-parked-criteria-cfe2d1 (it carries the held approval commits 6d2831c and 25e98d9, which ship with this step). The dev check moves one sample report_years row's dates and puts them back; ask Dillon first.

## 2026-11-18, Step 16 build (session "Step 16 · Days to report deadline · build")

- Changed: `daysLeft` and `daysLeftText` in lib/annual/review.ts (Utah calendar days from today to the Utah date of the deadline minus one minute; null at or after the deadline). Report cover (app/(portal)/annual/(report)/page.tsx): a fourth item in `.cover .due` after Deadline, bold, shown only when opens and deadline are set, now is on or after opening and before the deadline, the report is not submitted and not reopened after the deadline. `.cover .due .days-left.soon` in app/globals.css turns it `--caswj-gold` from 7 days through "Due today". Version 0.36.0 (package.json). origin/main had not moved (2eb5389), so no rebase; the held approval commits 6d2831c and 25e98d9 and the two criteria commits are on this branch.
- Verified: npm run test:app 189 pass (new test: 12, 8, 7, 1 days, deadline day, 12:00 AM deadline, both daylight saving changes, after the deadline, wording); typecheck; next build. The project has no lint script. Administrator check in the built-in browser on the local dev server against dev: WJYT 74 days left (white, bold) with the real dates; WJS (submitted) shows none. With Dillon's OK, dev's 2026 report_years dates moved and put back (read back: opens 2026-11-16 07:00 UTC, deadline 2027-02-01 06:59 UTC): 10 days left white; 7 days left gold; Due today gold; after the deadline none (admin note shows); before opening none (admin note shows). The audit trigger kept six history lines for those moves on dev (left in place). 375px: wraps, no sideways scroll. Gold on the cover: 8.32:1 light, 9.15:1 dark. Not checked: a report reopened after the deadline (open_after_deadline), covered by a plain check in the page; non-administrators see the same cover by the same page code (no permission change).
- /code-review (high): 5 found, all kept: (1) the count stays hidden on a report reopened after the deadline even if the deadline is later moved forward (as the criteria say); (2) the reopened case has no automated test; (3) the cover and the admin note each work out the date window; (4) the count is an inline function in the JSX; (5) the one-minute rule would also move a deadline set a few seconds after midnight (deadlines are entered by the minute).
- Next: Checkpoint 3. After shipping (criteria): release row on dev, Help guides offer (AO members and AO Chairs), CRD-05 note in docs/design-system.md, Progress page.
- Checkpoint 3 (Dillon, question window): main fast-forwarded to 2e46264 and pushed (0.36.0 plus the held approval commits); main checkout fast-forwarded.
- Help guides (Dillon: update): AO members 1.9 (days left on the cover, under Annual report: answering), AO Chairs 1.5 (under Sign and submit). Local commit, not pushed. Still open from After shipping: release row 0.36.0 on dev, CRD-05 note in docs/design-system.md, Progress page.
- After shipping done 2026-11-18: release row 0.36.0 (2e46264) on dev; CRD-05 note in docs/design-system.md; now.md (Now has no step), progress.md (Step 16 Done) and the Progress page version 48 (live 0.36.0, Step 16 row Done, release added). Step 16 is Done. The cross-phase counts table in progress.md has not counted Steps 14 to 16 (older drift, left as it was). These doc commits are local, not pushed; they ship with the next push.
- Next: Dillon picks the next step from Parked.

## 2026-11-18, Step 17 · Section spacing · build

Changed (branch claude/step-17-spacing-build-0888b0, local commits, version 0.37.0):
- app/tokens.css: `--space-4` to `--space-48`. app/globals.css: SPC-01, one rule at the end (24px between stacked boxes in normal flow; `.cards` and `.score-group` left out; boxes inside a card, section or form left alone).
- docs/design-system.md (Spacing section, SPC-01 row), docs/design-system-tokens.json (inCode), tests/app/spacing.test.ts.

Verified:
- Gap script on the dev server against dev as administrator, 44 signed-in pages, 1280px and 375px, light and dark: 90 stacked pairs all 24px (were 0px or 20px), 32 grid pairs still 16px, nothing above 24px. Re-run after the code-review fix at 1280px light and 375px dark: same. Also fixed: Finance forms, Board results, Report years and View as had 0px gaps the criteria scan had missed.
- Screenshots of the annual report before (1280px) and after (1280px, 375px) and the Board review screen after.
- npm run test:app (191), typecheck and build pass. The browser pane must be shown for the script: a hidden pane holds pages on their loading skeleton.

Next: Checkpoint 3 (merge and push), then After shipping (release row 0.37.0, Help guides offer, Style Guide SPC-01 built, close #54, Progress page).
- Shipped as 0.37.0 on 2026-11-18 (Checkpoint 3, Dillon): main 73bd729 pushed (fast-forward). After shipping done: release row 0.37.0 (73bd729) on dev; Help guides: Dillon chose no update (no screen or permission the guides describe changed, so nothing is out of date); Style Guide page version 45 (SPC-01 built in 0.37.0, still Proposed); #54 closed; Progress page version 51; now.md (Now has no step) and progress.md (Step 17 Done). These doc commits are local, not pushed; they ship with the next push.
- Kept from /code-review: the grid exclusion list is kept by hand (.cards, .score-group) and a hidden box before another still gives it 24px.

## 2026-11-18: Step 18 criteria, annual report run-through (Phase 4.7)

Session "Step 18 · Report run-through (4.7) · criteria", branch claude/step-18-report-runthrough-criteria-863399 (from the Step 17 branch; holds the unpushed Step 17 After shipping commit b8efc21; origin/main unchanged at 73bd729, so no rebase). No app code.

- Wrote docs/tasks/task-18-report-run-through-criteria.md. Dillon's choices (question window): Claude runs it on dev through View as a role; a new WJYT 2026 sample report; dev's 2026 dates moved stage by stage and put back; small fixes with no database change as 0.37.1, bigger ones as issues; a read-only production check; Dillon's 15-minute look at the end.
- Read-only on dev: 2026 report year dates equal production's; WJS 2026 is final version 4 (2 board scorecards); WJYT has a sample AO leader and a sample contributor and no 2026 report; two sample board reviewers, sample staff and sample admin exist. Board scoring is allowed only inside the board window (boardWindow in app/(portal)/board/(review)/page.tsx), hence the date moves.
- Updated docs/now.md (Step 18 under Now; Phase 4.7 out of Parked and Inputs), docs/progress.md (4.7 Drafted, counts, Waiting on Dillon 14, drift 4). Progress page version 52.
- Next: Checkpoint 1 (Dillon). Then a build session "Step 18 · Report run-through (4.7) · build" from this branch. Dillon signs in on localhost himself at the start of that session.
- Checkpoint 1 (Dillon, 2026-11-18, question window): approved, with one WJYT monthly check-in added (stage A16; dates put back is now A17). docs/now.md, docs/progress.md (4.7 Approved, not built) and the Progress page (version 53) updated.

## 2026-11-18 · Step 18 · Report run-through (4.7) · build

- Ran stages A1 to A17 on the dev server (localhost:3000) against dev, with View as for the AO Chair, contributor, AO leader, CASWJ staff and Board reviewer, and Dillon's account for administrator and Executive Director steps. All passed; results in docs/phase-4-review.md. Sample data only (shapes for photos, counts only, no youth names).
- Dev dates: moved for A10 and A13, restored at A17 and read back (opens 2026-11-16 07:00 UTC, deadline 2027-02-01 06:59 UTC, board 02-06 to 02-27, meeting 02-13, finalized 02-28). WJS 2026 still 4 finals. No reminder logged; dev reminders off.
- Left on dev: WJYT 2026 report finalized (v1 95%, v2 90%), WJYT October 2026 check-in submitted, WJYT profile (mission, privacy, AI, channels, Sample bylaws v2), two LASWJ sample answers (p02, p03) from checking fix 1. WJS and WJYT both Ready for board (undone and redone while checking fix 3).
- Production read only (Part B): 0.37.0 live; dates, 28 questions and 18 criteria match dev; finance forms on with icons; 0 reports started; reminders Paused; storage private. Before AO leaders start: VASWJ, Jazz Band and WJS have no Chair or Vice Chair; JRCO and Winds have no members; short names equal full names.
- 0.37.1 (4a8f820, 489fa39): lib/fresh-redirect.ts (refresh before redirect) on annual, review, board and checkins actions; AnswerField refreshes the annual page when an answer turns filled or empty; ApproveSection and ConfirmSubmit move focus; endSentence on Board results. tests/app/run-through.test.ts.
- Verified: 195 app tests, 386 database tests, typecheck, build; browser checks of each fix on dev. /code-review: 6 found, 2 fixed, 4 kept.
- Issues opened (Dillon): #57, #58. Dillon's look: Pass.
- Help guides: no screen or permission the guides describe changed (only focus and refresh behavior).
- Next: Checkpoint 3 (merge and push, with b8efc21), release row 0.37.1 on dev, Progress page.
- Checkpoint 3 (Dillon, 2026-11-18): merged and pushed, main 9c83a62. Release row 0.37.1 on dev. Help guides not offered as changed screens (none described). Progress page republished.

## 2026-11-20, finished-step history moved here from docs/now.md

Moved word for word when now.md was trimmed to save tokens (Dillon, 2026-11-20). now.md's Rules section was dropped as a repeat of CLAUDE.md.

### Now: Step 18, annual report run-through (Phase 4.7 review release)

Chosen by Dillon from Parked on 2026-11-18 (question window), before AO leaders start the 2026 report on production (opened Nov 16, deadline Jan 31, 2027). Criteria drafted 2026-11-18 in session "Step 18 · Report run-through (4.7) · criteria" on branch claude/step-18-report-runthrough-criteria-863399 (from the Step 17 branch, holding the unpushed Step 17 After shipping commit b8efc21): docs/tasks/task-18-report-run-through-criteria.md. No app code in this session. Dillon's choices: Claude runs it on dev through View as a role; a new WJYT 2026 sample report; dev's 2026 dates moved stage by stage and put back; small fixes with no database change ship here as 0.37.1, bigger ones become issues; a read-only check of production; Dillon's 15-minute look at the end; the review doc is docs/phase-4-review.md. Criteria approved at Checkpoint 1 on 2026-11-18 (Dillon), with one change: one WJYT monthly check-in is added to the run-through (stage A16). Build session: "Step 18 · Report run-through (4.7) · build", from this branch. Built 2026-11-18 on branch claude/step-18-report-runthrough-build-86a092 (local commits, not pushed), version 0.37.1: all 17 stages passed on dev (WJYT 2026 sample report finalized as versions 1 and 2, WJYT October check-in submitted); dev 2026 dates moved and restored, read back; WJS still 4 finals; production read only. Fixes: Approve label after the last answer saves, keyboard focus on confirm steps, out-of-date pages after two same actions in a row on the report screens, double period on Board results. Issues #57 (the other ~20 screens) and #58 (Ready for board after reopen), both Dillon's choice. Tests 195 app, 386 database; typecheck and build pass; /code-review 6 found, 2 fixed, 4 kept. docs/phase-4-review.md written; Dillon's look passed 2026-11-18. Shipped as 0.37.1 on 2026-11-18 (Checkpoint 3, Dillon): main 9c83a62 pushed, with b8efc21. After shipping: release row 0.37.1 on dev; Help guides not needed (only focus and refresh behavior changed); Progress page republished. Step 18 is Done. Next step: Dillon chooses (the "Before AO leaders start" list in docs/phase-4-review.md, #57, #58, or Parked).

### Last step: Step 17, section spacing (issue #54) (Done 2026-11-18)

Chosen by Dillon from Parked on 2026-11-18 (question window): sections on the annual report and other pages sit too close together (#54, asked for during the Step 12 hand check). Criteria drafted in session "Step 17 · Section spacing · criteria" on branch claude/step-17-spacing-criteria-4437fa: docs/tasks/task-17-section-spacing-criteria.md. No app code in this session. Criteria approved at Checkpoint 1 on 2026-11-18 (Dillon, as written). Build session: "Step 17 · Section spacing · build", from this branch. Built 2026-11-18 in session "Step 17 · Section spacing · build" on branch claude/step-17-spacing-build-0888b0 (local commits, not pushed), version 0.37.0: the eight spacing tokens in app/tokens.css; SPC-01 at the end of app/globals.css. Gap check (44 signed-in pages, 1280px and 375px, light and dark, administrator, dev): 90 stacked pairs all 24px, 32 score-card grid pairs still 16px, no gap above 24px. The check also found 0px gaps on Finance forms, Board results, Report years and View as (missed in the criteria scan); the same rule fixes them. Unit tests 191, typecheck and build pass. /code-review: 4 found; fixed: boxes inside a card, section or form left alone, test finds the rule by selector; kept: the grid list is kept by hand (.cards, .score-group), a hidden box before still gives 24px. Shipped as 0.37.0 on 2026-11-18 (Checkpoint 3, Dillon): main 73bd729 pushed. After shipping done 2026-11-18: release row 0.37.0 on dev; Help guides not needed (Dillon); Style Guide page version 45 (SPC-01 built in 0.37.0, still Proposed); #54 closed; Progress page version 51.

### Earlier: Step 16, days left to the annual report deadline (Done 2026-11-18)

Built 2026-11-18 in session "Step 16 · Days to report deadline · build" on branch claude/step-16-days-left-build-698a82, version 0.36.0. Checks passed (unit tests, build, administrator check on the dev server against dev with the 2026 dates moved and restored by Dillon's OK); /code-review 5 found, all kept (none blocking). Shipped as 0.36.0 on 2026-11-18 (Checkpoint 3, Dillon): main 2e46264 pushed, with the held approval commits. After shipping done 2026-11-18: release row 0.36.0 on dev; Help guides (Dillon: update) AO members 1.9, AO Chairs 1.5; CRD-05 note in docs/design-system.md; Progress page version 48.


Chosen by Dillon from Parked on 2026-11-18 (question window), asked for during the Step 13 hand check. Criteria drafted in session "Step 16 · Days to report deadline · criteria" on branch claude/step-16-parked-criteria-cfe2d1: docs/tasks/task-16-days-left-criteria.md. Dillon's choices: on the report cover (CRD-05) right after the Deadline date; "12 days left", "1 day left", "Due today"; calendar days in Utah time; only while the report is open and not submitted; brand gold in the last 7 days. No database change, no new package; version 0.36.0. Criteria approved at Checkpoint 1 on 2026-11-18 (Dillon, as written). Build session: "Step 16 · Days to report deadline · build", from this branch (it holds the criteria and the held approval commits; nothing is pushed yet). This branch also carries the held approval commits from claude/vigilant-mestorf-4df525 (6d2831c, 25e98d9), which ship with this step.

### Last step: Step 15, Finance in the sidebar (Done 2026-11-18)

Asked for by Dillon on 2026-11-18: Budgets and the finance Google Forms together in the sidebar, because the forms are used all year (receipts, reimbursements and payments, debit card transactions, invoices, income), not only inside the annual report. Criteria drafted 2026-11-18 in session "Step 15 · Finance in the sidebar · criteria" on branch claude/step-15-finance-sidebar-criteria-0c912e: docs/tasks/task-15-finance-sidebar-criteria.md. Dillon's choices (question window): a Finance group in the menu in the new NAV-08 style, option C (folding group), always starting closed; a Finance forms page for every AO member, CASWJ staff and administrators; chips with icons in the new BTN-11 with icon style, option 2 (icon in a teal circle), with each icon picked by administrators; finance forms taken out of the annual report; the administrators' list moved from Report years to the Finance forms page. Both new styles are on the Style Guide page (version 39) as Proposed. Database change, so Checkpoint 2 applies. Criteria approved at Checkpoint 1 on 2026-11-18 (Dillon, as written). Built 2026-11-18 in session "Step 15 · Finance in the sidebar · build" on branch claude/step-15-finance-sidebar-build-c946a1 (local commits, not pushed), version 0.35.0. Build-time answer (Dillon): CASWJ staff, not board reviewers, see the forms (B.2 rewritten). Checkpoint 2 on dev (Dillon): migration 20261118000001 applied and verified. Role checks on dev as sample people (rolled back) and the administrator browser check passed; /code-review 8 found, 4 fixed, 4 kept. Help guides updated (Dillon): AO members 1.8, AO Chairs 1.4, Administrators 1.8, Getting started 1.6. Shipped as 0.35.0 on 2026-11-18 (Checkpoint 3, Dillon): production dry run listed only 20261118000001; applied and verified (the five forms have their icons); CLI linked back to dev; main pushed. After shipping done 2026-11-18 (session "Step 15 · After shipping · docs"): release row 0.35.0 on dev; Style Guide page version 40 (NAV-08 option C and BTN-11 with icon option 2 marked built in 0.35.0, still Proposed; options A, B, 1 and 3 removed); docs/design-system.md rows; data dictionary and permissions matrix; Progress page version 43. Dillon's look at BTN-11 with icon on the Style Guide page asked for more padding and better icon spacing (page version 42); shipped as 0.35.1 (CSS only; Checkpoint 3, Dillon; main 5f827cb pushed; release row on dev; Progress page version 44). Dillon looked at the site and approved NAV-08 and BTN-11 with icon (question window, 2026-11-18; Style Guide page version 43). Step 15 is closed. Held for the next ship (Dillon): the approval commits on branch claude/vigilant-mestorf-4df525 (docs and two CSS comments, no screen change); the next step merges that branch first.

### Earlier: Step 13 open item, hand check and finance form links (Done 2026-11-18; finished Step 13)

Session "Step 13 · Hand check and form links · ops", 2026-11-18, no code change. Finance form links added by Dillon on production Report years: Expense Card Tracking 10, Check Request 20, Reimbursement Form 30, General Operating Expense Tracking 40, Income Form 50, all on, each a docs.google.com/forms viewform link (checked read-only). Hand check on production: Profile page passed (WJS: five parts in order, Facebook Messenger tick showed the follow-up note, untick saved, both in history). Reimbursement Form in Safari on an iPhone: cookie notice, then Google sign-in inside the frame; "Open in a new tab" worked, the planned way around (pass). PDF: production has no 2026 reports and dev's finals predate 0.33.0, so Dillon chose a sample PDF made on Claude's computer by the real PDF code (lib/annual/final-pdf.tsx) from dev's WJS 2026 version 4 snapshot plus the live dev WJS profile; Organization section first after the cover; Dillon: "Passes". Dillon asked for three new things during the check, all under Parked: Finance in the sidebar (now the Now step), the phone header sliding away on scroll, and days remaining to the annual report deadline.

### Earlier: Google switch-on for the season calendar (Done 2026-11-18; finished Step 14)

Session "Step 14 · Google switch-on · ops", 2026-11-17/18, no code change. Dev (caswj-portal): GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_KEY, GOOGLE_CALENDAR_TEST_ID added and redeployed; Dillon's test on dev: a Confirmed all-day event and a timed event with no end time (7:00 PM) reached "CASWJ Portal test" and Remove took them off (the build's open code-review item is closed). Production (caswj-portal-prod): the email and key (the test ID was removed again); the first send failed with a key-format error until Dillon re-pasted the key and the redeploy was live. Production calendars shared with the service account: CASWJ Events, CASWJ Corner Building, CVCU, Pioneer Hall (and CASWJ Private Events, which the portal does not use); IDs entered on Calendar settings; Viridian and the other venues have no calendar of their own, so their events go to CASWJ Events only (four venue rows that held the CASWJ Events ID were emptied to prevent double copies). Sending switched On by Dillon; Send to Google now: 61 copies (34 CASWJ Events, 14 Corner, 13 CVCU), 61 distinct Google IDs, no problems; CASWJ Events on Google read back: 34 portal events plus 2 hand-made. Dillon chose to keep the 15 hand-made 2027 duplicates for now (13 on CVCU by the treasurer, 2 on CASWJ Events by Chelsea, including Art in the Park on 5/1 while the portal has 5/22); tidy-up is under Waiting on Dillon in progress.md.

### Earlier: Step 14, the 2027 season calendar and the venue Google Calendars (Done)

Asked for by Dillon on 2026-11-17: the 2027 event calendar made accurate and uploaded to the portal, and the venue Google Calendars connected. Criteria drafted 2026-11-17 on branch claude/step-14-calendar-criteria-fab2b2: docs/tasks/task-14-calendar-criteria.md. Sources read read-only: the YoY CASWJ Event Calendar sheet (43 rows for 2027), calendar@wjarts.org, the Corner Building calendar. Dillon's choices: a new season calendar in the portal (List plus CAL-01 month grid, Proposed) with the Google embed kept as a backup tab; a "Plan marketing" link on every event; AO leaders propose Tentative events, administrators confirm; confirmed events pushed one way to the venue's Google calendar and CASWJ Events; open sheet items imported as Tentative; rehearsals and room bookings not in this step. Database change, so Checkpoint 2 applies; new outside connection (Google Calendar API, free; dev sends to a test calendar, production starts Paused). Criteria approved at Checkpoint 1 on 2026-11-17 (Dillon, as written). Build session: "Step 14 · 2027 calendar · build", from main. Built 2026-11-17 on branch claude/step-14-calendar-build-fdae01 (local commits), version 0.34.0. Build-time answers (Dillon): Sky Island Quartet is a calendar partner; Art in the Park 5/22 Confirmed; marketing planner address not yet; CVCU and Viridian IDs at Google setup. Checkpoint 2 on dev (Dillon): migration 20261117000007 applied and verified; the 43 2027 rows imported and matched to the sheet. Role checks and /code-review done (9 found, 4 fixed). Google setup and the test-calendar check passed (Dillon, 2026-11-17; Workspace external sharing for secondary calendars set to allow changes). Shipped as 0.34.0 on 2026-11-17 (Checkpoint 3, Dillon): production dry run listed only 20261117000007; applied and verified; main pushed. Done after shipping: release row 0.34.0 on dev; Help guides (Dillon chose to update): Administrators 1.7, AO members 1.7, Getting started 1.5; data dictionary and permissions matrix; production import (Dillon): Sky Island Quartet partner and Conservation Garden Park venue added, the same CSV imported, 43 events identical to dev, 9 Tentative, sending Paused. Also done after shipping (2026-11-17, session "Step 14 · After shipping"): Progress page version 38; CAL-01 month grid on the Style Guide page (version 37) and approved by Dillon; Privacy page sentence on the Google calendars (Part D7) approved by Dillon and shipped with this session's merge. Open (Dillon: "Do Google setup later"): GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_SERVICE_ACCOUNT_KEY in Vercel on caswj-portal and caswj-portal-prod, GOOGLE_CALENDAR_TEST_ID on caswj-portal only (none of the three are there yet, checked 2026-11-17; PORTAL_ENVIRONMENT exists on production, value hidden as Sensitive); the production CASWJ Events (calendar@wjarts.org), CVCU, Viridian and Corner calendar IDs, each shared with the service account (Make changes to events), entered on /calendar/settings on production; then the switch from Paused to On, asked separately. Offer: Claude can add the email and test calendar ID through the Vercel connector so Dillon only pastes the key.

### Earlier: Step 13, Annual reports ready (issues #51, #55)

Asked for by Dillon on 2026-11-17: "get whatever has to do with annual reports ready", plus Google Forms embedded in the portal. Criteria drafted 2026-11-17 after a walkthrough of the old Leadership Portal on wjarts.org: docs/tasks/task-13-annual-reports-criteria.md. Dillon's choices: a separate Organization profile (mission statement, approved communication channels checklist with avoided channels flagged, communication privacy, AI use, organizational documents) edited by the AO Chair or Vice Chair and administrators, shown live in a new first report section "Organization" and frozen at submit; starts with the 2026 report; the five finance Google Forms embedded one at a time in Financial compliance for AO leaders and administrators, links kept by administrators; #55 placeholder "Type or paste your answer". Database change, so Checkpoint 2 applies. Criteria approved at Checkpoint 1 on 2026-11-17 (Dillon, as written). Built 2026-11-17 on branch claude/step-13-annual-reports-build-925cc1 (local commits, not pushed), version 0.33.0: Profile page, documents, Organization section frozen at submit, finance forms and the administrators' list, Board screen and PDF, placeholder. Checkpoint 2 on dev (Dillon): migrations 20261117000004 (profile), 20261117000005 (Chair and Vice Chair see the finance forms, Dillon at the role check) and 20261117000006 (code review fix: lock only while the report is open), each after a dry run listing only itself; verified read-only. Role checks on dev as sample people passed; administrator browser check passed; /code-review 8 found, 7 fixed, 1 kept. Shipped as 0.33.0 on 2026-11-17 (Checkpoint 3, Dillon): production migrations 20261117000004 to 000006 applied first and verified; main pushed (b4d5b26). Open: the After shipping list (release row, Help guides offer, Progress page, Style Guide note, data dictionary and permissions matrix, close #51 and #55).

### Earlier: Steps 11 and 12, side by side (Dillon asked for both by name, 2026-11-16)

Dillon chose two Parked items on 2026-11-16 and asked for each in its own session at the same time. Each session changes only its own rows here and rebases onto whichever merges first.

- Step 11, Style batch 5: dark theme and token decisions (issue #39). Criteria: docs/tasks/task-style-batch-5-criteria.md, approved by Dillon at Checkpoint 1 on 2026-11-16, as written: one 2px focus ring token (P-02); radius tokens renamed (O-1); two breakpoints, 767 and 560 (O-3); the saved choice (Match my device, Light, Dark) in a new person_preferences table; Appearance on your own profile plus a My profile link; the administrator's own theme during View as. Built 2026-11-17 on branch claude/step-11-dark-theme-build-7ccbe2 (local commit, not pushed): tokens and stylesheet, Appearance on your own profile, My profile link, theme cookie, migration 20261117000003_person_preferences.sql applied on dev at Checkpoint 2 (2026-11-17) and verified; role checks on dev as sample people passed; /code-review 6 found, 3 fixed, 3 kept. Version 0.32.0. Shipped as 0.32.0 on 2026-11-17 (Checkpoint 3, Dillon): production dry run listed only 20261117000003; applied and verified read-only; CLI linked back to dev; main pushed. Done: release row on dev, Getting started guide 1.4. Also done: Style Guide page version 32 (THM-01 built, one focus ring), Progress page version 31, issue #39 closed. Dillon's look on the site passed ("Passed", question window, 2026-11-17); the admin browser check is closed with it. Step 11 is Done.
- Step 12, FLD-15 rich text answer (issue #50). Criteria drafted 2026-11-16: docs/tasks/task-fld-15-rich-text-criteria.md. Dillon's choices: rich text in every written check-in and annual report answer; the full approved FLD-15 set; Tiptap as the editor (new package); a JSON document in a new jsonb column, checked by the server and the database, with a plain-text copy in the old column. Database change, so Checkpoint 2 applies. Criteria approved at Checkpoint 1 on 2026-11-16. Built 2026-11-17 on branch claude/step-12-fld-15-build-2ed729; migration 20261116000007 applied on dev at Checkpoint 2; /code-review 8 found, all fixed. Shipped as 0.31.0 on 2026-11-17 (Checkpoint 3, Dillon): production migration applied first and verified, then main pushed. Open: release row, Style Guide FLD-15 note, Progress page, Dillon's hand check on the dev preview. Hand check 2026-11-17 failed on the list keys; fixes built on branch claude/step-12-hand-check-fixes-c1e14c as 0.31.1 (Backspace after a list joins the line above; Tab on a first item indents the whole list, migration 20261117000001 applied on dev at Checkpoint 2). Shipped as 0.31.1 on 2026-11-17 (Checkpoint 3, Dillon): production migration 20261117000001 applied first and verified, main pushed (182c315); release row 0.31.1 on dev; Progress page version 28; AO members guide 1.4. Second hand check: Backspace join passed; Dillon chose Google Docs style Tab on a first bullet and one-press Enter out of a list. Shipped as 0.31.2 on 2026-11-17 (Checkpoint 2 and 3, Dillon): migration 20261117000002 on dev and production, main pushed (8e8949a), release row on dev, Progress page version 29, AO members guide 1.5. Dillon's hand check of 0.31.2 passed ("good enough for me", 2026-11-17). Step 12 is Done.

### Earlier: Step 10, Style batch 4: fields (issue #38)

Chosen by Dillon 2026-11-16 from Parked; criteria approved at Checkpoint 1 the same day (docs/tasks/task-style-batch-4-criteria.md). Shipped as 0.30.0 on 2026-11-16 (Checkpoint 3; no database change, no new package): FLD-13 brand open list on every dropdown behind `@supports`; FLD-14 six code boxes over the one real sign-in field; BTN-11 chips on Metrics Status and Feedback Sent to, Kind and GitHub issue (People Status stays a dropdown). /code-review: 9 found, all fixed. Dillon's sign-in hand test on the dev preview: all 8 pass. Done 2026-11-16: Help guides updated (Getting started, Administrators, AO members), release row on dev (production per #49), Style Guide page version 30, Progress page version 24. FLD-15 rich text split out as #50 (now Step 12).

### Done list from "Next, in order"

Done: Step 17, space between stacked sections (#54), as 0.37.0 on 2026-11-18 (no database change). Done: Step 16, days left to the annual report deadline, as 0.36.0 on 2026-11-18 (no database change). Done: Step 14, 2027 season calendar, as 0.34.0 on 2026-11-17; Google sending On 2026-11-18. Done: Step 13, annual reports ready (#51, #55), as 0.33.0 on 2026-11-17; hand check passed and finance form links added 2026-11-18. Done: Step 12, FLD-15 rich text (#50), as 0.31.0 to 0.31.2 on 2026-11-17. Step 11, dark theme (#39), as 0.32.0 on 2026-11-17 (Dillon's look passed 2026-11-17). Step 10, Style batch 4 fields (#38), as 0.30.0 on 2026-11-16 (no database change); checks closed 2026-11-16. Step 9, busy spinner and skeletons (#48), as 0.29.0 on 2026-11-16 (no database change); checks closed 2026-11-16. Step 8, larger chart points on phones (#47), as 0.28.1 on 2026-11-16 (CSS only, no database change); checks closed 2026-11-16. Step 7, style batch 3 (brand chart palette, #40), as 0.28.0 on 2026-11-16 (no database change); its checks closed 2026-11-16 (Style Guide page version 26, Dillon's look on the dev site). Step 6, lock the five old tools tables read-only for the public key (#43), as 0.27.1 on 2026-11-16 (production only; undo script supabase/production/old-tables-lock-undo.sql). Step 5, email reminders Part 2 (personal reminders), as 0.27.0 on 2026-11-16 (production Paused; code review fixes in 20261116000006; small items in issue #46). Step 4, email reminders Part 1, as 0.26.0 on 2026-11-16 (production Paused). Step 1, ship what was built, as 0.23.0 on 2026-11-15. Step 2, P5.1 board meetings, as 0.24.0 on 2026-11-15 (old agenda tables locked; sample board data removed from dev). Step 3, style batch 2, as 0.25.0 on 2026-11-15.

## 2026-11-20, Ops · Graphify docs map · tooling

Changed (shipped to main: c446894, 2cebc45, 1275e25; no app or database change):
- Installed graphify (PyPI graphifyy 0.9.113) in the session and built a knowledge graph of docs/ only (Dillon's choice): 112 files, 864 concepts, 1,147 links, 73 clusters. Not committed; graphify-out/ is now in .gitignore. Rebuild with `/graphify docs` only when Dillon asks (roughly 700,000+ tokens).
- CLAUDE.md Data rules: the retention line now matches the 2026-11-10 approval (7 years, no adviser review; docs/retention-rules.md). The graph flagged the mismatch.
- docs/progress.md: sibling-sessions table shows Phases 3, 5.2 to 5.6 and 6 as parked (was "In progress"); docs note added.
- Issue #36: comment listing Phase 3 overlap with shipped work (3.7 largely covered by Step 14; 3.1 week rule built; 3.5 only related).
- Dillon added `uv tool install graphifyy` and `graphify install --platform claude` to the environment setup script.

Verified: every file in the graph read to the end (one file 1 line short, flagged for retry); graph health check found no broken links; git status clean after the .gitignore change.

Next: in the next session, confirm `/graphify` is in the skill list (if the setup script failed, the session says so with an exit code). Now block unchanged: no step chosen. Progress page not republished (small-change lane).

## 2026-11-20, Step 19: before AO leaders start (ops, production data only)

- Changed (production, each with Dillon's approval): current AO leaders loaded from Dillon's committee list (8 people, 15 positions, 2 memberships raised to AO leader); one sign-in email changed; five dropped positions deleted; six people not on the list ended 2026-11-20 (memberships and positions). Short names kept; JRCO and Winds left empty; Releases page left empty.
- Verified read-only: approvers (Chair or Vice Chair plus AO leader) in every AO except JRCO and Winds; the six ended people have no open memberships; no sample people on production.
- Data handling: the CSV and the SQL built from it were deleted from the session; no contact data is in the repository.
- Known: several sign-in emails on production differ from the addresses on the list; left as they were (Dillon's plan). Check them when invitations go out.
- Next: Dillon chooses (docs/now.md).

## 2026-11-20, Step 20 · Never lose typing · criteria

- Changed: docs/now.md (Step 20 under Now; #52 out of Parked), docs/progress.md Progress line, Progress page republished (version 57) before the draft; text-box inventory of the whole portal; docs/tasks/task-52-never-lose-typing-criteria.md written; decision-log row.
- Decided (question window): the six choices and Checkpoint 1 approval as written (see the decision log). The superpowers brainstorming skill is not installed in this environment; its one-question-at-a-time habit was followed in the question window.
- Not done: no app code. Branch claude/step-20-autosave-criteria (docs only).
- Next: merge the criteria branch to main (Dillon's approval), then the build session from main: "Step 20 · Never lose typing · build".

## 2026-11-24 · External services platform

Built 2026-11-19 and pushed to main on 2026-11-24, rebased onto the Step 20 criteria. Step 20 stays the step under Now. The migration is not applied to the dev database.

- Migration 20261119000001: service clients, scopes, domains, callbacks, organization allow-list, hashed API tokens, authorization codes, access and refresh tokens, webhook subscriptions, event outbox, deliveries.
- Sign-in is authorization code + PKCE. The ID token is RS256, signed in the app, and is not the portal session. Read API is `/api/v1/{people,organizations,roles,memberships,positions,directory}`. Events are signed with `CASWJ-Signature`.
- Administrator pages: Services, register, and the service detail. Administrators guide 1.9 has a Services section so the menu page stays covered.
- Verified: full database suite (391) and app suite, including the registry, code exchange, organization limit, webhook retry, addresses, PKCE, JWT, and signatures. Typecheck passes. The migration is not applied to the dev database, so the Services screens were not opened in a browser.
- Pushed to main at the user's request. Still open: applying migration 20261119000001 on dev, OIDC_SIGNING_KEY / INTEGRATION_SECRET_KEY / INTEGRATION_RUN_KEY on Vercel, and a browser pass of the Services screens against a running database.
- Open: confirmation skip stays an administrator tick (default is to show the screen); access tokens 15 minutes; refresh 14 days; codes 5 minutes; no resource beyond the directory.
- docs/external-services.md: instructions for a third-party app (sign-in, read, events). Administrators guide points at it.
