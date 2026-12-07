# Phase 1 review release: version 0.2.0

Status: Complete 2026-11-05 (Task 8, docs/tasks/task-8-criteria.md, approved 2026-11-05). Every check below passed or is listed under Limitations.

Milestone: a restricted, deployed prototype usable for review, with access isolation verified. Reviewer: Dillon only (decision 1). Everything is on the dev projects (Vercel CASWJ Dev, Supabase caswj-portal-dev) with sample data. Nothing here touches production, sends email, or invites anyone.

## 1. Preview link

- Link: https://caswj-portal.vercel.app (Vercel team CASWJ Dev, project caswj-portal, deployed from main at 3d3f186 on 2026-11-05).
- Who can open it: only accounts admitted by Vercel Authentication (today, the admin account), and then only registered emails through the portal's own email code sign-in.
- Release commit: 3d3f186 (3d3f1861a2f6ccbec70cffaf303e164abd51e1c1), on GitHub main since 2026-11-05 (fast-forward from e04052d, checked with ls-remote).
- Footer: Passed. It reads "Version 0.2.0 (3d3f186, production)", matching the release commit. "production" is Vercel's name for the deployment from main; it is still the dev team and the dev database, not portal.wjarts.org.
- Vercel protection: Passed. A request without the Vercel sign-in cookie is refused before it reaches the portal.

## 2. What Phase 1 delivered

| Task | What it does, in plain words | Commit on main |
| --- | --- | --- |
| 1. App shell | The portal frame: navy sidebar, current page highlighted, footer with Privacy, Terms, office address, and the version. | 5ee5628 |
| 2. Dev deployment | Vercel CASWJ Dev with deployment protection; Supabase caswj-portal-dev linked with the publishable key only. | (settings, no code) |
| 3. Database and security | All Phase 1 tables, with security rules in the database on every table, and change history on every change. Each organization sees only its own records. | 2267075, 9a17d17 |
| 4. Sign-in | Invitation-only email code sign-in. No passwords, no self sign-up. Unregistered and revoked emails get no code, and the message never says whether an email is registered. | e8ad9ed to 2324976 |
| 5. People, roles, memberships | Administrators register people, edit roles, assign, suspend, and end memberships, and bulk assign. The last administrator cannot be removed. Dates follow Utah time. | a7c7c6a to bb262d6 |
| 5b. Onboarding | Positions (Chair, Treasurer, and so on) and onboarding checklists by group. "Portal access granted" is checked automatically. An AO Chair or Vice Chair sees their AO's checklists read-only. | 4fef003, 09b2d0c, dd227d7 |
| 6. Contact import | Administrators upload a sample contacts CSV, match columns, preview, then save. The same file twice is blocked, and row problems are listed. Contacts page for anyone allowed to read contacts. | e04052d |
| 7. Feedback and versions | Feedback form (with page and version attached), Releases page, page comment tool (Fix or Feedback on any element), and replies on feedback items. | 22c2232, ab60712, 8b31664 |
| 8. Review release | This package, version 0.2.0, and the 0.2.0 Releases row. | 3d3f186 (version) |

## 3. Verification results

Checked 2026-11-05 unless noted.

