# Production setup guide

Status: Done 2026-11-11, with the changes recorded in "What was actually done" below. The rest of the guide is kept as written for reference.

Current mail (2026-12-18): sign-in codes and reminder emails now send through Resend from `noreply@artsis.org`. The SMTP steps below are the 2026-11 setup history. See [docs/email.md](../../../docs/email.md).

## What was actually done (2026-11-10 and 11)

- Database: no new project (the free plan allows two). Production is the former CASWJ Web Software Tools project, renamed caswj-portal-prod (ref jhbctgaevtfgdlqogadr, us-east-1). A JSON backup of its tables was taken first and saved by Dillon to the restricted shared drive. Run in this order, each with Dillon's OK: supabase/production/legacy-move.sql (old organizations and people tables to a "legacy" section), the 26 migrations, supabase/production/tools-access.sql (the agenda tables keep the public-key access they had; a migration removes it otherwise), supabase/production/start.sql. tests/db/production-start.test.mjs runs the same sequence on a copy. Agenda access gap: issue #25.
- The Supabase command line needs Docker for "db dump", which this computer lacks; the backup was made with read-only queries instead.
- Auth: email codes had to be set to 6 digits (production defaulted to 8).
- Vercel: the project is in the team named "CASWJ Dev" (a label only). The import screen had no settings step: deploy first, then add the settings and redeploy. The two NEXT_PUBLIC_ settings must be the Config type (Vercel refuses public names as Secret, and a saved Secret cannot be changed: remove it and add it again). Do not add Vercel's Supabase integration (it copies secret keys).
- Domain: portal.wjarts.org is a CNAME at GoDaddy (domaincontrol.com) pointing to Vercel.
- Verified 2026-11-11: 26 of 26 migrations; the only website-reachable tables without access rules are the seven agenda builder tables (#25); the app's internal tables match dev; the only person is Dillon, signed in and linked; footer "Version 0.15.0 (53d5bbd, production)"; signed-out visitors reach only sign-in, Privacy, and Terms over HTTPS.
- Still open from Part D: the first manual database export (step 16), and the Privacy and Terms effective date plus version 1.0.0 (step 17), which need a push.

Original status: Draft, 2026-11-07. The step-by-step guide for the approved production setup task (docs/tasks/task-prod-setup-criteria.md). Nothing here has been done. Do not start until the retention rules are approved after the adviser review (CLAUDE.md: no real records before then).

How it works (decision 4): Dillon does each account step himself, one at a time, and tells the agent when it is done (a screenshot is fine). The agent does the code and database steps only after Dillon's OK, and checks each result read-only. Screens in Supabase, Vercel, and Google change often: if a step does not match what you see, stop and ask.

## Before starting

- Retention rules approved (docs/retention-rules.md) after the accountant or attorney review.
- Keys in the Drive "API Info" doc rotated (#16, decision 7).
- The current release is pushed and checked on dev.

## Part A: Database (Supabase)

1. Dillon: in Supabase, signed in as admin@wjarts.org (two-factor on), in the CASWJ organization, create a new project named caswj-portal-prod on the free plan, in the same region as dev. Save the database password in the password manager, never in Drive or the repository.
2. Dillon: send the agent the project reference (the short code in the project's address). Not the password or any key.
3. Agent, after Dillon's OK: link the project, run a dry run, and show the list of migrations (it should be every file in supabase/migrations and nothing else: no seed). Then apply.
4. Agent, after Dillon's OK: run the one-time production start script (see Part E). Then a read-only check: every table has row-level security, the migration list matches, and the only person is Dillon.
5. Dillon: in Authentication settings, turn on the Before User Created hook (Postgres, app.before_user_created) and set the email code to expire after 600 seconds, as on dev.
6. Dillon: connect custom email (SMTP) with portal@wjarts.org and a new app password for production (not the dev one), sender name "CASWJ Portal". Then set the Magic Link and Confirm signup templates to show {{ .Token }}, as on dev.
7. Dillon: set the Site URL to https://portal.wjarts.org.

## Part B: Hosting (Vercel)

8. Dillon: create a new Vercel project from the same GitHub repository, on the free (Hobby) plan, named caswj-portal-prod. Do not reuse the dev project.
9. Dillon: add three settings to the new project: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY from the production Supabase project, and PORTAL_ENVIRONMENT=production. No secret key is used anywhere.
10. Dillon: decide whether Vercel Authentication stays on in front of production during the pilot (proposed: off, since the portal's own sign-in protects every page except sign-in, Privacy, and Terms).
11. Agent: check the deployment's footer reads "production" and the version of the release commit.

## Part C: Domain

12. Dillon: in Vercel, add the domain portal.wjarts.org to the production project. Vercel shows a DNS record to add.
13. Dillon: add that record where wjarts.org's DNS is managed. Tell the agent when Vercel shows the domain as valid.
14. Agent: check https://portal.wjarts.org loads over HTTPS, signed-out pages are only sign-in, Privacy, and Terms.

## Part D: First sign-in and backup

15. Dillon: sign in at https://portal.wjarts.org with executivedirector@wjarts.org and the emailed code. Confirm Home shows your name and System administrator.
16. Dillon: take the first manual database export (decision 2) and save it to the restricted folder on the CASWJ Admin shared drive. The agent writes the exact export steps at that time.
17. Agent: update the effective date on Privacy and Terms to launch day, record version 1.0.0 (first production release), and write the handoff.

After Part D, inviting the first pilot people, entering real numbers, and email reminders are each their own approval.

## Part E: The one-time production start (needs Dillon's approval of the exact script)

Dev gets its organizations, roles, and sample people from the seed file, which never runs on production. Production needs a short start script instead, with real (not sample) records only:

- Organizations: CASWJ and all nine AOs (Dillon 2026-11-07): Jordan River Chamber Orchestra, Literary Arts Society, Sugar Factory Playhouse, Visual Arts Society, West Jordan Community Band, West Jordan Jazz Band, West Jordan Symphony, West Jordan Winds, West Jordan Youth Theatre.
- Roles with their permission keys, as on dev today: System administrator; CASWJ staff (orgs.read_all, reports.enter, finance.read, volunteers.names); AO leader (people.read, contacts.read, audit.read, reports.enter, reports.submit, finance.read, volunteers.names); Contributor (people.read, contacts.read, reports.enter); Board reviewer (summary.combined).
- Dillon's own person record (executivedirector@wjarts.org, not sample) and a System administrator membership at CASWJ, and his email on the sign-in list.
- Reporting periods (Dillon 2026-11-07): calendar years 2025 and 2026, and fiscal years 2024-2025, 2025-2026, and 2026-2027.

Role descriptions drop the word "Proposed" (Dillon 2026-11-07). Nothing open in this part except approving the exact script before it runs.

## Rollback

- App: Vercel instant rollback to the previous production deployment.
- Database: migrations only add; if a release must be undone, roll back the app and leave the database. If the free database pauses after a period without use (check Supabase's current free-plan terms at setup), Dillon restores it from the Supabase dashboard.
