-- Launch checklist (docs/tasks/task-launch-checklist-criteria.md, approved by Dillon 2026-11-12).
-- One new table for the steps ticked by hand, and three functions for system administrators:
-- tick a step, untick it with a reason, and read the facts the automatic steps are worked out from.
-- Nothing here sends email or imports anything (criterion 12). No other table changes shape (criterion 11);
-- ticking "Announcement sent" fills the existing invited_at on the sign-in list (criterion 9).

-- 1. Hand ticks ------------------------------------------------------------------------------------------

-- A tick is never deleted: unticking fills the untick columns, and ticking again adds a new row, so the
-- history of every step is kept (criterion 8).
create table public.launch_ticks (
  id uuid primary key default gen_random_uuid(),
  -- The hand steps, as listed in lib/launch.ts (criterion 13: adding a step is a reviewed change in both).
  step_key text not null check (step_key in (
    'checkin_checked', 'annual_checked', 'budgets_checked', 'volunteers_checked', 'help_checked',
    'privacy_terms_checked', 'phone_width_checked',
    'database_export_saved', 'guides_current',
    'welcome_email_approved', 'announcement_sent'
  )),
  ticked_by uuid not null references public.people (id),
  ticked_at timestamptz not null default now(),
  unticked_by uuid references public.people (id),
  unticked_at timestamptz,
  untick_reason text check (untick_reason is null or length(btrim(untick_reason)) between 1 and 500),
  constraint launch_ticks_untick_complete check (
    (unticked_at is null) = (unticked_by is null) and (unticked_at is null) = (untick_reason is null)
  )
);
-- A step is ticked at most once at a time.
create unique index launch_ticks_one_open on public.launch_ticks (step_key) where unticked_at is null;

create trigger launch_ticks_audit after insert or update or delete on public.launch_ticks
  for each row execute function app.audit_row();
-- Every public table carries the View-as guard (tests/db/view-as.test.mjs checks it).
create trigger zz_view_as_guard before insert or update or delete or truncate on public.launch_ticks
  for each statement execute function app.view_as_guard();

-- System administrators read; changes go only through the functions below (criterion 11).
revoke all on public.launch_ticks from anon;
revoke insert, update, delete, truncate on public.launch_ticks from authenticated;
alter table public.launch_ticks enable row level security;
create policy launch_ticks_admin_read on public.launch_ticks for select to authenticated using (app.is_system_admin());

-- 2. Tick and untick --------------------------------------------------------------------------------------

