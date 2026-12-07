# Task: View as (a role or a person)

Status: Approved by Dillon 2026-11-10 (Checkpoint 1), to build now (decision 5). The migration comes back at Checkpoint 2. Backlog issue #22.

Administrators need to check what other people get in the portal, especially after changing or adding a role, and before launch (the annual report's AO and board screens). "View as" lets an administrator see the portal as a chosen role in a chosen organization, or as a chosen person, with the database applying that role's or person's rules exactly as it would for a real sign-in.

## How it works (plain words)

- Every permission rule in the database starts from one question: "who is signed in?" While an administrator is viewing as someone, the database answers with the viewed identity instead, so menus, pages, lists, and data all follow the same server-side rules as a real sign-in. Nothing is only hidden in the interface.
- **View as a role:** each administrator has one hidden stand-in account. Starting a role view gives the stand-in exactly that role in that organization (and, if chosen, the Chair or Vice Chair position) and nothing else. This also works for a new role that nobody holds yet.
- **View as a person:** the portal acts as that real person, with their memberships and positions as they are today.

## Who

| Action | Administrator | Everyone else |
| --- | --- | --- |
| Start View as (a role in an organization, or a person) | Y (decision 3) | N |
| Make changes while viewing as a role | Dev only (decision 2) | N |
| Make changes while viewing as a person | N (always read only) | N |
| See the View as history (who viewed as what, when) | Y | N |

## Acceptance criteria

1. **Start.** Administrators get a "View as" control (on the Roles page, on each role, and on each person's page). Choosing a role asks for the organization and, optionally, Chair or Vice Chair. Choosing a person starts right away. CASWJ-wide roles (for example Board reviewer, CASWJ staff) use the CASWJ organization.
2. **Same rules as a real sign-in.** While viewing, every page, menu item, list, number, and file the viewed identity could not reach is refused by the database, not only hidden. The administrator's own access does not leak into the view.
3. **Banner.** Every page shows a clear banner: "Viewing as [role] in [organization]" or "Viewing as [person]", with "Read only" or "Changes allowed (dev sample)", the time left, and a Stop viewing button. It stays visible at desktop and 375 px and works with the keyboard.
4. **Read only (decision 2).** On production, and on dev when viewing as a real person, the database refuses every save, upload, approval, submit, comment, score, and finalize. Pages still show their buttons so the screen looks real; using one gives a plain message ("Not saved. You are viewing as someone else, read only.").
5. **Changes on dev (decision 2).** On dev only, while viewing as a role, saves go through as the stand-in account, so whole flows (answering, approving, replying, scoring) can be tried with sample data. History shows these as "Preview: [role] in [organization] (by [administrator])". The database knows which environment it is in from a setting made once per project; if the setting is missing, it treats itself as production (read only).
6. **The stand-in stays hidden.** Stand-in accounts cannot sign in, never receive email, and never appear in People, Contacts, rosters, compliance lists, counts, reminders, the staff review list, or board results as a person. Their sample changes on dev stay visible where the data itself shows (for example an answer they typed).
7. **Ending (decision 4).** View as ends with Stop viewing, after 60 minutes, or at sign-out, whichever comes first. Ending returns the administrator to their own access on the page they were on (or Home if it is not allowed to them). Starting a new view ends the old one.
8. **Record.** Each start and stop is recorded with who, as what or whom, the environment, and when. Administrators can read this history.
9. **Isolation.** Only an active administrator can start a view; if their own access ends or is revoked, the view ends on the next request. A viewed person's access ending also ends the view. No one can view as an administrator role (to avoid going in circles); viewing as another administrator person is refused.
10. **Checks.** Desktop and 375 px, keyboard only. Viewing as an AO member (reply to a staff comment on dev), as a Board reviewer (board screen during the window), and as CASWJ staff (staff review list) matches what the permissions matrix says.
11. **Automated tests.** Only administrators can start; the database answers as the viewed identity; every write refused when read only (each kind of write tried); dev role views can write and history records the preview; the stand-in never appears in people lists; ending by stop, time, sign-out, and revoked access; viewing as an administrator refused. Existing tests pass.

## Out of scope

Viewing as several roles at once (a real person view covers people with several roles); emailing or notifying anyone; changing roles from inside the view.

## Open decisions (proposed answer for each)

1. What to view as. Proposed: both a role (with a hidden stand-in) and a real person. Answered by Dillon 2026-11-10: both.
2. Changes while viewing. Proposed: read only everywhere. Changed by Dillon 2026-11-10: changes allowed on dev when viewing as a sample role (the stand-in); viewing as a real person and anything on production stay read only.
3. Who can use it. Proposed: administrators only. Answered by Dillon 2026-11-10: as proposed.
4. Ending. Proposed: a Stop viewing button, after 60 minutes, or at sign-out; each start and stop recorded. Answered by Dillon 2026-11-10: as proposed.
5. When to build. Proposed: now, ahead of Phase 3, because it lets Dillon check the annual report's AO, staff, and board views before launch. Answered by Dillon 2026-11-10: build now.
6. Migration. Proposed: the stand-in accounts, the view sessions and their history, the environment setting, the "who is signed in" change, the read-only guard on every write, and hiding stand-ins from lists. Comes back at Checkpoint 2.

## Results (2026-11-10; not pushed yet)

- Migration 20261111000002_view_as.sql applied to dev with Dillon's OK (dry run showed only that file, no seeds or roles; 26 of 26 match), and dev marked environment = development (app.settings). Verified read-only: all 68 tables carry the read-only guard, none missing.
- How it is built: app.current_person_id() answers with the viewed identity while a view is active (app.real_person_id() is the person behind the sign-in). A role view's role and position are virtual: they live on the view session and are read by app.my_memberships() and app.my_positions(), which the permission checks now use (holds, sees_onboarding_in, can_see_finance, is_ao_chair, my_checkin_reminders, submit_annual_report, my_access). So the stand-in never appears in memberships, positions, rosters, counts, compliance, or reports. A statement-level trigger on every table in public refuses writes while a read-only view is active; a restrictive storage policy refuses uploads. Stand-ins are hidden from people lists by a restrictive policy and have no sign-in.
- Built: View as page (/view-as, administrators; linked from Roles and from each role): pick a role (administrator roles not listed), its organization (CASWJ for CASWJ roles, an AO otherwise), and optionally Chair or Vice Chair; or pick a person with portal access; recent views with who, what, changes, started, and ended. "View as [person]" button on each person's page. The banner on every page (role or person, Read only or Changes allowed (dev sample), end time, Stop viewing). Sign-out ends the view. Read-only refusals show "Not saved. You are viewing the portal as someone else, read only."
- 8 new database tests (254 in all) and 97 app tests, typecheck, and build pass.
- Browser check as administrator on dev: viewed as AO leader (Chair) in WJS: the home page showed only that role, the menu dropped the administrator pages and kept Budgets (the Chair sees finance), the banner said Changes allowed (dev sample); sent a sample feedback message, which went through as the stand-in. Stopped (menu back right away). Viewed as Sample WJS Leader from the person page: banner Read only; sending feedback was refused with the read-only message. Banner checked at 375 px. History listed both views.
- Fixed during the check: the person list was empty (two links between people and allowed emails); starting or stopping did not redraw the menu until a reload; the home greeting for a role preview.
- Not checked yet: keyboard-only use of the View as page and banner; the 60-minute end in the browser (covered by database tests); a Board reviewer and CASWJ staff view in the browser.
- Note for future migrations: every new table needs the zz_view_as_guard trigger; tests/db/view-as.test.mjs fails if one is missing.
