-- Task 5b: positions and onboarding checklists (docs/task-5b-criteria.md).
-- Positions are the jobs people hold (Chair, Treasurer, ...). They are separate from portal access roles
-- and grant nothing, except that a current AO Chair or Vice Chair can see, read-only, the checklists of
-- people with an AO committee member, key volunteer, or volunteer group for that AO.
-- Only administrators change anything here. Each item records only that it is done and the date.

-- 1. Tables ------------------------------------------------------------------

create table public.positions (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(btrim(name)) > 0),
  -- Holding this position in an AO shows that AO's onboarding checklists (Chair and Vice Chair).
  sees_onboarding boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.person_positions (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people (id),
  organization_id uuid not null references public.organizations (id),
  position_id uuid not null references public.positions (id),
  starts_on date not null default app.today(),
  ends_on date,
  created_by uuid references public.people (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint person_positions_dates check (ends_on is null or ends_on >= starts_on)
);
create index person_positions_person_idx on public.person_positions (person_id);

create table public.onboarding_items (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(btrim(name)) > 0),
  -- Signed once per calendar year: at first onboarding, then January to February each year.
  every_year boolean not null default false,
  -- Checked by the portal itself, never by hand. Only 'portal_access' exists.
  automatic text check (automatic in ('portal_access')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not (every_year and automatic is not null))
);

create table public.onboarding_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(btrim(name)) > 0),
  -- People in this group for an AO are visible to that AO's Chair and Vice Chair.
  chair_visible boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.onboarding_group_items (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.onboarding_groups (id),
  item_id uuid not null references public.onboarding_items (id),
  position integer not null check (position > 0),
  unique (group_id, item_id)
);

-- A person's group, always for one organization ("AO committee member, WJS").
create table public.person_onboarding_groups (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people (id),
  group_id uuid not null references public.onboarding_groups (id),
  organization_id uuid not null references public.organizations (id),
  added_by uuid references public.people (id),
  added_at timestamptz not null default now(),
  unique (person_id, group_id, organization_id)
);
create index person_onboarding_groups_person_idx on public.person_onboarding_groups (person_id);

-- The items on a person's checklist. Copied from their groups when a group is given; later group
-- changes do not touch it. Administrators can add or take off items for one person.
create table public.person_onboarding_items (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people (id),
  item_id uuid not null references public.onboarding_items (id),
  added_by uuid references public.people (id),
  added_at timestamptz not null default now(),
  unique (person_id, item_id)
);

-- Every time an item is marked done. Never deleted: a mistake is undone, and both stay in the record.
create table public.onboarding_completions (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people (id),
  item_id uuid not null references public.onboarding_items (id),
  done_on date not null,
  recorded_by uuid references public.people (id),
  recorded_at timestamptz not null default now(),
  undone_at timestamptz,
  undone_by uuid references public.people (id),
  check ((undone_at is null) = (undone_by is null))
);
create index onboarding_completions_person_idx on public.onboarding_completions (person_id, item_id);

create trigger positions_touch before update on public.positions for each row execute function app.touch_updated_at();
create trigger person_positions_touch before update on public.person_positions for each row execute function app.touch_updated_at();
create trigger onboarding_items_touch before update on public.onboarding_items for each row execute function app.touch_updated_at();
create trigger onboarding_groups_touch before update on public.onboarding_groups for each row execute function app.touch_updated_at();

-- 2. Rules a completion must follow --------------------------------------------

create or replace function app.check_completion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    -- Only undoing is allowed after the fact.
    if new.person_id <> old.person_id or new.item_id <> old.item_id or new.done_on <> old.done_on
       or new.recorded_by is distinct from old.recorded_by or new.recorded_at <> old.recorded_at
       or old.undone_at is not null then
      raise exception 'completion_locked' using errcode = 'P0001';
    end if;
    return new;
  end if;

  if new.done_on > app.today() then
    raise exception 'future_date' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.onboarding_items i where i.id = new.item_id and i.automatic is not null) then
    raise exception 'automatic_item' using errcode = 'P0001';
  end if;
  if not exists (
    select 1 from public.person_onboarding_items pi where pi.person_id = new.person_id and pi.item_id = new.item_id
  ) then
    raise exception 'not_on_checklist' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger onboarding_completions_check before insert or update on public.onboarding_completions
  for each row execute function app.check_completion();

-- 3. Who can see a checklist -----------------------------------------------------

