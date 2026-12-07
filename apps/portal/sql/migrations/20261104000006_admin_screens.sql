-- Task 5: admin screens for people, roles, and memberships.
-- Everything here runs as the signed-in person (security invoker) so the Task 3 rules still decide
-- what is allowed. Only the guard and lookup helpers run as owner.

-- 1. Conflict detection: a save names the version it started from and is refused if someone else saved first.
alter table public.people add column updated_at timestamptz not null default now();
alter table public.memberships add column updated_at timestamptz not null default now();
alter table public.roles add column updated_at timestamptz not null default now();

create or replace function app.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

create trigger people_touch before update on public.people for each row execute function app.touch_updated_at();
create trigger memberships_touch before update on public.memberships for each row execute function app.touch_updated_at();
create trigger roles_touch before update on public.roles for each row execute function app.touch_updated_at();

-- 2. Never leave the portal without an administrator.
--    At least one administrator must remain active with no end date, not suspended, and not revoked.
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
    where m.starts_on <= current_date and m.ends_on is null and m.suspended_at is null
  )
$$;

create or replace function app.is_admin_role(rid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.role_permissions where role_id = rid and permission_key = 'system.admin')
$$;

create or replace function app.guard_last_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  touched boolean;
begin
  if tg_table_name = 'memberships' then
    select exists (select 1 from old_rows o where app.is_admin_role(o.role_id)) into touched;
  elsif tg_table_name = 'allowed_emails' then
    select exists (
      select 1 from old_rows o join public.memberships m on m.person_id = o.person_id
      where app.is_admin_role(m.role_id)) into touched;
  elsif tg_table_name = 'roles' then
    select exists (select 1 from old_rows o where app.is_admin_role(o.id)) into touched;
  elsif tg_table_name = 'role_permissions' then
    select exists (select 1 from old_rows o where o.permission_key = 'system.admin') into touched;
  elsif tg_table_name = 'organizations' then
    select exists (
      select 1 from old_rows o join public.memberships m on m.organization_id = o.id
      where app.is_admin_role(m.role_id)) into touched;
  end if;

  if touched and not app.any_lasting_admin() then
    raise exception 'last_admin'
      using errcode = 'P0001',
            detail = 'At least one system administrator must stay active, with no end date, not suspended, and not revoked.';
  end if;
  return null;
end;
$$;

create trigger memberships_last_admin_upd after update on public.memberships
  referencing old table as old_rows for each statement execute function app.guard_last_admin();
create trigger memberships_last_admin_del after delete on public.memberships
  referencing old table as old_rows for each statement execute function app.guard_last_admin();
create trigger allowed_emails_last_admin_upd after update on public.allowed_emails
  referencing old table as old_rows for each statement execute function app.guard_last_admin();
create trigger allowed_emails_last_admin_del after delete on public.allowed_emails
  referencing old table as old_rows for each statement execute function app.guard_last_admin();
create trigger roles_last_admin_upd after update on public.roles
  referencing old table as old_rows for each statement execute function app.guard_last_admin();
create trigger role_permissions_last_admin_del after delete on public.role_permissions
  referencing old table as old_rows for each statement execute function app.guard_last_admin();
create trigger organizations_last_admin_upd after update on public.organizations
  referencing old table as old_rows for each statement execute function app.guard_last_admin();

-- 3. my_access now also says whether the person is an administrator, for showing admin controls.
--    (The database still enforces every action.)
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
        and m.starts_on <= current_date
        and (m.ends_on is null or m.ends_on >= current_date)
        and m.suspended_at is null
    ), '[]'::jsonb)
  )
  from public.people p
  where p.id = app.current_person_id()
$$;

