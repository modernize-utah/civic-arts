# Personal Reminders (Email reminders Part 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let every signed-in person set their own email reminders about portal items they can see (criteria 26 to 45).

**Architecture:** One migration adds `personal_reminders` (owner-only), a `personal_on` switch, log type `personal`, and functions. Whether a person can see an item, and whether it is done, is decided by one function, `app.personal_item_state`, evaluated as the signed-in person. The daily run evaluates it for each reminder owner by setting the sign-in claim to that owner inside the security-definer run function and restoring it afterwards, so the existing access rules are reused, not copied or loosened. The app sends what the run hands it, notes included; notes are never stored in the log.

**Tech Stack:** Next.js 16 App Router (server actions), Supabase Postgres (plpgsql, RLS), PGlite database tests (`node --test tests/db`), nodemailer (Part 1 sender).

**Spec:** docs/tasks/task-email-reminders-criteria.md, Part 2 (criteria 26 to 45, decisions 17 to 21).

## Global Constraints

- Note at most 200 characters; hint text exactly "Do not put youth names in notes."
- At most 20 active (Active or Paused) reminders per person.
- "Once" reminder: sent up to 7 days after its date, then Missed.
- At most one personal email per person per item per Utah day (several reminders on one item: one email, all notes).
- Removed or finished reminders deleted 1 year after they end (retention entry).
- Dates are Utah calendar dates (`app.today()`); weeks Sunday to Saturday.
- Administrators never read `personal_reminders` or a note; View as cannot read or change them.
- Subject "Your reminder: [item] ([AO])"; footer "You set this reminder yourself in the CASWJ Portal. Change or remove it on My reminders: [link]."
- Dev test list rule (Part 1 criterion 17) applies unchanged.
- No new packages. Production stays Paused.

## Review Focus

- A reminder owner who is an administrator with an active View-as session at run time: evaluation follows the viewed identity, which can only see less, so the worst case is one day Paused. Test: run with an active view leaves no leak.
- The run fails halfway through impersonation: the claim must be restored even on error. Test: after a run, `auth.uid()` is back to null for the anon caller.
- A person with no sign-in account linked (`auth_user_id` null): treated as no access (Paused), never an error.
- The board action item has no AO: emails use "CASWJ" as the AO and `/meetings#my-actions` as the link.
- Changing a once reminder's date after it was sent: it becomes Active again for the new date (a change resets "sent"), still one email per day.

---

### Task 1: Migration 20261116000005_personal_reminders.sql and database tests

**Files:**
- Create: `supabase/migrations/20261116000005_personal_reminders.sql`
- Create: `tests/db/personal-reminders.test.mjs`

**Interfaces (produces):**
- Table `public.personal_reminders(id, person_id, kind text in ('checkin','annual','onboarding','action'), ref jsonb, item_key text, start_on date, frequency text in ('once','daily','weekly'), note text <= 200, status text in ('active','paused','sent','done','missed','removed'), last_sent_on date, created_at, updated_at, ended_at, row_version)`; RLS select only `person_id = app.real_person_id()` and no active view; no direct writes.
- `reminder_settings.personal_on boolean default true`; `save_reminder_settings` accepts `personal_on`; `app.reminder_type_on(s, 'personal')`.
- `reminder_log.reminder_type` and `step` accept `'personal'`; unique index one line per `(person_id, item_key, sent_on)` where `step = 'personal' and retry_of is null`.
- `app.personal_item_state(p_kind text, p_ref jsonb) returns table(state text /* open|done|hidden */, item_key text, organization_id uuid, details jsonb)` as the current identity.
- `public.my_reminder_items() returns table(kind, ref jsonb, item_key, title, ao, due_on date, path)`: open items for the signed-in person.
- `public.my_personal_reminders() returns table(id, kind, ref, item_key, title, ao, due_on, path, start_on, frequency, note, status /* live */, last_sent_on, row_version)`.
- `public.add_personal_reminder(p_kind text, p_ref jsonb, p_start date, p_frequency text, p_note text) returns uuid`; `public.change_personal_reminder(p_id uuid, p_expected int, p_start date, p_frequency text, p_note text)`; `public.remove_personal_reminder(p_id uuid, p_expected int)`. Errors: `not_allowed`, `not_visible`, `too_many`, `note_too_long`, `bad_value`, `conflict`, `not_found`.
- `public.reminder_run_claim(p_key)` also returns personal lines `{log_id, name, email, reminder_type:'personal', step:'personal', details, notes: text[]}`.
- `public.retry_reminder(p_id)` for a personal line returns `notes` read from the owner's current reminders on that item; refuses `reminder_gone` if none is Active.

- [ ] Write tests: owner-only read/write (another person, admin, View as, anon refused); hidden item refused; 21st refused; note 201 refused; once/daily/weekly on right Utah days incl. 2026-12 into 2027-01; two reminders same item → one line with both notes; missed run and 7-day once rule → Missed; lost access → paused, restored → active and sends; done item → done; personal_on off and Paused → skipped lines with reason, once not consumed; dev list; admin reading `reminder_log` sees no note column value; retry returns notes and is refused after removal; claim restores `auth.uid()`.
- [ ] Run `npm run test:db -- tests/db/personal-reminders.test.mjs`: fails (no migration).
- [ ] Write the migration (see Interfaces); keep Part 1 check-in and weekly behaviour; skipped lines for Paused/Off logged only on exact scheduled days.
- [ ] Run `npm run test:db`: all pass, including Part 1's email-reminders tests.
- [ ] Commit.

### Task 2: Email wording and sender

**Files:** Modify `lib/reminders/email.ts`; Test `tests/app/reminder-email.test.ts` (extend the existing reminder email test file).

- [ ] Tests: personal subject and footer exactly as Global Constraints; notes listed as "Your note: …"; link to item and to `/my-reminders`; no note when none.
- [ ] Add `personal` to `ReminderType`, `ReminderStep`, labels (`TYPE_LABELS.personal = "Personal reminder"`, `STEP_LABELS.personal = "Set by the person"`); `ReminderLine.notes?: string[]`.
- [ ] `npm run test:app` passes. Commit.

### Task 3: My reminders page, settings switch, log, retry, sidebar

**Files:** Create `app/(portal)/my-reminders/page.tsx`, `app/(portal)/my-reminders/actions.ts`; Modify `app/(portal)/reminders/settings/page.tsx`, `app/(portal)/reminders/actions.ts` (personal_on; retry passes notes), sidebar navigation component, `lib/admin/messages` (new codes).

- [ ] Page: list with status badges (Active, Paused, Sent, Done, Missed), add form (item picker grouped by kind, date min today, frequency, note maxLength 200 with the hint), change and remove (confirm) per row, 20-limit message, line that administrator reminders cannot be turned off, line when emails are paused or personal reminders are off. Follow docs/loading-feedback.md (SubmitButton, msg notices).
- [ ] `npm run typecheck` and `npm run build` pass. Commit.

### Task 4: Docs

- [ ] Data dictionary, permissions matrix, retention rules entry, decision log, criteria 27 wording (onboarding items visible on the Onboarding page), now.md, progress.md, session-handoff.md. Commit.