| Check | Result |
| --- | --- |
| Automated tests on the release code | Passed: 114 database tests (security rules, isolation, revoked access, sign-in gate, admin functions, onboarding, feedback, comments, replies, import) and 32 app tests (messages, history wording, session handling, onboarding, feedback, import parsing). Typecheck and production build pass. These ran on the exact tree of release commit 3d3f186. |
| Dev migrations match the repository (criterion 4) | Passed. All 12 migrations, 20261104000001 to 20261105000004, are applied to caswj-portal-dev and the history matches the repository exactly. Release 0.2.0 adds no migration. |
| Only sample records in dev (criterion 5) | Passed. 14 people: 13 marked sample, plus Dillon's own record. The only people whose email is not example.com are Dillon (executivedirector@wjarts.org) and his three test inboxes, all marked sample: Sample Test Chair, Dillon Workman (test), Sample Test WJYT Volunteer. Their four registered emails are the only other non-example.com addresses. 6 contacts, all sample and all example.com. |
| No secrets in the repository (criterion 6) | Passed. All 32 commits on every branch were searched for Supabase secret keys, service role keys, signed tokens, Stripe, GitHub and AWS keys, private keys, and passwords: none found. The only environment file ever committed is .env.example, with empty values. .env.local and supabase/.temp are ignored. |
| Pages at phone width (375 px) | Passed for every page a WJS Chair can open, plus Privacy, Terms, Access ended, and Page not found: no sideways page scroll. Admin-only pages were checked at phone width in Tasks 5, 5b and 6 on the local build; not rechecked on the preview (no administrator session in the browser pane), listed under Limitations. |
| Keyboard only | Passed. "Skip to main content" is the first stop, the focus outline is visible (white on navy in the sidebar), every control has a name, and every button is at least 44 px tall. |
| Reduced motion | Passed (code check). One rule turns off all animation and transition for people who turn off motion; the comment tool's outline has its own rule. There are no other animations. The browser pane cannot switch the setting on, so this was not watched on screen. |
| Signed-out visitor (criterion 3, local) | Passed on the local build: every portal page sends a signed-out visitor to sign in, with no names in the page. Only Sign in, Privacy, Terms, and Access ended open. On the preview: Passed 2026-11-05 (14 pages tried with no portal session; all portal pages went to Sign in, with no sample data in the page). |
| WJS sees only WJS (criterion 3, local) | Passed on the local build as Sample Test Chair: People and Contacts show WJS only, and Imports is refused. On the preview as Sample Test Chair (WJS), 2026-11-05: Passed. People 9 shown, all WJS, and 0 with the WJYT filter; Contacts 4 shown, all WJS, and 0 with the WJYT filter; Onboarding 2 checklists, both WJS; Imports, Items and groups, Register, and Bulk assign refused. As Sample Test WJYT Volunteer (WJYT), 2026-11-05: Passed. People 2 shown, both WJYT, and 0 with the WJS filter; Contacts 2 shown, both WJYT adults, and 0 with the WJS filter; opening WJS people by direct link (Sample WJS Leader, Sample Test Chair, Dillon Workman (test), and an access page) shows Page not found; the saved WJS import and Imports are refused; Onboarding sends a volunteer home (only a Chair or Vice Chair has that view); no WJS name or email appears anywhere in the page data of 9 pages. No youth names anywhere. |
| Suspended person refused on next page load (criterion 3) | Passed on the preview 2026-11-05, and covered by database and app tests. Signed in as Dillon Workman (test); Dillon, as administrator in another browser, suspended that WJS membership; the next page load showed "Your access has ended or is paused" and signed the person out, and People, Contacts, and Feedback then went to Sign in. Ended and revoked access are covered by tests (revoked accounts are deleted, so no code is sent). |

Findings during the page checks: none new.

## 4. Limitations

