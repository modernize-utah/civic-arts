-- Phase 1 security: permission helpers, row-level security, and audit history.
-- Cells marked Open in docs/permissions-matrix.md are administrator-only here until Dillon decides.
-- Note: Postgres refuses a blocked insert with an error. A blocked update or delete changes zero rows;
-- the server layer must treat zero affected rows as refused.

-- Helpers run as their owner so policies can check memberships without recursion.

-- The signed-in person, or null if they have no person record or their email is revoked.
create or replace function app.current_person_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.id
  from public.people p
  join public.allowed_emails a on a.person_id = p.id and a.revoked_at is null
  where p.auth_user_id = auth.uid()
$$;

-- True when the signed-in person holds an active membership whose role grants perm.
-- org null means "in any organization".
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
      and m.starts_on <= current_date
      and (m.ends_on is null or m.ends_on >= current_date)
      and m.suspended_at is null
  )
$$;

create or replace function app.is_system_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.holds('system.admin', null)
$$;

-- Administrators everywhere; everyone else only within an organization where their role grants perm.
create or replace function app.has_permission(perm text, org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_system_admin() or (org is not null and app.holds(perm, org))
$$;

create or replace function app.is_active_person()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.current_person_id() is not null
$$;

-- A person is visible to themself, to administrators, and to holders of people.read
-- in any organization where that person has a membership.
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
      where m.person_id = pid and app.holds('people.read', m.organization_id)
    )
$$;

create or replace function app.can_import_batch(bid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.import_batches b
    where b.id = bid and app.has_permission('contacts.import', b.organization_id)
  )
$$;

grant usage on schema app to authenticated;
revoke all on all functions in schema app from public, anon;
grant execute on all functions in schema app to authenticated;

-- Audit history -----------------------------------------------------------

create or replace function app.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  rec jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  org uuid;
begin
  if tg_table_name = 'organizations' then
    org := (rec ->> 'id')::uuid;
  elsif tg_table_name = 'import_rows' then
    select b.organization_id into org from public.import_batches b where b.id = (rec ->> 'batch_id')::uuid;
  else
    org := (rec ->> 'organization_id')::uuid;
  end if;

  insert into public.audit_events (actor_person_id, organization_id, action, table_name, record_id, before, after)
  values (
    app.current_person_id(),
    org,
    lower(tg_op),
    tg_table_name,
    coalesce(rec ->> 'id', rec ->> 'email', rec ->> 'version', rec ->> 'key',
             concat(rec ->> 'role_id', ':', rec ->> 'permission_key')),
    case when tg_op <> 'INSERT' then to_jsonb(old) end,
    case when tg_op <> 'DELETE' then to_jsonb(new) end
  );
  return null;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'organizations', 'people', 'allowed_emails', 'roles', 'permissions', 'role_permissions',
    'memberships', 'import_batches', 'import_rows', 'contacts', 'releases', 'feedback'
  ] loop
    execute format(
      'create trigger %I after insert or update or delete on public.%I for each row execute function app.audit_row()',
      t || '_audit', t);
  end loop;
end;
$$;

create or replace function app.block_audit_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'audit_events is append-only' using errcode = '42501';
end;
$$;

create trigger audit_events_no_update_delete before update or delete on public.audit_events
  for each row execute function app.block_audit_change();
create trigger audit_events_no_truncate before truncate on public.audit_events
  for each statement execute function app.block_audit_change();

-- Privileges ----------------------------------------------------------------

-- Signed-out visitors get nothing.
revoke all on all tables in schema public from anon;
-- History is written only by the trigger, never directly by any app key.
revoke insert, update, delete, truncate on public.audit_events from authenticated, service_role;
-- The permission list changes only by migration.
revoke insert, update, delete, truncate on public.permissions from authenticated;

-- Row-level security ----------------------------------------------------------

alter table public.organizations enable row level security;
alter table public.people enable row level security;
alter table public.allowed_emails enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.memberships enable row level security;
alter table public.import_batches enable row level security;
alter table public.import_rows enable row level security;
alter table public.contacts enable row level security;
alter table public.audit_events enable row level security;
alter table public.releases enable row level security;
alter table public.feedback enable row level security;

-- Organizations: any active person reads; administrators change.
create policy organizations_read on public.organizations for select to authenticated
  using (app.is_active_person());
create policy organizations_admin on public.organizations for all to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());

-- People
create policy people_read on public.people for select to authenticated
  using (app.can_read_person(id));
create policy people_admin on public.people for all to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());

-- Registered emails: your own, or administrators.
create policy allowed_emails_read on public.allowed_emails for select to authenticated
  using (person_id = app.current_person_id() or app.is_system_admin());
create policy allowed_emails_admin on public.allowed_emails for all to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());

-- Roles and their permissions: any active person reads; administrators change.
create policy roles_read on public.roles for select to authenticated
  using (app.is_active_person());
create policy roles_admin on public.roles for all to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());

create policy permissions_read on public.permissions for select to authenticated
  using (app.is_active_person());

create policy role_permissions_read on public.role_permissions for select to authenticated
  using (app.is_active_person());
create policy role_permissions_admin on public.role_permissions for all to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());

-- Memberships: your own, or people.read in that organization. Administrators change.
create policy memberships_read on public.memberships for select to authenticated
  using (person_id = app.current_person_id() or app.has_permission('people.read', organization_id));
create policy memberships_admin on public.memberships for all to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());

-- Contacts: read with contacts.read, add with contacts.import, change or remove as administrator.
create policy contacts_read on public.contacts for select to authenticated
  using (app.has_permission('contacts.read', organization_id));
create policy contacts_import on public.contacts for insert to authenticated
  with check (app.has_permission('contacts.import', organization_id) and created_by = app.current_person_id());
create policy contacts_admin_update on public.contacts for update to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());
create policy contacts_admin_delete on public.contacts for delete to authenticated
  using (app.is_system_admin());

-- Imports: contacts.import within the organization. No deletes, so the history of attempts stays.
create policy import_batches_read on public.import_batches for select to authenticated
  using (app.has_permission('contacts.import', organization_id));
create policy import_batches_insert on public.import_batches for insert to authenticated
  with check (app.has_permission('contacts.import', organization_id) and created_by = app.current_person_id());
create policy import_batches_update on public.import_batches for update to authenticated
  using (app.has_permission('contacts.import', organization_id))
  with check (app.has_permission('contacts.import', organization_id));

create policy import_rows_read on public.import_rows for select to authenticated
  using (app.can_import_batch(batch_id));
create policy import_rows_insert on public.import_rows for insert to authenticated
  with check (app.can_import_batch(batch_id));

-- Audit history: audit.read within the organization; rows with no organization are administrator-only.
create policy audit_events_read on public.audit_events for select to authenticated
  using (app.has_permission('audit.read', organization_id));

-- Releases: any active person reads; administrators change.
create policy releases_read on public.releases for select to authenticated
  using (app.is_active_person());
create policy releases_admin on public.releases for all to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());

-- Feedback: submit as yourself, read your own; administrators read all and update status.
create policy feedback_read on public.feedback for select to authenticated
  using (submitted_by = app.current_person_id() or app.is_system_admin());
create policy feedback_submit on public.feedback for insert to authenticated
  with check (app.is_active_person() and submitted_by = app.current_person_id() and status = 'new');
create policy feedback_admin_update on public.feedback for update to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());
