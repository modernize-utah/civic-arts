-- Dates follow Utah time (America/Denver), not the database clock (UTC).
-- Before this, "today" changed at 6 PM in Utah (5 PM in winter): a blank start date entered in the
-- evening saved as tomorrow, and an end date stopped access at 6 PM instead of at the end of that day.
-- Every rule that compared with current_date now uses app.today().

-- The calendar date in Utah at a given moment. Separate from today() so tests can check fixed times.
create or replace function app.local_date(ts timestamptz)
returns date
language sql
immutable
set search_path = ''
as $$
  select (ts at time zone 'America/Denver')::date
$$;

-- Today's date in Utah.
create or replace function app.today()
returns date
language sql
stable
set search_path = ''
as $$
  select app.local_date(now())
$$;

revoke all on function app.local_date(timestamptz) from public, anon;
revoke all on function app.today() from public, anon;
grant execute on function app.local_date(timestamptz) to authenticated;
grant execute on function app.today() to authenticated;

-- New memberships start today in Utah unless a date is given.
alter table public.memberships alter column starts_on set default app.today();

-- Permission check (from 20261104000002), now in Utah time.
create or replace function app.holds(perm text, org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    join public.roles r on r.id = m.role_id and r.active
    join public.organizations o on o.id = m.organization_id and o.active
    join public.role_permissions rp on rp.role_id = m.role_id
    where m.person_id = app.current_person_id()
      and rp.permission_key = perm
      and (org is null or m.organization_id = org)
      and m.starts_on <= app.today()
      and (m.ends_on is null or m.ends_on >= app.today())
      and m.suspended_at is null
  )
$$;

-- Last-administrator check (from 20261104000006), now in Utah time.
create or replace function app.any_lasting_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    join public.roles r on r.id = m.role_id and r.active
    join public.organizations o on o.id = m.organization_id and o.active
    join public.role_permissions rp on rp.role_id = m.role_id and rp.permission_key = 'system.admin'
    join public.allowed_emails a on a.person_id = m.person_id and a.revoked_at is null
    where m.starts_on <= app.today() and m.ends_on is null and m.suspended_at is null
  )
$$;

-- Signed-in person's access (from 20261104000006), now in Utah time.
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

-- People list (from 20261104000006), now in Utah time. Same columns in the same order.
create or replace view public.people_overview with (security_invoker = true) as
select
  p.id,
  p.display_name,
  p.email,
  p.city_of_residence,
  p.is_sample,
  p.updated_at,
  case
    when a.email is null then 'none'
    when a.revoked_at is not null then 'revoked'
    when p.auth_user_id is null then 'not_signed_in'
    else 'active'
  end as portal_access,
  coalesce((
    select jsonb_agg(jsonb_build_object(
      'membership_id', m.id,
      'organization_id', o.id,
      'organization', o.short_name,
      'role_id', r.id,
      'role', r.name,
      'starts_on', m.starts_on,
      'ends_on', m.ends_on,
      'suspended_at', m.suspended_at,
      'suspension_reason', m.suspension_reason,
      'updated_at', m.updated_at,
      'status', case
        when m.ends_on < app.today() then 'ended'
        when m.suspended_at is not null then 'suspended'
        when m.starts_on > app.today() then 'upcoming'
        else 'active'
      end
    ) order by (m.ends_on < app.today()), o.short_name, r.name)
    from public.memberships m
    join public.organizations o on o.id = m.organization_id
    join public.roles r on r.id = m.role_id
    where m.person_id = p.id
  ), '[]'::jsonb) as memberships
from public.people p
left join public.allowed_emails a on a.person_id = p.id;

-- Register (from 20261104000006): a blank start date means today in Utah.
create or replace function public.register_person(
  p_display_name text,
  p_email text,
  p_city text,
  p_can_sign_in boolean,
  p_organization uuid,
  p_role uuid,
  p_starts_on date,
  p_is_sample boolean
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  pid uuid;
begin
  insert into public.people (display_name, email, city_of_residence, is_sample, created_by)
  values (btrim(p_display_name), p_email, nullif(btrim(coalesce(p_city, '')), ''), coalesce(p_is_sample, true), me)
  returning people.id into pid;

  if p_can_sign_in then
    insert into public.allowed_emails (email, person_id, registered_by)
    values (lower(btrim(p_email)), pid, me);
  end if;

  insert into public.memberships (person_id, organization_id, role_id, starts_on, created_by)
  values (pid, p_organization, p_role, coalesce(p_starts_on, app.today()), me);

  return pid;
end;
$$;

-- Bulk assign (from 20261104000006): Utah time for "not ended" and for a blank start date.
create or replace function public.bulk_assign(p_people uuid[], p_organization uuid, p_role uuid, p_starts_on date)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  added uuid[] := '{}';
  skipped uuid[] := '{}';
  pid uuid;
begin
  if not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  foreach pid in array coalesce(p_people, '{}') loop
    if exists (
      select 1 from public.memberships m
      where m.person_id = pid and m.organization_id = p_organization and m.role_id = p_role
        and (m.ends_on is null or m.ends_on >= app.today())
    ) then
      skipped := skipped || pid;
    else
      insert into public.memberships (person_id, organization_id, role_id, starts_on, created_by)
      values (pid, p_organization, p_role, coalesce(p_starts_on, app.today()), me);
      added := added || pid;
    end if;
  end loop;
  return jsonb_build_object('added', to_jsonb(added), 'skipped', to_jsonb(skipped));
end;
$$;
