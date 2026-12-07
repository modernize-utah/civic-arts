-- View as (approved 2026-11-10, docs/task-view-as-criteria.md, issue #22): an administrator sees the portal as a
-- role in an organization (through a hidden stand-in account) or as a real person. Every rule in the database
-- starts from app.current_person_id(), which now answers with the viewed identity while a view is active, so
-- the viewed identity gets exactly what a real sign-in would. The stand-in's role and position are "virtual"
-- (kept on the view session, never in memberships or person_positions), so it never shows in rosters, counts,
-- compliance, or reports. Every write is refused while a read-only view is active (production always; dev when
-- viewing as a real person). On dev, a role view may write, as the stand-in.

-- 1. Settings and stand-ins ------------------------------------------------------------------------------

-- Per-project settings. 'environment' = 'development' is set once on the dev project only; when it is
-- missing the database treats itself as production.
create table app.settings (
  key text primary key,
  value text not null
);
revoke all on app.settings from public, anon, authenticated;

create or replace function app.environment()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select s.value from app.settings s where s.key = 'environment'), 'production')
$$;

-- A stand-in account belongs to one administrator; it has no sign-in (no allowed email, no auth user).
alter table public.people add column stand_in_for uuid references public.people (id);
create unique index people_one_stand_in on public.people (stand_in_for) where stand_in_for is not null;

-- 2. Who is really signed in -------------------------------------------------------------------------------

-- The person behind the sign-in, ignoring any view (the original app.current_person_id()).
create or replace function app.real_person_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.id
  from public.people p
  join public.allowed_emails a on a.person_id = p.id and a.revoked_at is null
  where p.auth_user_id = auth.uid() and p.stand_in_for is null
$$;

-- An active administrator membership for a given person (the same test as app.holds('system.admin', null)).
create or replace function app.person_is_admin(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select pid is not null and exists (
    select 1
    from public.memberships m
    join public.roles r on r.id = m.role_id and r.active
    join public.organizations o on o.id = m.organization_id and o.active
    join public.role_permissions rp on rp.role_id = m.role_id
    where m.person_id = pid and rp.permission_key = 'system.admin'
      and m.starts_on <= app.today() and (m.ends_on is null or m.ends_on >= app.today()) and m.suspended_at is null
  )
$$;

-- A person with at least one current membership (what the portal requires to sign in at all).
create or replace function app.person_has_access(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    join public.roles r on r.id = m.role_id and r.active
    join public.organizations o on o.id = m.organization_id and o.active
    where m.person_id = pid
      and m.starts_on <= app.today() and (m.ends_on is null or m.ends_on >= app.today()) and m.suspended_at is null
  )
$$;

-- 3. View sessions ------------------------------------------------------------------------------------------

create table public.view_as_sessions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.people (id),
  mode text not null check (mode in ('role', 'person')),
  -- The identity the portal uses: the stand-in (role) or the viewed person (person).
  person_id uuid not null references public.people (id),
  role_id uuid references public.roles (id),
  organization_id uuid references public.organizations (id),
  position_id uuid references public.positions (id),
  label text not null,
  writable boolean not null,
  environment text not null,
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  ended_at timestamptz,
  end_reason text check (end_reason is null or end_reason in ('stopped', 'replaced', 'signed_out')),
  constraint view_as_role_fields check ((mode = 'role') = (role_id is not null and organization_id is not null))
);
create index view_as_sessions_admin_idx on public.view_as_sessions (admin_id, started_at desc);
create trigger view_as_sessions_audit after insert or update or delete on public.view_as_sessions
  for each row execute function app.audit_row();
alter table public.view_as_sessions enable row level security;
revoke all on public.view_as_sessions from anon;
revoke insert, update, delete, truncate on public.view_as_sessions from authenticated;
-- History: administrators (by their real identity).
create policy view_as_sessions_read on public.view_as_sessions for select to authenticated
  using (app.person_is_admin(app.real_person_id()));

-- The active view for the real signed-in person, if it is still valid: not ended or expired, the
-- administrator is still an administrator, and a viewed person still has access and is not an administrator.
create or replace function app.active_view()
returns public.view_as_sessions
language sql
stable
security definer
set search_path = ''
as $$
  select v.* from public.view_as_sessions v
  where v.admin_id = app.real_person_id()
    and v.ended_at is null and v.expires_at > now()
    and app.person_is_admin(v.admin_id)
    and (v.mode = 'role' or (
      exists (select 1 from public.allowed_emails a where a.person_id = v.person_id and a.revoked_at is null)
      and app.person_has_access(v.person_id) and not app.person_is_admin(v.person_id)))
  order by v.started_at desc
  limit 1
$$;

