-- Task 6: sample contact import (docs/task-6-criteria.md, approved 2026-11-05).
-- Only system administrators import in Phase 1 (decision 5). Every row is checked in the database,
-- and commit saves all ready rows or none.

-- Decision 5: imports are administrator-only, so the contacts.import key grants nothing. It is removed
-- so the Roles screen cannot offer it. Bringing it back needs a later, approved migration.
delete from public.role_permissions where permission_key = 'contacts.import';
delete from public.permissions where key = 'contacts.import';

-- Attempts -----------------------------------------------------------------

alter table public.import_batches drop constraint import_batches_status_check;
alter table public.import_batches add constraint import_batches_status_check
  check (status in ('previewed', 'committed', 'failed', 'cancelled'));
alter table public.import_batches
  add column added_count integer check (added_count >= 0),
  add column skipped_count integer check (skipped_count >= 0),
  add column finished_at timestamptz,
  add column finished_by uuid references public.people (id);

-- A failed or cancelled attempt can be retried with the same file.
drop index public.import_batches_no_duplicate_file;
create unique index import_batches_no_duplicate_file
  on public.import_batches (organization_id, file_hash)
  where status in ('previewed', 'committed');

-- Rows: the mapped fields only (name, email, phone, city_of_residence, category), so commit saves
-- exactly what was previewed. ok = ready, error = has a problem, skipped = already a contact,
-- added = saved by commit.
alter table public.import_rows drop constraint import_rows_status_check;
alter table public.import_rows add constraint import_rows_status_check
  check (status in ('ok', 'error', 'skipped', 'added'));
alter table public.import_rows
  add column field text check (field in ('name', 'email', 'phone', 'city_of_residence', 'category')),
  add column data jsonb not null default '{}'::jsonb
    check (jsonb_typeof(data) = 'object'
      and data - array['name', 'email', 'phone', 'city_of_residence', 'category'] = '{}'::jsonb);

-- Repeat imports never duplicate a contact: one contact per email in an organization.
create unique index contacts_one_email_per_org on public.contacts (organization_id, email) where email is not null;

-- Permissions ---------------------------------------------------------------

drop policy contacts_import on public.contacts;
create policy contacts_import on public.contacts for insert to authenticated
  with check (app.is_system_admin() and created_by = app.current_person_id());

drop policy import_batches_read on public.import_batches;
drop policy import_batches_insert on public.import_batches;
drop policy import_batches_update on public.import_batches;
create policy import_batches_read on public.import_batches for select to authenticated
  using (app.is_system_admin());
create policy import_batches_insert on public.import_batches for insert to authenticated
  with check (app.is_system_admin() and created_by = app.current_person_id() and status = 'previewed');
create policy import_batches_update on public.import_batches for update to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());

drop policy import_rows_read on public.import_rows;
drop policy import_rows_insert on public.import_rows;
drop function app.can_import_batch(uuid);
create policy import_rows_read on public.import_rows for select to authenticated
  using (app.is_system_admin());
create policy import_rows_insert on public.import_rows for insert to authenticated
  with check (app.is_system_admin());
create policy import_rows_update on public.import_rows for update to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());

-- Functions -----------------------------------------------------------------

