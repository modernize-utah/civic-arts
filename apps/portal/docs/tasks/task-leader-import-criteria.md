# Task: AO leader contact details, profiles, and the leaders import

Status: Approved by Dillon 2026-11-11 (Checkpoint 1): Parts A to C, then Part D (profiles).

Dillon has a CSV of artistic organization leaders with these columns: First Name, Last Name, Full Name, Artistic Organization, Role, Phone Number, Email Address, CASWJ Email Address, Mailing Address. He wants every column matched in the portal (2026-11-11). Answers already given: sign in with the CASWJ Email Address; add phone and mailing address to the portal; Chair and Vice Chair lead, everyone else contributes; a one-time import now, an upload screen later (backlog issue).

## Part A: Contact details on each person

1. Each person can have a Phone number, a Mailing address, and an Other email (not used for sign-in). All three are optional.
2. They show on the person's page in People, and administrators and the person themself can add, change, or clear them. Every change is kept in the change history with who and when.
3. Who can see them (decision 1): administrators, CASWJ staff, AO leaders in an organization the person belongs to, and the person themself. Contributors and Board reviewers do not see them. Enforced in the database, not only on screen.
4. Retention follows the approved People rule: email and phone (and the mailing address and other email, treated the same) are removed 7 years after the person's last membership ends.
5. No youth contact details: the fields are for adult leaders and members only, as everywhere in the portal.
6. One migration, applied to dev first (Checkpoint 2), then shipped (Checkpoint 3), then applied to production with Dillon's OK.

## Part B: One-time import of the leaders CSV (production)

7. Dillon gives the agent the CSV's location on this computer. It is never copied into the repository or the shared notes.
8. Matching rules:
   - Artistic Organization matches a portal organization name (ignoring capitals and extra spaces).
   - Role matches a portal position (Chair, Vice Chair, Secretary, Treasurer, Marketing/Communications, Social Media, Fundraising Representative, Director, Producer, 24-hour contact).
   - Sign-in email: CASWJ Email Address; if blank, Email Address. When both are present and different, Email Address goes into Other email.
   - Name: Full Name; if blank, First Name and Last Name.
   - A person can belong to several AOs (Dillon 2026-11-11). The same sign-in email on several rows is one person with a membership and position in each; an Artistic Organization cell may also list several AOs separated by commas or semicolons.
9. Access: Chair and Vice Chair get the AO leader role in their organization; every other position gets Contributor. Positions are recorded too, so the Treasurer sees finance figures as already decided.
10. Before anything is written, the agent shows Dillon a dry run: how many people, memberships, and positions would be added, and every row that does not match (unknown organization, unknown role, no email), which is left out until fixed.
11. The import runs only after Dillon approves the dry run. Running it again adds nothing twice (people are matched by sign-in email).
12. Everyone imported is on the sign-in list with no email sent. Afterwards a read-only check lists the counts and confirms no sample records.

## Part C: Welcome message

13. The agent drafts a short welcome email (what the portal is, how to sign in with an emailed code, the report opens November 16, 2026, and the deadline is January 31, 2027). Dillon reviews it and sends it himself. Nothing is sent without his OK.

## Part D: Profiles (added by Dillon 2026-11-11, built with Part A, before invitations)

Approved by Dillon 2026-11-11. Answers given: build before invitations; everyone signed in sees profiles; photos show only after an administrator approves them; fields Bio, Day job, Why I support the arts, Fun fact.

14. Each person has a profile with an optional photo and four optional answers: Bio (up to 1,000 characters), Day job (up to 120), Why I support the arts (up to 1,000), and Fun fact (up to 300).
15. The person and administrators change the profile. Every change is kept in the history (administrators read it).
16. Everyone signed in sees every profile: name, organizations and roles, approved photo, and the four answers. A new Profiles page lists everyone with portal access (photo, name, organizations), with a search by name and a filter by organization; each name opens that person's profile. Contact details are not shown there; they keep the rule in criterion 3.
17. Photo: one per person, a photo of themself, adults only (no youth photos). JPEG, PNG, or WebP, up to 5 MB. Stored privately; shown only through a short-lived link to people allowed to see it.
18. Photo approval: a new or replaced photo is Waiting for approval. Until an administrator approves it, only the person and administrators see it, and everyone else sees the initials placeholder. A photo an administrator uploads for someone is approved at once. Administrators see a list of photos waiting on the Profiles page, with Approve and Decline (decline takes an optional reason the person sees). The previous approved photo stays visible until the new one is approved.
19. The person or an administrator can remove the photo at any time; it disappears for everyone at once.
20. Retention (Dillon 2026-11-11, shorter than the People rule because profiles are not records): a profile is hidden from everyone else as soon as the person has no current membership, and the photo and the four answers are removed 30 days after their last membership ends. Limitation: the portal has no scheduled clean-up yet (true of every retention rule); an administrator runs the removal, and scheduling it is listed for later.
21. Enforced in the database and storage rules, not only on screen; tests cover who sees, who changes, and that waiting or declined photos are hidden from others.
22. Home links to "Your profile". Nothing is emailed when a photo is approved or declined (the person sees the status on their profile).

## Decisions (answered by Dillon 2026-11-11)

1. Who sees contact details: as proposed (criterion 3).
2. Who edits them: administrators and the person themself (not as proposed; the proposal was administrators only).
3. Personal email when it differs from the CASWJ one: kept as Other email.
4. Positions not on the list: listed in the dry run and left out; Dillon decides each one.

## Out of scope

An upload screen for leader lists (issue #26); invitations by email from the portal.

## Built (2026-11-11, version 0.16.0)

- Migrations 20261112000001_contact_details.sql and 20261112000002_profiles.sql applied to dev with Dillon's OK (dry run showed only those two; 28 of 28 match; no table without row-level security; people.contact only on AO leader and CASWJ staff; profile-photos bucket private).
- 265 database and 102 app tests, typecheck, and build pass.
- Browser-checked on dev as administrator: Profiles list, own profile save (Fun fact "dev sample data"), photo upload (a generated "dev sample" image, approved at once because an administrator added it), contact details save (sample 555 number). Fixed during the check: initials skip "(test)"; the profile header wraps.
- Not checked in a browser: a non-administrator's photo waiting for approval, Approve and Decline on the Profiles page, phone width, keyboard only (database tests cover the rules).
