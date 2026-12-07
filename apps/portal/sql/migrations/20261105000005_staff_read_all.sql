-- Task 9 (approved 2026-11-05): CASWJ staff read people, contacts, and change history in every
-- organization, read-only. Changes stay administrator-only; no write rule changes here.

-- 1. The permission. It counts only through a membership in the CASWJ (society) organization,
--    so giving it to an AO role opens nothing.
insert into public.permissions (key, description) values
  ('orgs.read_all', 'Read people, contacts, and history in every organization (CASWJ memberships only)');

-- 2. True when the signed-in person holds orgs.read_all through an active CASWJ membership.
create or replace function app.reads_all_orgs()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.organizations o
    where o.kind = 'society' and o.active and app.holds('orgs.read_all', o.id)
  )
$$;

-- 3. Read keys also count in every organization for orgs.read_all holders. Only the three read keys;
--    any other key (including future ones) still needs its own membership.
create or replace function app.has_permission(perm text, org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_system_admin()
    or (org is not null and (
      app.holds(perm, org)
      or (perm in ('people.read', 'contacts.read', 'audit.read') and app.reads_all_orgs())
    ))
$$;

-- 4. People: as before, plus orgs.read_all holders see anyone with a membership in any organization.
--    People with no membership at all stay administrator-only.
create or replace function app.can_read_person(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select pid = app.current_person_id()
    or app.is_system_admin()
    or exists (
      select 1 from public.memberships m
      where m.person_id = pid and app.has_permission('people.read', m.organization_id)
    )
$$;

-- 5. my_access also says whether the person reads every organization (page wording only).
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

revoke all on function app.reads_all_orgs() from public, anon;
grant execute on function app.reads_all_orgs() to authenticated;

-- 6. Give it to the CASWJ staff role (fixed ID from the dev seed). Skipped if the role is not there.
insert into public.role_permissions (role_id, permission_key)
select r.id, 'orgs.read_all' from public.roles r where r.id = '00000000-0000-4000-8100-000000000002'
on conflict do nothing;