-- True when the signed-in person currently holds a Chair or Vice Chair position in that AO.
create or replace function app.sees_onboarding_in(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.person_positions pp
    join public.positions p on p.id = pp.position_id and p.active and p.sees_onboarding
    join public.organizations o on o.id = pp.organization_id and o.active and o.kind = 'ao'
    where pp.person_id = app.current_person_id()
      and pp.organization_id = org
      and pp.starts_on <= app.today()
      and (pp.ends_on is null or pp.ends_on >= app.today())
  )
$$;

create or replace function app.can_read_onboarding(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_system_admin() or exists (
    select 1
    from public.person_onboarding_groups g
    join public.onboarding_groups og on og.id = g.group_id and og.chair_visible
    where g.person_id = pid and app.sees_onboarding_in(g.organization_id)
  )
$$;

-- What an every-year or one-time item shows, given the last date it was done and today's date.
-- Every-year items count for the calendar year they were signed in. A new year makes them due
-- in January and February, and late from March 1. No reminder is sent.
create or replace function app.onboarding_state(every_year boolean, last_done date, today date)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when last_done is null then 'not_done'
    when not every_year then 'done'
    when extract(year from last_done) = extract(year from today) then 'done'
    when extract(month from today) <= 2 then 'due'
    else 'late'
  end
$$;

-- 4. Row-level security ------------------------------------------------------------

revoke all on public.positions, public.person_positions, public.onboarding_items, public.onboarding_groups,
  public.onboarding_group_items, public.person_onboarding_groups, public.person_onboarding_items,
  public.onboarding_completions from anon;
-- Completions are never deleted, not even by an administrator.
revoke delete, truncate on public.onboarding_completions from authenticated, service_role;

alter table public.positions enable row level security;
alter table public.person_positions enable row level security;
alter table public.onboarding_items enable row level security;
alter table public.onboarding_groups enable row level security;
alter table public.onboarding_group_items enable row level security;
alter table public.person_onboarding_groups enable row level security;
alter table public.person_onboarding_items enable row level security;
alter table public.onboarding_completions enable row level security;

-- The lists themselves: any active person reads; administrators change.
create policy positions_read on public.positions for select to authenticated using (app.is_active_person());
create policy positions_admin on public.positions for all to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());
create policy onboarding_items_read on public.onboarding_items for select to authenticated using (app.is_active_person());
create policy onboarding_items_admin on public.onboarding_items for all to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());
create policy onboarding_groups_read on public.onboarding_groups for select to authenticated using (app.is_active_person());
create policy onboarding_groups_admin on public.onboarding_groups for all to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());
create policy onboarding_group_items_read on public.onboarding_group_items for select to authenticated using (app.is_active_person());
create policy onboarding_group_items_admin on public.onboarding_group_items for all to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());

-- Positions people hold: like memberships. Your own, or people.read in that organization.
create policy person_positions_read on public.person_positions for select to authenticated
  using (person_id = app.current_person_id() or app.has_permission('people.read', organization_id));
create policy person_positions_admin on public.person_positions for all to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());

-- Checklists: administrators, and the Chair and Vice Chair of the person's AO (read-only).
create policy person_onboarding_groups_read on public.person_onboarding_groups for select to authenticated
  using (app.can_read_onboarding(person_id));
create policy person_onboarding_groups_admin on public.person_onboarding_groups for all to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());
create policy person_onboarding_items_read on public.person_onboarding_items for select to authenticated
  using (app.can_read_onboarding(person_id));
create policy person_onboarding_items_admin on public.person_onboarding_items for all to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());
create policy onboarding_completions_read on public.onboarding_completions for select to authenticated
  using (app.can_read_onboarding(person_id));
create policy onboarding_completions_insert on public.onboarding_completions for insert to authenticated
  with check (app.is_system_admin() and recorded_by = app.current_person_id());
create policy onboarding_completions_undo on public.onboarding_completions for update to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin() and undone_by = app.current_person_id());

-- 5. History ------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'positions', 'person_positions', 'onboarding_items', 'onboarding_groups', 'onboarding_group_items',
    'person_onboarding_groups', 'person_onboarding_items', 'onboarding_completions'
  ] loop
    execute format(
      'create trigger %I after insert or update or delete on public.%I for each row execute function app.audit_row()',
      t || '_audit', t);
  end loop;
end;
$$;

