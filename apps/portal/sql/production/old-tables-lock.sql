-- One-time, production only. Step 6, issue #43 (Dillon, 2026-11-16; criteria in
-- docs/tasks/task-step-6-old-tables-lock-criteria.md). The five old tools tables become read-only
-- for everyone using the public key, the same way agenda-tables-lock.sql locked the agenda tables.
--
-- Before (checked read-only on caswj-portal-prod, 2026-11-16):
--   events (2 rows), event_tasks (36), performances (2), settings (0), template_tasks (91).
--   Newest row: created 2026-03-31 (a task last completed 2026-04-01). Nothing written since 2026-11-15.
--   All five: owner postgres, row-level security on (not forced), one policy "Allow all"
--   (for all commands, to public, using true, with check true).
--   anon (signed out) and authenticated (signed in) hold every table privilege
--   (select, insert, update, delete, truncate, references, trigger, maintain; ACL arwdDxtm).
--   No grant to PUBLIC, no column-level grants. service_role and postgres also hold every privilege.
--   Triggers: zz_view_as_guard on all five, plus the built-in foreign key triggers. Not changed here.
--   The portal's own code does not read or write these tables (searched 2026-11-16).
--
-- After: anon and authenticated keep select (and maintain, as on the agenda tables; it cannot be
--   used through the public key). Insert, update, delete, truncate, references and trigger are
--   removed for both. With no write privilege, the "Allow all" policies cannot allow a write.
--
-- Not changed: rows, the "Allow all" policies, triggers, service_role and postgres, every other
--   table, and the dev database (these tables exist only on production).
--
-- Undo: sql/production/old-tables-lock-undo.sql.

begin;
revoke insert, update, delete, truncate, references, trigger on
  public.events, public.event_tasks, public.performances,
  public.settings, public.template_tasks
from anon, authenticated;
commit;