- Permissions: at the review release 14 cells in docs/permissions-matrix.md were Open. Dillon answered all of them on 2026-11-05, and CASWJ staff read access was built in Task 9 (0.3.0). Still open: certification and finalizing (Phase 4) and participant accounts.
- Privacy Policy and Terms of Use are placeholder text.
- Logo files are missing; the sidebar shows "Logo file needed". No favicon.
- Font licenses for Avenir Next and Helvetica Neue are unconfirmed; the app uses the fallbacks.
- Email: codes are sent through portal@wjarts.org (Google Workspace), so Google's sending limits apply. Supabase's own sign-in rate limits were not reviewed.
- Fixed after the review release: the footer said "production" (Vercel's word for the main branch). Version 0.2.1 (commit 4745919) shows "dev" instead; see the 0.2.1 note in section 6.
- Vercel is on the Hobby plan; Hobby terms for organizational use are unverified. Production (Vercel Pro, caswj-portal-prod, portal.wjarts.org) is not set up.
- Styles still waiting for Dillon's review in app/globals.css: onboarding, comment tool, reply thread, import.
- Not in Phase 1 and may be expected by reviewers: reporting, notifications, autosave, integrations, ticketing, Google sign-in (on hold), onboarding by private link (Task 5c draft).
- Admin-only pages not rechecked at phone width on the preview (checked locally in Tasks 5, 5b and 6).
- Not checked on screen: the sender's view of an administrator reply and of a closed item (covered by tests).
- Retention rules are undecided, so no real records can be imported.

## 5. Rollback plan

- App: in Vercel (CASWJ Dev), open Deployments, find the previous deployment (main at e04052d), and use Instant Rollback. Then revert the release commit on main so the next deploy does not bring it back.
- Database: release 0.2.0 adds no migration and changes no schema, so rolling back the app needs no database change. The only database change is the 0.2.0 row in releases, which can stay (it is history) or be deleted by an administrator.
- Earlier migrations, for the record (all on dev only, sample data):
  - 20261104000001 schema, 20261104000002 security, 20261104000006 admin screens, 20261104000007 Utah dates, 20261104000008 last-admin fix, 20261105000001 onboarding, 20261105000003 replies: add tables, functions, and rules; safe to leave.
  - 20261104000003 sign-in and 20261104000004 finite ban: add the sign-in gate and change revoked accounts' block to 100 years; undoing would weaken the sign-in rules, so leave them.
  - 20261104000005: revoking deletes the sign-in account. This deletes data on purpose and cannot be undone, but it only affects revoked sign-in accounts.
  - 20261105000002 page comments: replaces the feedback status rule to add "In backlog"; safe to leave.
  - 20261105000004 contact import: removes the contacts.import permission from AO leaders and replaces import rules. Undo would be a new migration giving the permission back; not planned.

## 6. Release row

- 0.1.0 is already in dev (app shell, Nov 4, 2026, no build recorded).
- 0.2.0: added to dev 2026-11-05 after the push, build 3d3f186, "Phase 1 review release: sign-in, people and roles, onboarding, contact import, feedback and comments." The Releases page shows it as Current.
- 0.2.1: fix released 2026-11-05 (commit 4745919, on main and deployed, Vercel Ready). The footer now reads "Version 0.2.1 (4745919, dev)". Release row added to dev. No migration; rollback is Vercel Instant Rollback to the 3d3f186 deployment.

## 7. Walkthrough (about 20 minutes)

Use the preview link. Sign in each time with an email code sent to that inbox.

1. As Dillon (executivedirector@wjarts.org):
   - Check the footer reads Version 0.2.0 with the release build. Open Releases: 0.2.0 is marked Current.
   - People: open Sample WJS Leader, look at memberships, positions, onboarding, and history.
   - Onboarding: open Items and groups and see your lists.
   - Imports: open the saved WJS import and its row results. Do not upload anything new unless you want to test.
   - Feedback: send one feedback item, then reply to it and change its status.
   - Comment on this page: pick any element and leave a Fix.
   - Make the window narrow (phone width): the menu and tables should still work.
2. As Sample Test Chair (dworkman@wjarts.org), WJS:
   - People and Contacts show WJS only. Choosing WJYT in the filter shows nobody.
   - Onboarding shows WJS checklists read-only. Imports is refused.
   - Look for anything WJYT anywhere: there should be none.
3. As Sample Test WJYT Volunteer (marketing@wjarts.org), WJYT:
   - People and Contacts show WJYT only; nothing from WJS. No youth names anywhere (WJYT is counts only).
4. Suspended access:
   - Sign in as Dillon Workman (test) (dillonworkman@gmail.com) in one window. In another window, as Dillon, suspend that person's WJS membership. Reload the first window: it should show "Your access has ended or is paused". Then reactivate the membership.
5. Signed out: open the preview in a private window and try /people. You should land on Sign in.

Write what you notice with the feedback form or the comment tool, so it lands in the portal's own list.