-- Every rule starts here: the viewed identity while a view is active, otherwise the real person.
create or replace function app.current_person_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select v.person_id from app.active_view() v where v.id is not null), app.real_person_id())
$$;

create or replace function app.viewing_read_only()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select not v.writable from app.active_view() v where v.id is not null), false)
$$;

-- 4. Memberships and positions of the current identity (real rows, or the stand-in's virtual ones) -----------

create or replace function app.my_memberships()
returns table (organization_id uuid, role_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select m.organization_id, m.role_id from public.memberships m
  where m.person_id = app.current_person_id()
    and m.starts_on <= app.today() and (m.ends_on is null or m.ends_on >= app.today()) and m.suspended_at is null
  union all
  select v.organization_id, v.role_id from app.active_view() v
  where v.mode = 'role' and v.person_id = app.current_person_id()
$$;

create or replace function app.my_positions()
returns table (organization_id uuid, position_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select pp.organization_id, pp.position_id from public.person_positions pp
  where pp.person_id = app.current_person_id()
    and pp.starts_on <= app.today() and (pp.ends_on is null or pp.ends_on >= app.today())
  union all
  select v.organization_id, v.position_id from app.active_view() v
  where v.mode = 'role' and v.position_id is not null and v.person_id = app.current_person_id()
$$;

-- The permission checks that read memberships or positions for the signed-in person now read these.
create or replace function app.holds(perm text, org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from app.my_memberships() m
    join public.roles r on r.id = m.role_id and r.active
    join public.organizations o on o.id = m.organization_id and o.active
    join public.role_permissions rp on rp.role_id = m.role_id
    where rp.permission_key = perm and (org is null or m.organization_id = org)
  )
$$;

create or replace function app.sees_onboarding_in(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from app.my_positions() pp
    join public.positions p on p.id = pp.position_id and p.active and p.sees_onboarding
    join public.organizations o on o.id = pp.organization_id and o.active and o.kind = 'ao'
    where pp.organization_id = org
  )
$$;

create or replace function app.can_see_finance(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person() and org is not null and (
    app.is_system_admin()
    or app.holds('finance.read', org)
    or exists (select 1 from public.organizations s where s.kind = 'society' and s.active and app.holds('finance.read', s.id))
    or exists (
      select 1 from app.my_positions() pp
      join app.finance_positions f on f.position_id = pp.position_id
      join public.organizations o on o.id = pp.organization_id and o.active
      where pp.organization_id = org
    )
  )
$$;

create or replace function app.is_ao_chair(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person() and app.can_see_reports(org) and exists (
    select 1 from app.my_positions() pp
    join public.organizations o on o.id = pp.organization_id and o.active and o.kind = 'ao'
    where pp.organization_id = org
      and pp.position_id in ('00000000-0000-4000-8500-000000000001', '00000000-0000-4000-8500-000000000002')
  )
$$;

create or replace function public.my_checkin_reminders()
returns table (organization_id uuid, short_name text, year integer, month integer, due_on date, status text)
language sql
stable
security definer
set search_path = ''
as $$
  with orgs as (
    select o.id, o.short_name from public.organizations o
    where o.active and o.kind = 'ao' and (
      app.is_system_admin()
      or exists (select 1 from app.my_memberships() m where m.organization_id = o.id))
      and app.can_see_reports(o.id)
  ),
  months as (
    select g.m::date as m from generate_series(app.checkin_first_month(),
      date_trunc('month', app.today())::date - interval '1 month', interval '1 month') as g(m)
  ),
  rows as (
    select o.id, o.short_name, extract(year from mo.m)::integer as y, extract(month from mo.m)::integer as mm,
           app.checkin_due_on(extract(year from mo.m)::integer, extract(month from mo.m)::integer) as due,
           app.checkin_status(c, extract(year from mo.m)::integer, extract(month from mo.m)::integer) as st
    from orgs o cross join months mo
    left join public.monthly_checkins c on c.organization_id = o.id
      and c.year = extract(year from mo.m) and c.month = extract(month from mo.m)
  )
  select id, short_name, y, mm, due, st from rows
  where st = 'overdue' or (st in ('not_started', 'draft') and due - app.today() between 0 and 7)
  order by due, short_name
$$;

create or replace function public.submit_annual_report(p_org uuid, p_year integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  r public.annual_reports;
  w text;
  who text;
  role_name text;
begin
  if me is null or not app.can_approve_report(p_org) then raise exception 'not_allowed' using errcode = '42501'; end if;
  r := app.annual_report_row(p_org, p_year);
  if r.locked then raise exception 'already_submitted' using errcode = 'P0001'; end if;
  w := app.report_window(p_org, p_year);
  if w <> 'open' then raise exception 'report_%', w using errcode = 'P0001'; end if;
  if exists (select 1 from unnest(app.report_sections()) s(section)
             where not exists (select 1 from public.report_section_approvals ap
                               where ap.report_id = r.id and ap.section = s.section and ap.approved)) then
    raise exception 'sections_not_approved' using errcode = 'P0001';
  end if;
  select p.display_name into who from public.people p where p.id = me;
  select pos.name into role_name
  from app.my_positions() pp join public.positions pos on pos.id = pp.position_id
  where pp.organization_id = p_org
    and pp.position_id in ('00000000-0000-4000-8500-000000000001', '00000000-0000-4000-8500-000000000002')
  order by pos.name limit 1;
  if role_name is null then role_name := 'CASWJ administrator'; end if;

  update public.annual_reports
  set locked = true, open_after_deadline = false, submitted_by = me, submitted_at = now(),
      ack_name = who, ack_role = role_name, ack_date = app.today(), updated_at = now()
  where id = r.id returning * into r;
  insert into public.annual_report_events (report_id, organization_id, action, actor_person_id)
  values (r.id, p_org, 'submitted', me);
  return jsonb_build_object('submitted_at', r.submitted_at, 'name', r.ack_name, 'role', r.ack_role, 'date', r.ack_date);
end;
$$;

-- 5. Read only: every write to every table is refused while a read-only view is active ---------------------

create or replace function app.view_as_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if app.viewing_read_only() then
    raise exception 'view_as_read_only' using errcode = '42501',
      hint = 'You are viewing the portal as someone else, read only.';
  end if;
  return null;
end;
$$;

-- On every table in public except the view sessions themselves and the audit log (written only by triggers on
-- the guarded tables). New tables need the same trigger; tests/db/view-as.test.mjs checks that they all have it.
do $$
declare t text;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind in ('r', 'p') and c.relname not in ('view_as_sessions', 'audit_events')
  loop
    execute format('create trigger zz_view_as_guard before insert or update or delete or truncate on public.%I '
                   'for each statement execute function app.view_as_guard()', t);
  end loop;
end $$;

-- File uploads (photos, final PDFs) are refused too.
create policy view_as_no_upload on storage.objects as restrictive for insert to authenticated
  with check (not app.viewing_read_only());

-- 6. Stand-ins stay hidden ---------------------------------------------------------------------------------

-- No one lists a stand-in as a person; it can read its own row while in use.
create policy people_no_stand_ins on public.people as restrictive for select to authenticated
  using (stand_in_for is null or id = app.current_person_id());

-- 7. Starting and stopping ---------------------------------------------------------------------------------

create or replace function app.end_view(reason text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.view_as_sessions set ended_at = now(), end_reason = reason
  where admin_id = app.real_person_id() and ended_at is null
$$;

-- View as a role in an organization, optionally with the Chair or Vice Chair position.
-- Refusals: not_allowed (42501); admin_role, bad_role, bad_org, bad_position (P0001).
create or replace function public.start_view_as_role(p_role uuid, p_org uuid, p_position uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.real_person_id();
  ro public.roles;
  o public.organizations;
  pos public.positions;
  me_name text;
  stand uuid;
  lbl text;
  env text := app.environment();
  v public.view_as_sessions;
begin
  if me is null or not app.person_is_admin(me) then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into ro from public.roles where id = p_role and active;
  if not found then raise exception 'bad_role' using errcode = 'P0001'; end if;
  if exists (select 1 from public.role_permissions rp where rp.role_id = ro.id and rp.permission_key = 'system.admin') then
    raise exception 'admin_role' using errcode = 'P0001';
  end if;
  select * into o from public.organizations where id = p_org and active;
  if not found or (ro.scope = 'society') <> (o.kind = 'society') then raise exception 'bad_org' using errcode = 'P0001'; end if;
  if p_position is not null then
    if o.kind <> 'ao' or p_position not in ('00000000-0000-4000-8500-000000000001', '00000000-0000-4000-8500-000000000002') then
      raise exception 'bad_position' using errcode = 'P0001';
    end if;
    select * into pos from public.positions where id = p_position;
  end if;
  perform app.end_view('replaced');
  select display_name into me_name from public.people where id = me;
  lbl := ro.name || coalesce(' (' || pos.name || ')', '') || ' in ' || o.short_name;
  select id into stand from public.people where stand_in_for = me;
  if stand is null then
    insert into public.people (display_name, email, is_sample, created_by, stand_in_for)
    values ('Preview: ' || lbl || ' (by ' || me_name || ')', 'stand-in-' || me || '@preview.invalid', true, me, me)
    returning id into stand;
  else
    update public.people set display_name = 'Preview: ' || lbl || ' (by ' || me_name || ')' where id = stand;
  end if;
  insert into public.view_as_sessions (admin_id, mode, person_id, role_id, organization_id, position_id, label, writable, environment, expires_at)
  values (me, 'role', stand, ro.id, o.id, p_position, lbl, env = 'development', env, now() + interval '60 minutes')
  returning * into v;
  return jsonb_build_object('label', v.label, 'writable', v.writable, 'expires_at', v.expires_at);
end;
$$;

-- View as a real person (always read only). Refusals: not_allowed (42501); bad_person, admin_person, self (P0001).
create or replace function public.start_view_as_person(p_person uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.real_person_id();
  p public.people;
  v public.view_as_sessions;
begin
  if me is null or not app.person_is_admin(me) then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_person = me then raise exception 'self' using errcode = 'P0001'; end if;
  select * into p from public.people where id = p_person and stand_in_for is null;
  if not found or not app.person_has_access(p.id)
     or not exists (select 1 from public.allowed_emails a where a.person_id = p.id and a.revoked_at is null) then
    raise exception 'bad_person' using errcode = 'P0001';
  end if;
  if app.person_is_admin(p.id) then raise exception 'admin_person' using errcode = 'P0001'; end if;
  perform app.end_view('replaced');
  insert into public.view_as_sessions (admin_id, mode, person_id, label, writable, environment, expires_at)
  values (me, 'person', p.id, p.display_name, false, app.environment(), now() + interval '60 minutes')
  returning * into v;
  return jsonb_build_object('label', v.label, 'writable', v.writable, 'expires_at', v.expires_at);
end;
$$;

-- Stop viewing (also called at sign-out with p_reason 'signed_out').
create or replace function public.stop_view_as(p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if app.real_person_id() is null then return; end if;
  perform app.end_view(case when p_reason = 'signed_out' then 'signed_out' else 'stopped' end);
end;
$$;

-- The banner: the active view, for the real signed-in person.
create or replace function public.my_view()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('mode', v.mode, 'label', v.label, 'writable', v.writable, 'environment', v.environment,
                            'started_at', v.started_at, 'expires_at', v.expires_at)
  from app.active_view() v where v.id is not null
$$;

-- 8. my_access: memberships of the current identity (the stand-in's virtual one included) ---------------------

create or replace function public.my_access()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'person_id', p.id,
    'display_name', p.display_name,
    'email', p.email,
    'is_admin', app.is_system_admin(),
    'reads_all_orgs', app.reads_all_orgs(),
    'sees_reports', exists (select 1 from public.organizations o where o.active and app.can_see_reports(o.id)),
    'sees_finance', exists (select 1 from public.organizations o where o.active and app.can_see_finance(o.id)),
    'sees_combined', app.can_see_combined(),
    'sees_checkins', app.is_board_reader() or exists (
      select 1 from public.organizations o where o.active and o.kind = 'ao' and app.can_see_reports(o.id)),
    'sees_annual', exists (
      select 1 from public.organizations o where o.active and o.kind = 'ao' and app.can_see_reports(o.id)),
    'sees_staff_review', app.is_staff_reviewer(),
    'sees_board', app.can_score(),
    'sees_onboarding', app.is_system_admin() or exists (
      select 1 from app.my_positions() pp where app.sees_onboarding_in(pp.organization_id)),
    'viewing', public.my_view(),
    'memberships', coalesce((
      select jsonb_agg(
        jsonb_build_object('organization', o.name, 'short_name', o.short_name, 'role', r.name)
        order by o.kind desc, o.name, r.name)
      from app.my_memberships() m
      join public.organizations o on o.id = m.organization_id and o.active
      join public.roles r on r.id = m.role_id and r.active
    ), '[]'::jsonb)
  )
  from public.people p
  where p.id = app.current_person_id()
$$;

-- 9. Grants -----------------------------------------------------------------------------------------------

revoke all on function app.environment(), app.real_person_id(), app.person_is_admin(uuid), app.person_has_access(uuid), app.active_view(),
  app.viewing_read_only(), app.my_memberships(), app.my_positions() from public, anon;
grant execute on function app.environment(), app.real_person_id(), app.person_is_admin(uuid), app.person_has_access(uuid), app.active_view(),
  app.viewing_read_only(), app.my_memberships(), app.my_positions() to authenticated;
revoke all on function app.end_view(text), app.view_as_guard() from public, anon, authenticated;
revoke all on function public.start_view_as_role(uuid, uuid, uuid), public.start_view_as_person(uuid),
  public.stop_view_as(text), public.my_view() from public, anon;
grant execute on function public.start_view_as_role(uuid, uuid, uuid), public.start_view_as_person(uuid),
  public.stop_view_as(text), public.my_view() to authenticated;
