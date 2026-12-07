-- Undo for agenda-tables-lock.sql: puts back the privileges exactly as they were
-- (checked 2026-11-15: all table privileges for anon and authenticated on the seven tables).
begin;
grant insert, update, delete, truncate, references, trigger on
  public.agendas, public.agenda_sections, public.agenda_items,
  public.templates, public.template_sections, public.template_items,
  public.goals
to anon, authenticated;
commit;
