# Handoff: public Fishbone Tool at portal.wjarts.org/fishbone-tool

Prepared Nov 13, 2026. Phases A and B done the same day (see Phase B for changes). Dillon reviews and approves each phase before the next one starts.

## Context

- Repo: `caswj-admin/caswj-portal` (GitHub). Vercel project `caswj-portal-prod` (team CASWJ Dev) serves `portal.wjarts.org`. A second Vercel project, `caswj-portal`, is linked to the same repo.
- Goal: a public page at `/fishbone-tool` that anyone with the link can open and edit without logging in. Everyone works on one shared, live diagram for a strategy meeting on Nov 14, 2026.
- Reference implementation: `fishbone-reference.html` (attached). It is the working Claude artifact version. The reference file is not in the repository (Dillon has it). Port its behavior and look; replace its storage (`window.claude` db/room capabilities) with Supabase tables and Supabase Realtime.
- Follow the repo's CLAUDE.md. Work one phase at a time and stop for Dillon's confirmation after each.

## What stays out of scope

- No other portal routes change. The rest of the portal stays behind login.
- No personal data beyond a self-typed display name and color per participant.
- No anonymous access to any existing table.

## Phase A: inspect (no changes)

Report back on:
1. Framework and router (App Router or Pages), and where auth is enforced (middleware matcher, layout guard, or both).
2. How the Supabase client is created on the browser side, and the env var names for the URL and anon key.
3. Where migrations live and how they are applied (Supabase CLI, dashboard, or other).
4. Whether Supabase Realtime is enabled on the project.
5. Which branch deploys to `caswj-portal-prod` production.

Stop and wait for Dillon.

## Phase B: database migration (written 2026-11-13, not applied)

Written as `supabase/migrations/20261113000001_fishbone_tool.sql`, tested in `tests/db/fishbone.test.mjs`. Changes from the original SQL, approved by Dillon 2026-11-13:

- Tables stay in `public` and carry the portal's history trigger (`<table>_audit`) and View as guard (`zz_view_as_guard`), which every public table must have. Signed-out edits are recorded in `audit_events` with no actor, with before and after, so a wiped board can be rebuilt.
- All privileges are revoked from anon and authenticated first (Supabase's defaults include truncate), then only the needed ones granted back.
- The "note on a bone of the same board" check covers updates as well as inserts.
- `create extension pgcrypto` dropped (`gen_random_uuid()` is built in); the helper function uses an empty search path.
- The `main` board and six bones are the one expected data insert in the dry run.

To lock the board after the meeting (read-only for everyone), Dillon or an admin runs in the Supabase SQL editor:
`update public.fishbone_boards set locked = true where slug = 'main';` (and `false` to reopen).

## Phase C: the page (on a branch, not main)

1. Add the route `/fishbone-tool` as a client page. Exclude only this path from the auth middleware/guard. Add `robots: noindex, nofollow` metadata so it does not show in search results.
2. Port `fishbone-reference.html`, keeping its look and behavior:
   - Join dialog with name and one-color-per-person picker (claims in `fishbone_color_claims`; taken colors greyed out).
   - Fishbone layout: navy tail, spine and head; angled bones with rotated uppercase labels; notes fanning along each bone; "+ Add a bone" placeholder; × to delete a bone with a confirmation dialog; rename in place on the rib.
   - Pan by dragging empty space, scroll or pinch to zoom, zoom toolbar with Fit.
   - Session title and date, goal/problem in the head, CASWJ Print footer with the motto.
   - Diagrams menu: save to `fishbone_saved`, find and open saved, clear the board (leaves it with no bones; since 0.22.2).
   - Export PNG and vector PDF (jsPDF from npm) with the masthead, participants list and motto.
3. Data: board row by slug `main`; subscribe to postgres changes on the five tables filtered by `board_id`. Presence (who is here, who is typing in which field) uses a Supabase Realtime channel with presence, not a table.
4. Identity: a random `client_id` in localStorage per browser, plus the typed name and color. No login, no email.
5. Use only the publishable key (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) in the browser, via a new `lib/supabase/browser.ts`. Never ship the secret key. Add `/fishbone-tool` to `PUBLIC_PATHS` in `lib/auth/session.ts` and put the page under `app/(public)/`.

Run it locally, then deploy a Vercel preview from the branch. Stop and send Dillon the preview link.

## Phase D: go live (each step confirmed by Dillon)

1. Apply the migration to dev (caswj-portal-dev) and test the preview against it; then apply to `caswj-portal-prod` (ref jhbctgaevtfgdlqogadr).
2. Test the preview against it in two browsers: join with two names, add notes, confirm both update live, confirm colors cannot be shared, export a PDF.
3. Merge to the production branch and confirm `https://portal.wjarts.org/fishbone-tool` loads without login, while other portal pages still require login.

## Acceptance checklist

- [ ] `/fishbone-tool` opens with no login; every other route still requires login.
- [ ] Two browsers see each other's notes and bone changes within a second or two.
- [ ] Two people cannot hold the same color.
- [ ] Anonymous requests cannot read or write any table other than `fishbone_*` (on production, the agenda builder's tables keep their existing public-key access, issue #25).
- [ ] Setting `locked = true` makes the board read-only for everyone.
- [ ] PDF export has selectable text, masthead, participants list and motto.
- [ ] Page is marked noindex.
