# Task 5: Admin screens for people, roles, and memberships

Status: Approved by Dillon 2026-11-04. AO leaders cannot add anyone or assign memberships (administrators only). Ending dates take effect at the end of the chosen day. Added with approval: a person can be registered without portal access (for example a key volunteer), and access can be granted later; this supports the onboarding checklists in Task 5b.

## Who and what

- System administrators manage people, registered emails, roles, and memberships from the portal. Everything they do is enforced by the database rules from Task 3, using their own sign-in (no secret key).
- AO leaders and contributors get a read-only People page limited to their own organization (people.read). Staff and board reviewers see only themselves until their Open permissions are decided.
- Dev uses fictional sample people. Registering a real person (a reviewer) needs Dillon's approval first, as with his own record.

## Screens

1. People: a list with search by name or email and filters for organization, role, and status (active, suspended, ended, revoked, not yet signed in).
2. Person: name, email, city of residence, sign-in status, every membership past and present, and that person's change history.
3. Register a person: name, email, city of residence (optional), and a first membership (organization, role, start date).
4. Roles: list of roles; create a role, rename or describe it, choose its permissions from the fixed list, and deactivate it.
5. Bulk assign: choose several people, then give them one role in one organization with a start date, in a single step.
6. Organizations: read-only list of CASWJ, WJS, and WJYT.

## Acceptance criteria

1. Only system administrators see and can use register, edit, membership, role, revoke, and bulk actions. The database refuses these for anyone else even if they call it directly (already true from Task 3; tested again through the screens).
2. Registering a person creates the person, their registered email, and the first membership together. If any part fails, nothing is saved. A duplicate email (any capitalization) is refused with a clear message naming the existing person.
3. Memberships can be added, given an end date, suspended with an optional reason, and reactivated. Ending or suspending takes effect on that person's next page load.
4. Revoking an email removes all access at once, signs the person out everywhere, and stops any future codes. Restoring it lets them sign in again. Both ask for confirmation first.
5. Nobody can remove the last active system administrator: ending, suspending, or revoking that would leave zero active administrators is refused by the database with a clear message.
6. Roles: renaming or changing permissions takes effect for everyone with that role on their next page load. A role in use cannot be deleted, only deactivated. The permission list itself cannot be changed from the screens.
7. Bulk assign shows a preview (who, what role, which organization, start date) before saving, saves all or nothing, and skips people who already hold that exact active role there, listing them.
8. Every change writes the history with who, what, and when, and the Person screen shows it in plain words (for example "Role changed from Contributor to AO leader by Dillon Workman").
9. A blocked change never looks like success. When the database refuses or changes nothing, the screen says the action was not allowed or not saved.
10. If two administrators edit the same person at once, the second save is refused with "This person was changed by someone else. Reload to see the latest." instead of silently overwriting.
11. No youth fields or youth records anywhere. Fields are limited to what the data dictionary lists.
12. Automated tests cover the last-administrator rule, all-or-nothing registration and bulk assign, the conflicting-edit check, and that non-administrators are refused. Each screen is checked by hand in the browser.

## Design proposals needed (not in the brand guidelines yet)

Tables, form fields, status labels, and confirmation dialogs. I will show the proposed styles on the first screen for Dillon's review before using them on the rest.

## Out of scope

Sending invitation emails (people sign in with a code once registered; an invitation email is a separate approval), importing people from a spreadsheet (Task 6 covers contacts), profile photo and biography, editing organizations, and decisions on the Open permission cells.

## Decisions needed

1. Should AO leaders be able to register people or assign memberships in their own organization? The matrix marks this Open. Proposed: administrators only for Phase 1.
2. When a membership ends, should it end at the end of the chosen day (current behavior) or immediately? Proposed: end of day, with suspension for immediate removal.
