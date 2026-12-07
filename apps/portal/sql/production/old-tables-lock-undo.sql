-- Undo for old-tables-lock.sql: puts back the privileges exactly as they were
-- (checked 2026-11-16: every table privilege for anon and authenticated on the five tables;
-- select and maintain were never removed, so only the six removed privileges come back).
begin;
grant insert, update, delete, truncate, references, trigger on
  public.events, public.event_tasks, public.performances,
  public.settings, public.template_tasks
to anon, authenticated;
commit;
