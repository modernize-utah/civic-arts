-- One-time, production only, right after the portal migrations (approved plan, Dillon 2026-11-10).
-- Migration 20261104000002 removes the public key's access to every table in the public section.
-- On production that would also cut off the agenda builder, which uses the public key. This puts back
-- exactly the access the remaining tool tables had before (checked 2026-11-10), and nothing more.
-- Known gap (GitHub issue): these tables have no real access rules until the agenda builder moves into
-- the portal (agenda changes: board president, secretary, treasurer, executive director; board view only).

grant all on
  public.agenda_items, public.agenda_sections, public.agendas,
  public.event_tasks, public.events, public.goals, public.performances, public.settings,
  public.template_items, public.template_sections, public.template_tasks, public.templates
to anon;