-- One person's history (from 20261104000006), now with positions and onboarding.
create or replace function public.person_history(pid uuid)
returns table (id bigint, occurred_at timestamptz, action text, table_name text, before jsonb, after jsonb, actor_name text)
language sql
stable
security invoker
set search_path = ''
as $$
  select e.id, e.occurred_at, e.action, e.table_name, e.before, e.after, actor.display_name
  from public.audit_events e
  left join public.people actor on actor.id = e.actor_person_id
  where (e.table_name = 'people' and e.record_id = pid::text)
     or (e.table_name in ('allowed_emails', 'memberships', 'person_positions', 'person_onboarding_groups',
                          'person_onboarding_items', 'onboarding_completions')
         and coalesce(e.after ->> 'person_id', e.before ->> 'person_id') = pid::text)
  order by e.id desc
  limit 200
$$;

-- 6. Reading checklists ----------------------------------------------------------------

-- Every checklist the signed-in person may see (or one person's, when p_person is given).
-- Runs as owner so a Chair can see names without wider access to people; the can_read_onboarding
-- check inside decides which rows come back.
create or replace function public.onboarding_overview(p_person uuid default null)
returns table (person_id uuid, display_name text, is_sample boolean, groups jsonb, items jsonb)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    p.display_name,
    p.is_sample,
    coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', g.id, 'group_id', og.id, 'group', og.name,
        'organization_id', o.id, 'organization', o.short_name
      ) order by og.name, o.short_name)
      from public.person_onboarding_groups g
      join public.onboarding_groups og on og.id = g.group_id
      join public.organizations o on o.id = g.organization_id
      where g.person_id = p.id
    ), '[]'::jsonb),
    coalesce((
      select jsonb_agg(row_to_json(x)::jsonb order by x.sort_position nulls last, x.name)
      from (
        select
          i.id as item_id,
          i.name,
          i.every_year,
          i.automatic,
          (select min(gi.position)
             from public.person_onboarding_groups g
             join public.onboarding_group_items gi on gi.group_id = g.group_id and gi.item_id = i.id
            where g.person_id = p.id) as sort_position,
          case
            when i.automatic = 'portal_access' then
              case when a.email is not null and a.revoked_at is null then 'done' else 'not_done' end
            else app.onboarding_state(i.every_year, last.done_on, app.today())
          end as status,
          case
            when i.automatic = 'portal_access' then
              case when a.email is not null and a.revoked_at is null then app.local_date(a.registered_at) end
            else last.done_on
          end as done_on,
          last.id as completion_id,
          recorder.display_name as recorded_by
        from public.person_onboarding_items pi
        join public.onboarding_items i on i.id = pi.item_id
        left join public.allowed_emails a on a.person_id = p.id
        left join lateral (
          select c.id, c.done_on, c.recorded_by
          from public.onboarding_completions c
          where c.person_id = p.id and c.item_id = i.id and c.undone_at is null
          order by c.done_on desc, c.recorded_at desc
          limit 1
        ) last on true
        left join public.people recorder on recorder.id = last.recorded_by
        where pi.person_id = p.id
      ) x
    ), '[]'::jsonb)
  from public.people p
  where app.can_read_onboarding(p.id)
    and (p_person is null or p.id = p_person)
    and (exists (select 1 from public.person_onboarding_groups g where g.person_id = p.id)
         or exists (select 1 from public.person_onboarding_items pi where pi.person_id = p.id))
  order by p.display_name
$$;

-- 7. Changing checklists (administrators only; the table rules above also refuse everyone else) --

