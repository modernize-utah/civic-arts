# Task 9: CASWJ staff read-only access across organizations

Status: Approved by Dillon 2026-11-05, decisions as proposed. Built (migration 20261105000005_staff_read_all.sql, applied to caswj-portal-dev and verified); 129 database and 35 app tests pass; browser checks passed 2026-11-05. Version 0.3.0.

Decided 2026-11-05 (decision log, "Permission cells answered"): CASWJ staff see people, contacts, and change history in every organization, read-only, enforced in the database. No changes allowed.

## How it works today

- Reading is allowed by permission keys (people.read, contacts.read, audit.read) that count only in an organization where the person has an active membership (app.holds and app.has_permission in the database).
- The CASWJ staff role (fixed ID ...8100-000000000002, in dev with 1 member, Sample Staff) has no permissions, so staff see only their own profile.
- Every change (register, invite, assign, end, suspend, bulk, roles, onboarding, imports, contact edits, feedback answers) is already administrator-only in the database. This task adds reading only.

## Acceptance criteria

1. A person with an active CASWJ staff membership can see people, memberships, positions, contacts, and change history in CASWJ, WJS, and WJYT, on the People, person detail, and Contacts pages, and through direct database calls.
2. They see the same history rows an AO leader sees in their own organization, for every organization. History rows with no organization (registered emails, roles, releases) stay administrator-only. Registered email records (portal access status) stay as today.
3. Read-only everywhere, enforced in the database: every change is refused for staff, including register, invite, assign or end memberships, suspend or reactivate, bulk assign, create or edit roles, onboarding edits, positions, contact imports and contact edits, and reading or answering other people's feedback. The pages show no change buttons to staff (as today for non-administrators).
4. Ending or suspending the staff membership, or revoking the email, removes the wider access on the next page load.
5. The new access counts only when held through a membership in the CASWJ organization. If an administrator gives the same permission to an AO role, it opens nothing.
6. WJYT stays counts-only and adults-only. Nothing in this task adds a table, form, import, or screen for individual youth records; staff see only the adult people and contacts already allowed in WJYT.
7. Other roles are unchanged: administrators, AO leaders, contributors, board reviewers, and people with no role see exactly what they saw before.
8. Imports history, onboarding checklists, and feedback from others stay hidden from staff (see decisions 2 to 4).

## Automated tests (tests/db, in-memory database)

- Staff read: Sample Staff reads people, memberships, positions, contacts (table and list_contacts), and audit rows in CASWJ, WJS, and WJYT, and person_history for a WJS and a WJYT person.
- Staff writes refused: one test per change above (direct table writes and each database function), each refused or zero rows changed.
- Staff hidden: import attempts and rows, onboarding checklists and onboarding_overview, others' feedback and replies, other people's registered emails, history rows with no organization.
- Lost access: staff membership ended, suspended, or email revoked, then the same reads return only their own records.
- Guard: the permission given to an AO role (AO leader) does not widen that leader's reading beyond their own organization.
- Unchanged: existing isolation tests still pass (WJS cannot see WJYT and the reverse; contributors and board reviewers as before).
- App tests and typecheck and build still pass.

## Browser checks (localhost:3003 against dev)

- As administrator (Dillon): the Roles page shows CASWJ staff with the new permission; no other role changed.
- As a staff person: with Dillon's OK, one of Dillon's sample test inboxes (proposed: Dillon Workman (test), dillonworkman@gmail.com) is given a CASWJ staff membership in dev; Dillon signs in himself. Check People, a WJS person, a WJYT person, and Contacts show all three organizations; no change buttons; Imports and Onboarding are not in the menu and their direct links show nothing; then suspend the staff membership and confirm the next page load loses the wider access. Afterwards the test membership is ended or left, as Dillon prefers.

## Build plan

- One migration: add the permission key, change the read helpers so the key counts in every organization for reading only, and give the key to the CASWJ staff role (fixed ID). The dry run will show this migration only; giving the key to the role is the one data change in it, expected.
- Seed and tests updated. Docs: permissions matrix, data dictionary, decision log, phase plan, handoff.
- Version 0.3.0 (Task 8 numbering), with the 0.3.0 release row added in dev after the push.

## Open decisions (proposed answer for each)

1. A new permission key or a property of the role? Proposed: a new key, orgs.read_all ("Read people, contacts, and history in every organization"), given to CASWJ staff by the migration and visible on the Roles page. It counts only through a CASWJ membership (criterion 5). Fits how every other access works and shows up in the Roles screen.
2. Do staff see onboarding checklists? Proposed: no for now. Checklists stay with administrators and AO Chairs and Vice Chairs (Task 5b). Staff do see people's positions, since positions follow people reading.
3. Do staff see the Imports history? Proposed: no. Imports stay administrator-only (Task 6 decision 5). Staff see each contact's source on the Contacts page, as AO leaders do.
4. Feedback: unchanged. Staff submit and read their own; administrators read all (decided 2026-11-05).
5. Which test inbox to use for the staff browser check. Proposed: Dillon Workman (test), as a second membership in CASWJ; its WJS membership stays.

## Results (2026-11-05)

- Dry run showed only 20261105000005_staff_read_all.sql (no seed, no roles); applied to caswj-portal-dev. Read-only check: 13 of 13 migrations, 5 permissions, CASWJ staff holds orgs.read_all, other roles unchanged.
- Tests: 129 database (15 new in tests/db/staff-read.test.mjs) and 35 app tests pass; typecheck and build pass.
- Browser, as administrator: Roles page shows the new permission on CASWJ staff. Dillon added a CASWJ staff membership to Dillon Workman (test) through the person page.
- Browser, as Sample Test Chair (WJS AO leader): Contacts still WJS only, own-organization wording. Unchanged.
- Browser, as Dillon Workman (test) with CASWJ staff: People shows CASWJ, WJS, and WJYT (14 people) with "every organization" wording and no change buttons; Contacts shows WJS and WJYT (6); a WJYT person's page shows memberships, positions, and history with no controls; Imports and Onboarding are not in the menu; /imports says administrators only; /onboarding goes Home; /people/new and /people/bulk refuse.
- Suspend: Dillon suspended the CASWJ staff membership; on the next page load People and Contacts showed WJS only and the WJYT person's page no longer opened.
- Fix found during the check: the Imports page told staff "your organization's contacts"; now "every organization's" for staff.
