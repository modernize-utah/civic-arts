# Task 8: Review release

Status: Done 2026-11-05. Approved by Dillon 2026-11-05 (session 6), decisions answered as proposed. Results in docs/phase-1-review.md. Drafted 2026-11-04. This task is mostly a checklist and a written package, not new features. Every outward step (sharing a link, inviting a reviewer, any production change) is its own approval, one step at a time.

## Who and what

- Dillon receives one review package for the Phase 1 milestone: "a restricted, deployed prototype usable for review, with access isolation verified."
- The prototype stays on the dev projects (Vercel CASWJ Dev, Supabase caswj-portal-dev) with sample data only. This task does not create production, use portal.wjarts.org, or invite real people.

## The package

1. Preview link: the Vercel deployment for the release commit, behind Vercel Authentication and the portal's own sign-in.
2. Change summary: what Phase 1 delivered, task by task, in plain words, with the commit for each.
3. Verification results: automated test counts and what they cover, hand checks with dates, and the isolation checks below, each marked passed or failed.
4. Limitations: what is not done or not decided (Open permission cells, placeholder Privacy and Terms text, missing logo files, font licenses, email sender limits, anything in the backlog that reviewers may expect).
5. Rollback plan: how to return to the previous release (Vercel instant rollback to the previous deployment) and how database changes are undone or why they are safe to leave (each migration listed with its undo or a note that it only adds).
6. Release row: the release added to the Releases page with its version, build, date, and summary (Task 7), as a deliberate step. There is no release screen, so the 0.2.0 row is inserted into dev directly after the push (covered by the criteria approval).
7. Walkthrough: a short guided script (what to click, what to look for) as a section of the same document.

## Acceptance criteria

1. The release commit is on GitHub main, deployed by Vercel, and the version and build shown in the portal footer match that commit.
2. All automated tests pass on the release commit, and the counts are in the package.
3. Isolation verified on the deployed preview with sample accounts, not only in tests: a WJS person cannot see WJYT people, contacts, imports, or history, and the reverse; an ended, suspended, or revoked person is refused on their next page load; a signed-out visitor sees nothing but the sign-in, privacy, and terms pages.
4. Every migration in the repository is applied to caswj-portal-dev, and the dev migration history matches the repository exactly.
5. The dev database holds only sample records plus Dillon's own record. A check lists any person or contact whose email is not example.com, and the only ones are Dillon's own record and his three test inboxes, which are marked sample (Sample Test Chair, Dillon Workman (test), Sample Test WJYT Volunteer).
6. No secret key, password, or token is in the repository or its history (scan result in the package).
7. Each page is checked at desktop and phone width, with keyboard only, and with reduced motion turned on. Findings are listed, fixed or recorded as limitations.
8. The package is a single document in the docs folder (docs/phase-1-review.md), written in plain words without em dashes.
9. Nothing in this task sends email, invites anyone, or changes production. Sharing the preview with any reviewer other than Dillon is a separate approval.

## Out of scope

Production setup (caswj-portal-prod, portal.wjarts.org, Vercel Pro), real people or records, invitations, notifications, and Phase 2 work.

## Decisions (answered 2026-11-05, as proposed)

1. Reviewers: Dillon only for now. Any other reviewer is a separate approval (each needs a registered email, a dev sign-in, and Vercel access).
2. Release numbering: 0.1.0 was the app shell; 0.2.0 is this Phase 1 review release. Later Phase 1 changes step the minor number (0.3.0), fixes step the patch number (0.2.1), and 1.0.0 is kept for the first production release.
3. Walkthrough: yes, a short script inside docs/phase-1-review.md.