-- Give a person a group for one organization and copy in that group's items.
create or replace function public.assign_onboarding_group(p_person uuid, p_group uuid, p_organization uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  gid uuid;
begin
  if not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  insert into public.person_onboarding_groups (person_id, group_id, organization_id, added_by)
  values (p_person, p_group, p_organization, me)
  returning person_onboarding_groups.id into gid;

  insert into public.person_onboarding_items (person_id, item_id, added_by)
  select p_person, gi.item_id, me
  from public.onboarding_group_items gi
  join public.onboarding_items i on i.id = gi.item_id and i.active
  where gi.group_id = p_group
  on conflict (person_id, item_id) do nothing;
  return gid;
end;
$$;

-- Take a group off a person. Items that came only from that group and were never done come off too;
-- anything done stays on the checklist and in the history.
create or replace function public.remove_onboarding_group(p_assignment uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  pid uuid;
  gid uuid;
begin
  if not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  delete from public.person_onboarding_groups g where g.id = p_assignment
  returning g.person_id, g.group_id into pid, gid;
  if pid is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  delete from public.person_onboarding_items pi
  where pi.person_id = pid
    and pi.item_id in (select gi.item_id from public.onboarding_group_items gi where gi.group_id = gid)
    and not exists (
      select 1 from public.person_onboarding_groups g
      join public.onboarding_group_items gi on gi.group_id = g.group_id
      where g.person_id = pid and gi.item_id = pi.item_id)
    and not exists (
      select 1 from public.onboarding_completions c
      where c.person_id = pid and c.item_id = pi.item_id and c.undone_at is null);
end;
$$;

-- Create or edit a group and its items in order. p_items is the full list in order; the first is 1.
-- p_expected is the version the editor started from; a different current version means someone else saved first.
create or replace function public.save_onboarding_group(
  p_group uuid,
  p_name text,
  p_chair_visible boolean,
  p_active boolean,
  p_items uuid[],
  p_expected timestamptz
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  gid uuid := p_group;
  n integer;
begin
  if not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if cardinality(coalesce(p_items, '{}')) <> (select count(distinct x) from unnest(coalesce(p_items, '{}')) x) then
    raise exception 'duplicate_item' using errcode = 'P0001';
  end if;

  if gid is null then
    insert into public.onboarding_groups (name, chair_visible, active)
    values (btrim(p_name), coalesce(p_chair_visible, false), coalesce(p_active, true))
    returning onboarding_groups.id into gid;
  else
    update public.onboarding_groups
    set name = btrim(p_name), chair_visible = coalesce(p_chair_visible, false), active = coalesce(p_active, true),
        updated_at = clock_timestamp()
    where onboarding_groups.id = gid and onboarding_groups.updated_at = p_expected;
    get diagnostics n = row_count;
    if n = 0 then
      raise exception 'conflict' using errcode = 'P0001';
    end if;
  end if;

  delete from public.onboarding_group_items gi
  where gi.group_id = gid and not (gi.item_id = any (coalesce(p_items, '{}')));

  insert into public.onboarding_group_items (group_id, item_id, position)
  select gid, x.item, x.ord::integer
  from unnest(coalesce(p_items, '{}')) with ordinality as x(item, ord)
  on conflict (group_id, item_id) do update set position = excluded.position
  where onboarding_group_items.position <> excluded.position;

  return gid;
end;
$$;

-- Mark an item done. A blank date means today in Utah.
create or replace function public.mark_onboarding_done(p_person uuid, p_item uuid, p_done_on date)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  cid uuid;
begin
  if not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  insert into public.onboarding_completions (person_id, item_id, done_on, recorded_by)
  values (p_person, p_item, coalesce(p_done_on, app.today()), app.current_person_id())
  returning onboarding_completions.id into cid;
  return cid;
end;
$$;

-- Undo a check made by mistake. The original stays in the record, marked undone.
create or replace function public.undo_onboarding(p_completion uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  n integer;
begin
  if not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  update public.onboarding_completions
  set undone_at = now(), undone_by = app.current_person_id()
  where id = p_completion and undone_at is null;
  get diagnostics n = row_count;
  if n = 0 then
    raise exception 'conflict' using errcode = 'P0001';
  end if;
end;
$$;

-- 8. my_access (from 20261104000007) also says whether to show the Onboarding page. --------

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
    'sees_onboarding', app.is_system_admin() or exists (
      select 1 from public.person_positions pp
      where pp.person_id = p.id and app.sees_onboarding_in(pp.organization_id)),
    'memberships', coalesce((
      select jsonb_agg(
        jsonb_build_object('organization', o.name, 'short_name', o.short_name, 'role', r.name)
        order by o.kind desc, o.name, r.name)
      from public.memberships m
      join public.organizations o on o.id = m.organization_id and o.active
      join public.roles r on r.id = m.role_id and r.active
      where m.person_id = p.id
        and m.starts_on <= app.today()
        and (m.ends_on is null or m.ends_on >= app.today())
        and m.suspended_at is null
    ), '[]'::jsonb)
  )
  from public.people p
  where p.id = app.current_person_id()
$$;

-- 9. Grants ---------------------------------------------------------------------------------

revoke all on function app.check_completion() from public, anon, authenticated;
revoke all on function app.sees_onboarding_in(uuid) from public, anon;
revoke all on function app.can_read_onboarding(uuid) from public, anon;
revoke all on function app.onboarding_state(boolean, date, date) from public, anon;
grant execute on function app.sees_onboarding_in(uuid) to authenticated;
grant execute on function app.can_read_onboarding(uuid) to authenticated;
grant execute on function app.onboarding_state(boolean, date, date) to authenticated;

revoke all on function public.onboarding_overview(uuid) from public, anon;
revoke all on function public.assign_onboarding_group(uuid, uuid, uuid) from public, anon;
revoke all on function public.remove_onboarding_group(uuid) from public, anon;
revoke all on function public.save_onboarding_group(uuid, text, boolean, boolean, uuid[], timestamptz) from public, anon;
revoke all on function public.mark_onboarding_done(uuid, uuid, date) from public, anon;
revoke all on function public.undo_onboarding(uuid) from public, anon;
grant execute on function public.onboarding_overview(uuid) to authenticated;
grant execute on function public.assign_onboarding_group(uuid, uuid, uuid) to authenticated;
grant execute on function public.remove_onboarding_group(uuid) to authenticated;
grant execute on function public.save_onboarding_group(uuid, text, boolean, boolean, uuid[], timestamptz) to authenticated;
grant execute on function public.mark_onboarding_done(uuid, uuid, date) to authenticated;
grant execute on function public.undo_onboarding(uuid) to authenticated;

-- 10. Starting lists from Dillon (2026-11-05). Not personal data. ----------------------------

insert into public.positions (id, name, sees_onboarding) values
  ('00000000-0000-4000-8500-000000000001', 'Chair', true),
  ('00000000-0000-4000-8500-000000000002', 'Vice Chair', true),
  ('00000000-0000-4000-8500-000000000003', 'Secretary', false),
  ('00000000-0000-4000-8500-000000000004', 'Treasurer', false),
  ('00000000-0000-4000-8500-000000000005', 'Marketing/Communications', false),
  ('00000000-0000-4000-8500-000000000006', 'Social Media', false),
  ('00000000-0000-4000-8500-000000000007', 'Fundraising Representative', false),
  ('00000000-0000-4000-8500-000000000008', 'Director', false),
  ('00000000-0000-4000-8500-000000000009', 'Producer', false),
  ('00000000-0000-4000-8500-000000000010', '24-hour contact', false);

insert into public.onboarding_items (id, name, every_year, automatic) values
  ('00000000-0000-4000-8600-000000000001', 'VolunTime access', false, null),
  ('00000000-0000-4000-8600-000000000002', 'wjarts.org email', false, null),
  ('00000000-0000-4000-8600-000000000003', 'Added to ops chat', false, null),
  ('00000000-0000-4000-8600-000000000004', 'Added to announcements chat', false, null),
  ('00000000-0000-4000-8600-000000000005', 'Added to internal newsletter', false, null),
  ('00000000-0000-4000-8600-000000000006', 'Background check consent', false, null),
  ('00000000-0000-4000-8600-000000000007', 'Code of conduct and ethics policy signed', true, null),
  ('00000000-0000-4000-8600-000000000008', 'Conflict of interest form signed', true, null),
  ('00000000-0000-4000-8600-000000000009', 'Attended CASWJ orientation', false, null),
  ('00000000-0000-4000-8600-000000000010', 'Participant enrollment form', false, null),
  ('00000000-0000-4000-8600-000000000011', 'Committee Member Enrollment & CASWJ Email Request form', false, null),
  ('00000000-0000-4000-8600-000000000012', 'Portal access granted', false, 'portal_access');

insert into public.onboarding_groups (id, name, chair_visible) values
  ('00000000-0000-4000-8700-000000000001', 'Admin', false),
  ('00000000-0000-4000-8700-000000000002', 'Staff', false),
  ('00000000-0000-4000-8700-000000000003', 'Board member', false),
  ('00000000-0000-4000-8700-000000000004', 'AO committee member', true),
  ('00000000-0000-4000-8700-000000000005', 'Key volunteer', true),
  ('00000000-0000-4000-8700-000000000006', 'Volunteer', true);

-- Which items each group starts with, in the order of Dillon's list (questionnaire, 2026-11-05).
insert into public.onboarding_group_items (group_id, item_id, position)
select ('00000000-0000-4000-8700-00000000000' || g)::uuid,
       ('00000000-0000-4000-8600-0000000000' || lpad(i::text, 2, '0'))::uuid,
       row_number() over (partition by g order by i)
from (values
  -- group, items
  (1, array[1,2,3,4,5,6,7,8,9,10,12]),
  (2, array[1,2,3,4,5,6,7,8,10,12]),
  (3, array[1,2,5,6,7,8,9,10,12]),
  (4, array[1,2,3,4,5,6,7,8,9,10,11,12]),
  (5, array[1,4,5,6,7,8,10,12]),
  (6, array[1,5,10])
) as m(g, items), unnest(m.items) as i;