-- 4. People list with portal access and membership status. Row-level security on the underlying
--    tables decides which rows and details each viewer sees.
create view public.people_overview with (security_invoker = true) as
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
        when m.ends_on < current_date then 'ended'
        when m.suspended_at is not null then 'suspended'
        when m.starts_on > current_date then 'upcoming'
        else 'active'
      end
    ) order by (m.ends_on < current_date), o.short_name, r.name)
    from public.memberships m
    join public.organizations o on o.id = m.organization_id
    join public.roles r on r.id = m.role_id
    where m.person_id = p.id
  ), '[]'::jsonb) as memberships
from public.people p
left join public.allowed_emails a on a.person_id = p.id;

revoke all on public.people_overview from anon;
grant select on public.people_overview to authenticated;

-- 5. One person's history, newest first, with the name of whoever made each change.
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
     or (e.table_name in ('allowed_emails', 'memberships')
         and coalesce(e.after ->> 'person_id', e.before ->> 'person_id') = pid::text)
  order by e.id desc
  limit 200
$$;

-- 6. Register a person, optionally give them portal access, and add their first membership: all or nothing.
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
  values (pid, p_organization, p_role, coalesce(p_starts_on, current_date), me);

  return pid;
end;
$$;

-- 7. Give several people one role in one organization: all or nothing. People who already hold that
--    role there (not ended) are skipped and listed.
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
        and (m.ends_on is null or m.ends_on >= current_date)
    ) then
      skipped := skipped || pid;
    else
      insert into public.memberships (person_id, organization_id, role_id, starts_on, created_by)
      values (pid, p_organization, p_role, coalesce(p_starts_on, current_date), me);
      added := added || pid;
    end if;
  end loop;
  return jsonb_build_object('added', to_jsonb(added), 'skipped', to_jsonb(skipped));
end;
$$;

-- 8. Create or edit a role and its permissions in one step. p_role null creates a new role.
--    p_expected is the version the editor started from; a different current version means someone else saved first.
create or replace function public.save_role(
  p_role uuid,
  p_name text,
  p_description text,
  p_scope text,
  p_active boolean,
  p_permissions text[],
  p_expected timestamptz
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  rid uuid := p_role;
  n integer;
begin
  if not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  if rid is null then
    insert into public.roles (name, description, scope, active)
    values (btrim(p_name), nullif(btrim(coalesce(p_description, '')), ''), p_scope, coalesce(p_active, true))
    returning roles.id into rid;
  else
    update public.roles
    set name = btrim(p_name),
        description = nullif(btrim(coalesce(p_description, '')), ''),
        scope = p_scope,
        active = coalesce(p_active, true)
    where roles.id = rid and roles.updated_at = p_expected;
    get diagnostics n = row_count;
    if n = 0 then
      raise exception 'conflict' using errcode = 'P0001';
    end if;
  end if;

  delete from public.role_permissions rp
  where rp.role_id = rid and not (rp.permission_key = any (coalesce(p_permissions, '{}')));

  insert into public.role_permissions (role_id, permission_key)
  select rid, k from unnest(coalesce(p_permissions, '{}')) as k
  on conflict do nothing;

  return rid;
end;
$$;

revoke all on function public.person_history(uuid) from public, anon;
revoke all on function public.register_person(text, text, text, boolean, uuid, uuid, date, boolean) from public, anon;
revoke all on function public.bulk_assign(uuid[], uuid, uuid, date) from public, anon;
revoke all on function public.save_role(uuid, text, text, text, boolean, text[], timestamptz) from public, anon;
grant execute on function public.person_history(uuid) to authenticated;
grant execute on function public.register_person(text, text, text, boolean, uuid, uuid, date, boolean) to authenticated;
grant execute on function public.bulk_assign(uuid[], uuid, uuid, date) to authenticated;
grant execute on function public.save_role(uuid, text, text, text, boolean, text[], timestamptz) to authenticated;

revoke all on function app.any_lasting_admin() from public, anon;
revoke all on function app.is_admin_role(uuid) from public, anon;
revoke all on function app.guard_last_admin() from public, anon, authenticated;
