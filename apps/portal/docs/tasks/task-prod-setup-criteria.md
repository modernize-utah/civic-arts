# Production setup

Status: Approved by Dillon 2026-11-06 (Checkpoint 1), with every decision answered or accepted as proposed. Proposed in the Phase 2 plan, decision 1. No code yet. Every outward step (creating projects, changing DNS, connecting email, inviting anyone) is Dillon's own action or needs his approval, one step at a time. Real records also wait for the retention rules' final approval after the adviser review.

This task sets up the real portal at portal.wjarts.org, separate from dev, so the pilots can enter real numbers. It must be done, with the retention rules approved, before any real record is entered.

## What it sets up

| Piece | Proposed |
| --- | --- |
| Database | A new Supabase project, caswj-portal-prod, owned by admin@wjarts.org with two-factor sign-in, on the free plan (decision 1) |
| Hosting | A Vercel production project on the free (Hobby) plan (decision 1), with the custom domain portal.wjarts.org |
| Email | Sign-in codes sent from portal@wjarts.org, as on dev (decision 3) |
| Data | Every migration applied; lists that ship in migrations (positions, onboarding items, metric catalog, budget line list, task categories); no seed or sample data; Dillon's own administrator account only |
| Text | Privacy and Terms pages with approved text (decision 6) |
| Rules | Retention rules approved (decision 5) |

## Acceptance criteria

1. Production and dev are separate: different Supabase projects, different keys, different Vercel projects; no production key in the repository or on dev; the footer says "production" on production and "dev" on dev.
2. The production database has every migration and nothing else: no sample people, contacts, events, numbers, budgets, or volunteer entries. A check lists every person and record, and the only person is Dillon.
3. portal.wjarts.org serves the production build over HTTPS, and sign-in by email code works for Dillon's account only. No self-registration.
4. Sign-in codes are sent by the production email setup and arrive within the stated limits (decision 3).
5. Backups: what the free plan keeps is written down, and a manual export is taken before the first real records and after each pilot period (decision 2).
6. Privacy and Terms show approved text, not placeholders.
7. Retention rules are approved and written in docs/, and the portal enforces any rule that needs code (or the gap is listed as a limitation).
8. Rollback plan written: how to return production to the previous release, and what happens if the free database pauses.
9. Nothing in this task invites anyone, imports real records, or sends notifications. Inviting the first pilot people is its own approval.

## Out of scope

Real data entry and invitations (after this task, each approved); a QuickBooks connection (#19); paid plans until Dillon decides (decision 1); Phase 3 to 7 work.

## Open decisions (proposed answer for each)

1. Plans. Answered by Dillon 2026-11-06: free plans to start. Known limits to weigh (checked against current terms before setup, not assumed): Vercel's free plan is described for personal, non-commercial use (decision log 2026-11-04); Supabase's free plan pauses a project after a period without use and keeps fewer backups. Proposed: start free, and upgrade when Vercel says organizational use needs it, when real records go in, or when a pause would harm the pilots.
2. Backups on the free plan. Proposed: a manual database export by an administrator before real records go in and at the end of each month during the pilot, kept in the CASWJ Admin shared drive with restricted access. Answered by Dillon 2026-11-06: as proposed.
3. Email. Proposed: keep portal@wjarts.org through Gmail for production, as on dev. Open: whether Gmail's daily sending limits are enough once pilots sign in often (to be checked against current Google Workspace limits). Answered by Dillon 2026-11-06: keep Gmail for now; switch only if pilots hit the limits.
4. Who sets it up. Proposed: Dillon does each account step (create the project, add the domain in DNS, connect email) one step at a time with instructions; the agent applies migrations and checks the result after his OK. Answered by Dillon 2026-11-06: as proposed.
5. Retention rules. Answered by Dillon 2026-11-06: the agent drafts plain-language rules for each kind of record (people, contacts, reported numbers, budgets, volunteer entries, enrollment counts, change history, import files and fingerprints), marked Open where policy or law needs a human or professional decision, for Dillon to review. Drafted as its own document (docs/retention-rules.md), not invented as policy.
6. Privacy and Terms (GitHub issue #2). Answered by Dillon 2026-11-06: the agent drafts the text (docs/privacy-terms-draft.md) and Dillon approves it himself; nothing goes live until approved.
7. Key rotation. Proposed: rotate the keys in the Drive "API Info" doc (#16) before production, since production should not start with keys that were readable on a shared drive. Answered by Dillon 2026-11-06: as proposed.
