# Task 3.8: Pilot event and review release

Status: Criteria approved by Dillon 2026-11-10 (Checkpoint 1). Phase 3 (docs/phases/phase-3-plan.md, approved 2026-11-10, built after Phase 4). Mostly a checklist and a written package, like Task 2.9; no new features and no migration.

The Phase 3 milestone (handoff §16): a pilot event completes its operational and reporting cycle.

## The package (docs/phase-3-review.md)

1. Preview link: the Vercel deployment of the release commit, with the footer version.
2. Change summary: what Phase 3 delivered, task by task (3.1 to 3.7), in plain words, with the commit for each.
3. Pilot walkthrough: one event (decision 1) from next year's suggestion, through the workspace, template milestones, permits and purchases with approval, My tasks, the calendar, closeout, and its lessons in the draft annual summary.
4. Verification: test counts, hand checks with dates, isolation checks (a WJS person cannot see WJYT events, checklists, or lessons, and the reverse; only administrators approve; contributors cannot change owners or status).
5. Limitations: what is not done or not decided.
6. Rollback plan: Vercel instant rollback; each Phase 3 migration with its undo or a note that it only adds.
7. Release row on the Releases page after the push.

## Acceptance criteria

1. The release commit is on GitHub main, deployed by Vercel, and the footer version matches it.
2. All automated tests pass on the release commit; counts in the package.
3. Isolation checked on the deployed preview with sample accounts (Dillon signs in; never enter codes).
4. Every migration is applied to dev (and production, if used) and the migration history matches the repository.
5. The pilot event reaches Closeout complete, and its lessons and closeout status show in the AO's draft annual summary.

## Open decisions (proposed answer for each)

1. Pilot event. Proposed (plan decision 1): if production is live by then, one real WJS or WJYT event there; otherwise a sample event on dev, as in Phase 2. Open: which AO and which event. Answered by Dillon 2026-11-10: decide closer to the time, as proposed.
2. Reviewer. Proposed: Dillon only, as in Task 2.9. Approved with the criteria 2026-11-10, as proposed.
