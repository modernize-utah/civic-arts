# Task 2.9: Pilot review release

Status: Approved 2026-11-06 by Dillon (Checkpoint 1), with decisions 1 and 2 answered and decision 3 as proposed. Phase 2 (docs/phases/phase-2-plan.md). Mostly a checklist and a written package, like Task 8; no new features and no migration. Built after Tasks 2.6 to 2.8.

## Who and what

- Dillon receives one review package for the Phase 2 milestone ("both pilots can maintain core reporting and produce a draft annual summary"), shown on the dev preview with sample data (decision 1). Dillon is the only reviewer (decision 2).
- No production, no portal.wjarts.org, no real records, no invitations, no email to anyone. Real pilot use waits for the production setup task (docs/tasks/task-prod-setup-criteria.md) and the retention rules.

## The package (docs/phase-2-review.md)

1. Preview link: the Vercel deployment of the release commit, behind Vercel Authentication and the portal's own sign-in.
2. Change summary: what Phase 2 delivered, task by task (2.1 to 2.8), in plain words, with the commit for each.
3. Milestone walkthrough, with sample data for WJS and WJYT: enter numbers with autosave, add events and rehearsals, count enrollment, set goals and see comparisons, import a sample budget and a sample volunteer file, and open each AO's draft annual summary and the combined view.
4. Verification results: test counts, hand checks with dates, and the isolation checks below, each passed or failed.
5. Limitations: what is not done or not decided (Open metrics, negative budget amounts, grant budget categories #18, dollar value of volunteer time, production setup, retention rules, Privacy and Terms text, font licenses, key rotation #16).
6. Rollback plan: Vercel instant rollback to the previous deployment; each Phase 2 migration listed with its undo or a note that it only adds.
7. Release row on the Releases page after the push.

## Acceptance criteria

1. The release commit is on GitHub main, deployed by Vercel, and the footer version and build match it.
2. All automated tests pass on the release commit; counts in the package.
3. Isolation checked on the deployed preview with sample accounts: a WJS person cannot see WJYT reports, finance, volunteer names, or summaries, and the reverse; a contributor sees no finance (unless Treasurer of that AO) and no volunteer names; a board reviewer sees only the combined view; an ended, suspended, or revoked person is refused on the next page load; a signed-out visitor sees only sign-in, privacy, and terms.
4. Every migration is applied to caswj-portal-dev and the dev migration history matches the repository.
5. Dev holds only sample records plus Dillon's own and his test inboxes (a check lists any email that is not example.com). No real budget, volunteer, or youth record.
6. No secret key, password, or token in the repository or its history (scan result in the package).
7. Each new page checked at desktop and phone width, keyboard only, and with reduced motion; findings fixed or listed as limitations.
8. The package is one plain-language document without em dashes.
9. Nothing in this task sends email, invites anyone, or changes production.

## Out of scope

Production setup and real data (its own task); other reviewers (each a separate approval); Phase 3 to 7 work.

## Open decisions (proposed answer for each)

1. Where. Answered by Dillon 2026-11-06: dev preview with sample data, as in Phase 1. The milestone is shown with sample data; real pilot use comes with production.
2. Reviewers. Answered by Dillon 2026-11-06: Dillon only.
3. Version. Proposed: the batch of 2.6 to 2.8 ships as one minor version (0.11.0) and 2.9 is that release's review; fixes found in review step the patch number. 1.0.0 stays for the first production release. Answered by Dillon 2026-11-06: as proposed.