-- Trims a field; blank becomes null.
create or replace function app.clean(v text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(btrim(regexp_replace(coalesce(v, ''), '\s+', ' ', 'g')), '')
$$;

-- Step 3 (preview): records the attempt and checks every row. Saves no contacts.
-- p_rows: [{row_number, name, email, phone, city_of_residence, category}, ...] in file order;
-- row_number is the spreadsheet row (the heading row is row 1).
-- Returns {result: 'previewed' | 'reopened' | 'duplicate', batch_id, earlier_at, earlier_by}.
create or replace function public.preview_contact_import(
  p_org uuid, p_file_name text, p_file_hash text, p_rows jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  prior record;
  bid uuid;
  r jsonb;
  n integer := 0;
  rn integer;
  v_name text;
  v_email text;
  v_phone text;
  v_city text;
  v_cat text;
  first_row integer;
  seen jsonb := '{}'::jsonb;
  st text;
  fld text;
  msg text;
begin
  if not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not exists (select 1 from public.organizations o where o.id = p_org and o.active) then
    raise exception 'invalid_org' using errcode = '22023';
  end if;
  if jsonb_typeof(p_rows) is distinct from 'array' then
    raise exception 'invalid_rows' using errcode = '22023';
  end if;
  if jsonb_array_length(p_rows) = 0 then
    raise exception 'empty_file' using errcode = '22023';
  end if;
  if jsonb_array_length(p_rows) > 2000 then
    raise exception 'too_many_rows' using errcode = '22023';
  end if;

  -- Same file already committed, or its preview is still open.
  select b.id, b.status, b.created_at, p.display_name into prior
  from public.import_batches b
  left join public.people p on p.id = b.created_by
  where b.organization_id = p_org and b.file_hash = p_file_hash and b.status in ('previewed', 'committed')
  limit 1;
  if found then
    if prior.status = 'previewed' then
      return jsonb_build_object('result', 'reopened', 'batch_id', prior.id);
    end if;
    return jsonb_build_object('result', 'duplicate', 'batch_id', prior.id,
      'earlier_at', prior.created_at, 'earlier_by', prior.display_name);
  end if;

  insert into public.import_batches (organization_id, file_name, file_hash, row_count, status, created_by)
  values (p_org, left(btrim(p_file_name), 255), p_file_hash, jsonb_array_length(p_rows), 'previewed', me)
  returning id into bid;

  for r in select value from jsonb_array_elements(p_rows) loop
    n := n + 1;
    if jsonb_typeof(r) is distinct from 'object'
       or r - array['row_number', 'name', 'email', 'phone', 'city_of_residence', 'category'] <> '{}'::jsonb then
      raise exception 'invalid_rows' using errcode = '22023';
    end if;
    rn := coalesce((r ->> 'row_number')::integer, n + 1);
    v_name := app.clean(r ->> 'name');
    v_email := lower(app.clean(r ->> 'email'));
    v_phone := app.clean(r ->> 'phone');
    v_city := app.clean(r ->> 'city_of_residence');
    v_cat := app.clean(r ->> 'category');
    st := 'ok';
    fld := null;
    msg := null;

    if v_name is null then
      st := 'error'; fld := 'name'; msg := 'Name is missing.';
    elsif greatest(length(v_name), length(coalesce(v_email, '')), length(coalesce(v_phone, '')),
                   length(coalesce(v_city, '')), length(coalesce(v_cat, ''))) > 200 then
      st := 'error'; msg := 'A value is longer than 200 characters.';
      fld := case
        when length(v_name) > 200 then 'name'
        when length(coalesce(v_email, '')) > 200 then 'email'
        when length(coalesce(v_phone, '')) > 200 then 'phone'
        when length(coalesce(v_city, '')) > 200 then 'city_of_residence'
        else 'category' end;
    elsif v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
      st := 'error'; fld := 'email'; msg := 'Email does not look like an email address.';
    elsif v_email is not null and seen ? v_email then
      first_row := (seen ->> v_email)::integer;
      st := 'error'; fld := 'email'; msg := format('Email repeats row %s.', first_row);
    elsif v_email is not null and exists (
      select 1 from public.contacts c where c.organization_id = p_org and c.email = v_email) then
      st := 'skipped'; fld := 'email'; msg := 'Already a contact in this organization. Not changed.';
    end if;

    if v_email is not null and not seen ? v_email then
      seen := seen || jsonb_build_object(v_email, rn);
    end if;

    insert into public.import_rows (batch_id, row_number, status, field, message, data)
    values (bid, rn, st, fld, msg, jsonb_strip_nulls(jsonb_build_object(
      'name', v_name, 'email', v_email, 'phone', v_phone, 'city_of_residence', v_city, 'category', v_cat)));
  end loop;

  return jsonb_build_object('result', 'previewed', 'batch_id', bid);
end;
$$;

-- Step 4 (commit): saves every ready row, or none. A contact added since the preview is skipped,
-- not duplicated. If saving fails, nothing from the file is kept and the attempt shows as failed.
-- Returns {result: 'committed', added, skipped} or {result: 'failed', reason}.
create or replace function public.commit_contact_import(p_batch uuid)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  b record;
  added integer;
  skipped integer;
  reason text;
begin
  if not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select * into b from public.import_batches where id = p_batch for update;
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if b.status <> 'previewed' then
    raise exception 'not_previewed' using errcode = '22023';
  end if;

  begin
    update public.import_rows r
       set status = 'skipped', field = 'email',
           message = 'Already a contact in this organization (added after the preview). Not changed.'
     where r.batch_id = p_batch and r.status = 'ok' and r.data ? 'email'
       and exists (select 1 from public.contacts c
                   where c.organization_id = b.organization_id and c.email = r.data ->> 'email');

    insert into public.contacts (organization_id, name, email, phone, city_of_residence, category,
                                 source_import_id, is_sample, created_by)
    select b.organization_id, r.data ->> 'name', r.data ->> 'email', r.data ->> 'phone',
           r.data ->> 'city_of_residence', r.data ->> 'category', p_batch, true, me
      from public.import_rows r
     where r.batch_id = p_batch and r.status = 'ok'
     order by r.row_number;
    get diagnostics added = row_count;

    update public.import_rows set status = 'added' where batch_id = p_batch and status = 'ok';
    select count(*) into skipped from public.import_rows where batch_id = p_batch and status in ('skipped', 'error');

    update public.import_batches
       set status = 'committed', added_count = added, skipped_count = skipped,
           finished_at = now(), finished_by = me, error_summary = null
     where id = p_batch;
    return jsonb_build_object('result', 'committed', 'added', added, 'skipped', skipped);
  exception when others then
    -- Everything inside this block is undone; record the failure.
    get stacked diagnostics reason = message_text;
    update public.import_batches
       set status = 'failed', error_summary = left(reason, 500), finished_at = now(), finished_by = me
     where id = p_batch;
    return jsonb_build_object('result', 'failed', 'reason', reason);
  end;
end;
$$;

-- Cancel an unfinished preview so the same file can be tried again.
create or replace function public.cancel_contact_import(p_batch uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  update public.import_batches
     set status = 'cancelled', finished_at = now(), finished_by = app.current_person_id()
   where id = p_batch and status = 'previewed';
  if not found then
    raise exception 'not_previewed' using errcode = '22023';
  end if;
end;
$$;

-- Step 6 (contacts): the organization's contacts with their source. Runs as owner so readers without
-- access to import attempts (or to the importer's person record) still see where each contact came
-- from; the contacts.read check is the same as the contacts table's own rule.
create or replace function public.list_contacts(p_org uuid default null)
returns table (
  id uuid, organization_id uuid, organization text, name text, email text, phone text,
  city_of_residence text, category text, created_at timestamptz,
  source_file text, source_at timestamptz, added_by text
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.organization_id, o.short_name, c.name, c.email, c.phone, c.city_of_residence, c.category,
         c.created_at, b.file_name, b.finished_at, p.display_name
    from public.contacts c
    join public.organizations o on o.id = c.organization_id
    left join public.import_batches b on b.id = c.source_import_id
    left join public.people p on p.id = c.created_by
   where app.has_permission('contacts.read', c.organization_id)
     and (p_org is null or c.organization_id = p_org)
   order by c.name, c.id
$$;

revoke all on function app.clean(text) from public, anon;
grant execute on function app.clean(text) to authenticated;
revoke all on function public.preview_contact_import(uuid, text, text, jsonb) from public, anon;
revoke all on function public.commit_contact_import(uuid) from public, anon;
revoke all on function public.cancel_contact_import(uuid) from public, anon;
revoke all on function public.list_contacts(uuid) from public, anon;
grant execute on function public.preview_contact_import(uuid, text, text, jsonb) to authenticated;
grant execute on function public.commit_contact_import(uuid) to authenticated;
grant execute on function public.cancel_contact_import(uuid) to authenticated;
grant execute on function public.list_contacts(uuid) to authenticated;
