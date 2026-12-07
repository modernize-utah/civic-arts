-- One-time, production only. Step 2 of 2 for issue #25 (step 1 was agenda-files-lock.sql).
-- Task 5.1, criterion 29 (Dillon, 2026-11-15): the old agenda builder's tables become read-only
-- for everyone using the public key when 5.1 ships. Old agendas stay readable.
--
-- Before (checked read-only on caswj-portal-prod, 2026-11-15):
--   agendas (11 rows), agenda_sections (129), agenda_items (452), templates (2),
--   template_sections (26), template_items (75), goals (0).
--   All seven: row-level security off, no policies, and every table privilege
--   (select, insert, update, delete, truncate, references, trigger) granted to anon (signed out)
--   and authenticated (signed in). So anyone with the public key could add, change, delete or empty them.
--   Triggers: zz_view_as_guard on all seven, agendas_updated_at on agendas. Not changed here.
--   The portal's own code does not read or write these tables (board meetings use board_* tables).
--
-- After: anon and authenticated keep select only. Insert, update, delete, truncate, references,
--   and trigger are removed for both. Rows are not touched. The old builder still shows old agendas
--   but cannot save changes.
--
-- Not changed: the five other old tables with an "Allow all" rule
--   (event_tasks, events, performances, settings, template_tasks).
--
-- Undo: sql/production/agenda-tables-lock-undo.sql.

begin;
revoke insert, update, delete, truncate, references, trigger on
  public.agendas, public.agenda_sections, public.agenda_items,
  public.templates, public.template_sections, public.template_items,
  public.goals
from anon, authenticated;
commit;