create or replace function public.tick_launch_step(p_key text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  new_id uuid;
begin
  if me is null or not app.is_system_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if exists (select 1 from public.launch_ticks t where t.step_key = p_key and t.unticked_at is null) then
    raise exception 'already_ticked' using errcode = 'P0001';
  end if;
  insert into public.launch_ticks (step_key, ticked_by) values (p_key, me) returning id into new_id;
  -- Criterion 9: the invited date goes on every sign-in list entry that exists now and has none yet.
  -- Revoked entries are left alone. Unticking later does not clear the dates (they record what happened).
  if p_key = 'announcement_sent' then
    update public.allowed_emails set invited_at = now() where invited_at is null and revoked_at is null;
  end if;
  return new_id;
end;
$$;

create or replace function public.untick_launch_step(p_key text, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  why text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if me is null or not app.is_system_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if why is null or length(why) > 500 then raise exception 'reason_required' using errcode = 'P0001'; end if;
  update public.launch_ticks set unticked_by = me, unticked_at = now(), untick_reason = why
  where step_key = p_key and unticked_at is null;
  if not found then raise exception 'not_ticked' using errcode = 'P0001'; end if;
end;
$$;

-- 3. Facts for the automatic steps (criteria 4 to 7) ------------------------------------------------------

-- Read-only counts from records the portal already keeps; no new tracking. lib/launch.ts turns them into steps.
create or replace function public.launch_facts()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  today date := app.today();
  cal public.reporting_periods;
  fy public.reporting_periods;
  ry public.report_years;
  result jsonb;
begin
  if app.current_person_id() is null or not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  select * into cal from public.reporting_periods p
  where p.kind = 'calendar_year' and p.archived_at is null and today between p.starts_on and p.ends_on limit 1;
  select * into fy from public.reporting_periods p
  where p.kind = 'fiscal_year' and p.archived_at is null and today between p.starts_on and p.ends_on limit 1;
  select * into ry from public.report_years y order by y.year desc limit 1;

  with current_members as (
    select m.organization_id, m.person_id from public.memberships m
    join public.people p on p.id = m.person_id and p.stand_in_for is null
    where m.starts_on <= today and (m.ends_on is null or m.ends_on >= today) and m.suspended_at is null
  ),
  active_emails as (
    select e.person_id, e.invited_at from public.allowed_emails e where e.revoked_at is null
  ),
  last_budget as (
    select distinct on (b.organization_id) b.organization_id, b.rows_problem, b.file_name
    from public.budget_imports b where b.period_id = fy.id
    order by b.organization_id, b.created_at desc
  ),
  last_volunteer as (
    select v.rows_problem, v.file_name from public.volunteer_imports v where v.period_id = cal.id
    order by v.created_at desc limit 1
  )
  select jsonb_build_object(
    'today', today,
    'organizations', jsonb_build_object(
      'society', (select count(*) from public.organizations o where o.active and o.kind = 'society'),
      'ao', (select count(*) from public.organizations o where o.active and o.kind = 'ao')),
    'roles', coalesce((select jsonb_agg(r.name order by r.name) from public.roles r where r.active), '[]'::jsonb),
    'calendar_year', case when cal.id is null then null else jsonb_build_object('id', cal.id, 'name', cal.name) end,
    'fiscal_year', case when fy.id is null then null else jsonb_build_object('id', fy.id, 'name', fy.name) end,
    'report_year', case when ry.year is null then null
      else jsonb_build_object('year', ry.year, 'opens_at', ry.opens_at, 'deadline_at', ry.deadline_at) end,
    'aos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', o.id, 'name', o.name,
        'members', (select count(distinct cm.person_id) from current_members cm where cm.organization_id = o.id),
        'budget', fy.id is not null and (
          exists (select 1 from public.budget_imports b where b.organization_id = o.id and b.period_id = fy.id)
          or exists (select 1 from public.budget_sheet_links l where l.organization_id = o.id and l.period_id = fy.id)),
        'budget_problem', (select case when lb.rows_problem > 0
            then jsonb_build_object('rows', lb.rows_problem, 'file', lb.file_name) end
          from last_budget lb where lb.organization_id = o.id),
        'volunteer_hours', cal.id is not null and exists (
          select 1 from public.volunteer_entries v where v.organization_id = o.id and v.period_id = cal.id),
        'enrollment', cal.id is not null and exists (
          select 1 from public.enrollment_counts c where c.organization_id = o.id and c.period_id = cal.id and c.value is not null)
      ) order by o.name)
      from public.organizations o where o.active and o.kind = 'ao'), '[]'::jsonb),
    'volunteer_import', (select jsonb_build_object('rows_problem', lv.rows_problem, 'file', lv.file_name) from last_volunteer lv),
    'venues', (select count(*) from public.venues v where v.retired_at is null),
    'onboarding_items', (select count(*) from public.onboarding_items i where i.active),
    'onboarding_groups', (select count(*) from public.onboarding_groups g where g.active),
    'viewed_roles', coalesce((
      select jsonb_agg(distinct r.name) from public.view_as_sessions s join public.roles r on r.id = s.role_id
      where s.mode = 'role'), '[]'::jsonb),
    'signin', jsonb_build_object(
      'emails', (select count(*) from active_emails),
      'invited', (select count(*) from active_emails e where e.invited_at is not null),
      'members_without_email', (select count(distinct cm.person_id) from current_members cm
        where not exists (select 1 from active_emails e where e.person_id = cm.person_id)),
      'emails_without_membership', (select count(*) from active_emails e
        where not exists (select 1 from current_members cm where cm.person_id = e.person_id)))
  ) into result;
  return result;
end;
$$;

revoke all on function public.tick_launch_step(text) from public, anon;
revoke all on function public.untick_launch_step(text, text) from public, anon;
revoke all on function public.launch_facts() from public, anon;
grant execute on function public.tick_launch_step(text) to authenticated;
grant execute on function public.untick_launch_step(text, text) to authenticated;
grant execute on function public.launch_facts() to authenticated;
