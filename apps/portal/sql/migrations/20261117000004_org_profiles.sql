-- Step 13, Annual reports ready (issues #51, #55; docs/tasks/task-13-annual-reports-criteria.md, Part B,
-- approved by Dillon at Checkpoint 1 on 2026-11-17).
-- 1. An Organization profile per AO that carries over year to year: mission statement, communication channels
--    (a fixed CASWJ list), keeping communication private, AI use. Each field saves on its own with its own
--    version (no silent overwrite) and a history row.
-- 2. Organizational documents (PDF or DOCX, 10 MB) in a private bucket org-documents, with versions; removing
--    hides a document, nothing is deleted.
-- 3. Finance Google Form links kept by administrators (https://docs.google.com/forms/ only; no seed rows).
-- 4. The annual report gets a first section, organization, and keeps a frozen copy of the profile at submit.
-- Writes go through functions; View as stays read-only (zz_view_as_guard on every new table).

-- 1. The profile ----------------------------------------------------------------------------------------

-- The fixed channel lists (criteria A.4, A.6). Changing them is a code change, because they are CASWJ policy.
create or replace function app.org_channel_keys()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['band_app', 'google_chat', 'caswj_email', 'google_meet', 'mailchimp', 'facebook_messenger', 'personal_email']
$$;

create or replace function app.org_avoided_channels()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['facebook_messenger', 'personal_email']
$$;

create table public.org_profiles (
  organization_id uuid primary key references public.organizations (id),
  -- Each written answer: the plain copy (made by the save function) and its FLD-15 document.
  mission text check (mission is null or length(mission) <= 3000),
  mission_doc jsonb check (mission_doc is null or octet_length(mission_doc::text) <= 30000),
  privacy text check (privacy is null or length(privacy) <= 3000),
  privacy_doc jsonb check (privacy_doc is null or octet_length(privacy_doc::text) <= 30000),
  ai text check (ai is null or length(ai) <= 3000),
  ai_doc jsonb check (ai_doc is null or octet_length(ai_doc::text) <= 30000),
  channels text[] not null default '{}' check (channels <@ array['band_app', 'google_chat', 'caswj_email', 'google_meet',
    'mailchimp', 'facebook_messenger', 'personal_email']),
  other_channel text check (other_channel is null or (length(btrim(other_channel)) > 0 and length(other_channel) <= 100)),
  -- One version per field, so two fields saving at once never refuse each other.
  mission_version integer not null default 0,
  privacy_version integer not null default 0,
  ai_version integer not null default 0,
  channels_version integer not null default 0,
  row_version integer not null default 0,
  updated_by uuid references public.people (id),
  updated_at timestamptz not null default now()
);

create table public.org_profile_history (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  field text not null check (field in ('mission', 'privacy', 'ai', 'channels')),
  version integer not null,
  text_value text,
  text_doc jsonb,
  channels text[],
  other_channel text,
  changed_by uuid not null references public.people (id),
  changed_at timestamptz not null default now(),
  unique (organization_id, field, version)
);

-- 2. Documents ------------------------------------------------------------------------------------------

-- One row per version. document_key groups the versions of one document; the newest version not removed
-- is the one listed. File path <organization id>/<random>.<pdf|docx> in the private bucket org-documents.
create table public.org_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  document_key uuid not null,
  version integer not null check (version >= 1),
  name text not null check (length(btrim(name)) between 1 and 80),
  storage_path text not null unique check (length(storage_path) <= 300),
  content_type text not null check (content_type in ('application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document')),
  byte_size integer not null check (byte_size > 0 and byte_size <= 10485760),
  uploaded_by uuid not null references public.people (id),
  uploaded_at timestamptz not null default now(),
  removed_by uuid references public.people (id),
  removed_at timestamptz,
  unique (document_key, version),
  constraint org_documents_path check (storage_path like organization_id::text || '/%')
);
create index org_documents_org_idx on public.org_documents (organization_id, document_key, version desc);

-- 3. Finance form links (criteria B.7) --------------------------------------------------------------------

create table public.finance_form_links (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 80),
  url text not null check (url ~ '^https://docs\.google\.com/forms/[^[:space:]]+$' and length(url) <= 500),
  position integer not null default 0,
  active boolean not null default true,
  row_version integer not null default 1,
  created_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  updated_by uuid not null references public.people (id),
  updated_at timestamptz not null default now()
);

-- 4. The frozen copy on the report (criteria B.6) ------------------------------------------------------------

alter table public.annual_reports add column organization_snapshot jsonb;
comment on column public.annual_reports.organization_snapshot is
  'Step 13: the Organization profile as it was at submit (answers, channel ticks, documents with versions). Cleared on reopen.';

-- History, View as, and no direct writes ---------------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['org_profiles', 'org_profile_history', 'org_documents', 'finance_form_links'] loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function app.audit_row()', t || '_audit', t);
    execute format('create trigger zz_view_as_guard before insert or update or delete or truncate on public.%I '
                   'for each statement execute function app.view_as_guard()', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke insert, update, delete, truncate on public.%I from authenticated', t);
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- 5. Who ----------------------------------------------------------------------------------------------------

-- Reading a profile (criteria A.2, B.3): administrators, CASWJ staff and the AO's own members (all through
-- can_see_reports); board reviewers only while one of the AO's reports is ready for them in its review window.
create or replace function app.can_read_org_profile(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.can_see_reports(org) or (
    app.can_score() and exists (
      select 1 from public.annual_reports r
      where r.organization_id = org and r.locked and r.ready_for_board and app.board_window_open(r.year)))
$$;

-- Editing (criteria A.3): the AO's current Chair or Vice Chair, and administrators.
create or replace function app.can_edit_org_profile(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.can_approve_report(org) and exists (
    select 1 from public.organizations o where o.id = org and o.active and o.kind = 'ao')
$$;

-- Locked while an unsubmitted report has its Organization section approved (criteria B.5).
create or replace function app.org_profile_locked(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.annual_reports r
    join public.report_section_approvals s on s.report_id = r.id and s.section = 'organization' and s.approved
    where r.organization_id = org and not r.locked)
$$;

-- The profile as one object: the shape kept at submit and drawn by the report, the board screen and the PDF.
create or replace function app.org_profile_json(org uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'mission', jsonb_build_object('text', p.mission, 'doc', p.mission_doc),
    'privacy', jsonb_build_object('text', p.privacy, 'doc', p.privacy_doc),
    'ai', jsonb_build_object('text', p.ai, 'doc', p.ai_doc),
    'channels', to_jsonb(coalesce(p.channels, '{}'::text[])),
    'other_channel', p.other_channel,
    'updated_at', p.updated_at,
    'documents', coalesce((
      select jsonb_agg(jsonb_build_object('id', d.id, 'key', d.document_key, 'name', d.name, 'version', d.version,
               'path', d.storage_path, 'type', d.content_type, 'size', d.byte_size, 'uploaded_at', d.uploaded_at) order by d.name)
      from (select distinct on (x.document_key) x.* from public.org_documents x
            where x.organization_id = org order by x.document_key, x.version desc) d
      where d.removed_at is null), '[]'::jsonb))
  from (select 1) one
  left join public.org_profiles p on p.organization_id = org
$$;

-- 6. Reading ----------------------------------------------------------------------------------------------

create policy org_profiles_read on public.org_profiles for select to authenticated
  using (app.can_read_org_profile(organization_id));
create policy org_profile_history_read on public.org_profile_history for select to authenticated
  using (app.can_see_reports(organization_id));
create policy org_documents_read on public.org_documents for select to authenticated
  using (app.can_read_org_profile(organization_id));
-- The list itself: administrators. AO leaders get the active forms through report_finance_forms.
create policy finance_form_links_read on public.finance_form_links for select to authenticated
  using (app.is_active_person() and app.is_system_admin());

-- 7. Saving the profile (criteria A.5, B.4) -------------------------------------------------------------------

-- One field: mission, privacy or ai ({"doc": ...} or {"text": "..."}), or channels
-- ({"channels": ["band_app", ...], "other": "..."}). p_expected is that field's version the screen last saw.
-- Refusals: profile_conflict, profile_locked, bad_field, bad_choice, bad_format, answer_too_long,
-- other_too_long (P0001); not_allowed (42501, also for CASWJ itself or an inactive organization).
create or replace function public.save_org_profile(p_org uuid, p_field text, p_value jsonb, p_expected integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  cur public.org_profiles;
  t text;
  d jsonb;
  ch text[];
  oth text;
  v integer;
begin
  if me is null or not app.can_edit_org_profile(p_org) then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_field is null or p_field not in ('mission', 'privacy', 'ai', 'channels') then
    raise exception 'bad_field' using errcode = 'P0001';
  end if;
  if app.org_profile_locked(p_org) then raise exception 'profile_locked' using errcode = 'P0001'; end if;

  if p_field = 'channels' then
    if jsonb_typeof(p_value -> 'channels') is distinct from 'array'
       or exists (select 1 from jsonb_array_elements(p_value -> 'channels') e where jsonb_typeof(e) <> 'string') then
      raise exception 'bad_choice' using errcode = 'P0001';
    end if;
    select coalesce(array_agg(distinct x order by x), '{}') into ch from jsonb_array_elements_text(p_value -> 'channels') x;
    if not ch <@ app.org_channel_keys() then raise exception 'bad_choice' using errcode = 'P0001'; end if;
    oth := nullif(btrim(coalesce(p_value ->> 'other', '')), '');
    if length(oth) > 100 then raise exception 'other_too_long' using errcode = 'P0001'; end if;
  else
    -- With a document, the plain text comes from it, never from the browser (FLD-15).
    if p_value ? 'doc' and jsonb_typeof(p_value -> 'doc') <> 'null' then
      t := app.rich_text_plain(p_value -> 'doc');
      if t is not null then d := p_value -> 'doc'; end if;
    else
      t := nullif(btrim(coalesce(p_value ->> 'text', '')), '');
    end if;
    if length(t) > 3000 then raise exception 'answer_too_long' using errcode = 'P0001'; end if;
  end if;

  insert into public.org_profiles (organization_id, updated_by) values (p_org, me) on conflict (organization_id) do nothing;
  select * into cur from public.org_profiles x where x.organization_id = p_org for update;
  v := case p_field when 'mission' then cur.mission_version when 'privacy' then cur.privacy_version
                    when 'ai' then cur.ai_version else cur.channels_version end;
  if coalesce(p_expected, 0) <> v then raise exception 'profile_conflict' using errcode = 'P0001'; end if;
  v := v + 1;

  update public.org_profiles set
    mission = case when p_field = 'mission' then t else mission end,
    mission_doc = case when p_field = 'mission' then d else mission_doc end,
    mission_version = case when p_field = 'mission' then v else mission_version end,
    privacy = case when p_field = 'privacy' then t else privacy end,
    privacy_doc = case when p_field = 'privacy' then d else privacy_doc end,
    privacy_version = case when p_field = 'privacy' then v else privacy_version end,
    ai = case when p_field = 'ai' then t else ai end,
    ai_doc = case when p_field = 'ai' then d else ai_doc end,
    ai_version = case when p_field = 'ai' then v else ai_version end,
    channels = case when p_field = 'channels' then ch else channels end,
    other_channel = case when p_field = 'channels' then oth else other_channel end,
    channels_version = case when p_field = 'channels' then v else channels_version end,
    row_version = cur.row_version + 1, updated_by = me, updated_at = now()
  where organization_id = p_org returning * into cur;

  insert into public.org_profile_history (organization_id, field, version, text_value, text_doc, channels, other_channel, changed_by, changed_at)
  values (p_org, p_field, v, t, d, ch, oth, me, cur.updated_at);

  return jsonb_build_object('field', p_field, 'version', v, 'text', t, 'doc', d, 'channels', to_jsonb(ch),
                            'other', oth, 'updated_at', cur.updated_at);
end;
$$;

-- 8. Documents (criteria A.4, B.2) --------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('org-documents', 'org-documents', false, 10485760,
        array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do nothing;

-- Uploads only into the folder of an AO the person may edit, while the profile is not locked.
create or replace function app.can_upload_org_document(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  folder text := (string_to_array(p_name, '/'))[1];
begin
  if folder is null or folder !~ '^[0-9a-f-]{36}$' then return false; end if;
  return app.can_edit_org_profile(folder::uuid) and not app.org_profile_locked(folder::uuid);
end;
$$;

create policy org_documents_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'org-documents' and app.can_upload_org_document(name));
-- Reading goes through the document record's own rule (org_documents_read), checked by this subquery.
create policy org_documents_file_read on storage.objects for select to authenticated
  using (bucket_id = 'org-documents' and (
    -- objects.name, qualified: org_documents has a name column of its own.
    exists (select 1 from public.org_documents d where d.storage_path = objects.name)
    or (owner_id = auth.uid()::text and app.can_upload_org_document(name))
  ));

-- Records an uploaded file as a new document, or (p_replaces) as the next version of one.
-- Refusals: profile_locked, document_name, document_path, document_missing_file, document_type,
-- document_size, document_conflict (P0001); not_allowed (42501).
create or replace function public.add_org_document(p_org uuid, p_path text, p_name text, p_replaces uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  n text := btrim(coalesce(p_name, ''));
  obj record;
  ctype text;
  bytes integer;
  prev public.org_documents;
  k uuid;
  ver integer;
  did uuid;
begin
  if me is null or not app.can_edit_org_profile(p_org) then raise exception 'not_allowed' using errcode = '42501'; end if;
  if app.org_profile_locked(p_org) then raise exception 'profile_locked' using errcode = 'P0001'; end if;
  if n = '' or length(n) > 80 then raise exception 'document_name' using errcode = 'P0001'; end if;
  if p_path is null or p_path not like p_org::text || '/%' or p_path like '%..%' then
    raise exception 'document_path' using errcode = 'P0001';
  end if;
  select o.metadata, o.owner_id into obj from storage.objects o where o.bucket_id = 'org-documents' and o.name = p_path;
  if not found or obj.owner_id is distinct from auth.uid()::text then
    raise exception 'document_missing_file' using errcode = 'P0001';
  end if;
  ctype := lower(coalesce(obj.metadata ->> 'mimetype', ''));
  bytes := coalesce((obj.metadata ->> 'size')::integer, 0);
  if ctype not in ('application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') then
    raise exception 'document_type' using errcode = 'P0001';
  end if;
  if bytes <= 0 or bytes > 10485760 then raise exception 'document_size' using errcode = 'P0001'; end if;

  if p_replaces is null then
    k := gen_random_uuid();
    ver := 1;
  else
    select * into prev from public.org_documents x where x.id = p_replaces and x.organization_id = p_org for update;
    if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
    if prev.removed_at is not null
       or exists (select 1 from public.org_documents x where x.document_key = prev.document_key and x.version > prev.version) then
      raise exception 'document_conflict' using errcode = 'P0001';
    end if;
    k := prev.document_key;
    ver := prev.version + 1;
  end if;
  begin
    insert into public.org_documents (organization_id, document_key, version, name, storage_path, content_type, byte_size, uploaded_by)
    values (p_org, k, ver, n, p_path, ctype, bytes, me) returning id into did;
  exception when unique_violation then
    raise exception 'document_conflict' using errcode = 'P0001';
  end;
  update public.org_profiles set row_version = row_version + 1, updated_by = me, updated_at = now() where organization_id = p_org;
  return did;
end;
$$;

-- Hides the listed version of a document (kept in history). Refusals: profile_locked, document_conflict (P0001);
-- not_allowed (42501).
create or replace function public.remove_org_document(p_org uuid, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  d public.org_documents;
begin
  if me is null or not app.can_edit_org_profile(p_org) then raise exception 'not_allowed' using errcode = '42501'; end if;
  if app.org_profile_locked(p_org) then raise exception 'profile_locked' using errcode = 'P0001'; end if;
  select * into d from public.org_documents x where x.id = p_id and x.organization_id = p_org for update;
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
  if d.removed_at is not null
     or exists (select 1 from public.org_documents x where x.document_key = d.document_key and x.version > d.version) then
    raise exception 'document_conflict' using errcode = 'P0001';
  end if;
  update public.org_documents set removed_at = now(), removed_by = me where id = d.id;
end;
$$;

-- The Profile page: who may open it (not board reviewers; they see the profile only through the report), edit
-- it, and whether it is locked now (criteria A.2, A.3, B.5).
create or replace function public.org_profile_access(p_org uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'can_open', app.can_see_reports(p_org) and exists (select 1 from public.organizations o where o.id = p_org and o.kind = 'ao'),
    'can_edit', app.can_edit_org_profile(p_org),
    'locked', app.org_profile_locked(p_org))
$$;

-- Names for "Saved by" and "Uploaded by", for readers of the profile.
create or replace function public.org_profile_people(p_org uuid)
returns table (id uuid, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name from public.people p
  where app.can_read_org_profile(p_org)
    and (exists (select 1 from public.org_profile_history h where h.organization_id = p_org and h.changed_by = p.id)
      or exists (select 1 from public.org_documents d where d.organization_id = p_org and (d.uploaded_by = p.id or d.removed_by = p.id)))
$$;

-- 9. Finance forms (criteria B.7, C.2, C.4) ----------------------------------------------------------------

-- Administrators add or change a form link. p_id null adds one. Refusals: bad_form, form_conflict (P0001);
-- not_allowed (42501).
create or replace function public.save_finance_form(p_id uuid, p_name text, p_url text, p_position integer,
                                                    p_active boolean, p_expected integer)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  n text := btrim(coalesce(p_name, ''));
  u text := btrim(coalesce(p_url, ''));
  cur public.finance_form_links;
  fid uuid;
begin
  if me is null or not app.is_active_person() or not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if n = '' or length(n) > 80 or u !~ '^https://docs\.google\.com/forms/[^[:space:]]+$' or length(u) > 500 then
    raise exception 'bad_form' using errcode = 'P0001';
  end if;
  if p_id is null then
    insert into public.finance_form_links (name, url, position, active, created_by, updated_by)
    values (n, u, coalesce(p_position, 0), coalesce(p_active, true), me, me) returning id into fid;
    return fid;
  end if;
  select * into cur from public.finance_form_links x where x.id = p_id for update;
  if not found then raise exception 'bad_form' using errcode = 'P0001'; end if;
  if coalesce(p_expected, 0) <> cur.row_version then raise exception 'form_conflict' using errcode = 'P0001'; end if;
  update public.finance_form_links
  set name = n, url = u, position = coalesce(p_position, cur.position), active = coalesce(p_active, cur.active),
      row_version = cur.row_version + 1, updated_by = me, updated_at = now()
  where id = cur.id;
  return cur.id;
end;
$$;

-- The active forms shown in an AO's Financial compliance section: AO leaders of that AO and administrators
-- only; never board reviewers, contributors or CASWJ staff (criteria C.2).
create or replace function public.report_finance_forms(p_org uuid)
returns table (id uuid, name text, url text, form_position integer)
language sql
stable
security definer
set search_path = ''
as $$
  select f.id, f.name, f.url, f.position from public.finance_form_links f
  where f.active and app.can_submit_reports(p_org)
    and exists (select 1 from public.organizations o where o.id = p_org and o.active and o.kind = 'ao')
  order by f.position, f.name
$$;

-- 10. The report: an Organization section first (criteria B.5) -----------------------------------------------

create or replace function app.report_sections()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['organization', 'data_tracking', 'compliance', 'reflection', 'financial_compliance', 'financial_planning', 'photos']
$$;

-- Missing required answers per section. Organization: the mission, privacy and AI answers on the profile.
create or replace function app.report_missing(p_org uuid, p_year integer, p_section text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case when p_section = 'organization' then (
    select (case when p.mission is null then 1 else 0 end) + (case when p.privacy is null then 1 else 0 end)
           + (case when p.ai is null then 1 else 0 end)
    from (select 1) one left join public.org_profiles p on p.organization_id = p_org)
  else (
    select count(*)::integer
    from app.current_report_questions q
    left join public.annual_reports r on r.organization_id = p_org and r.year = p_year
    left join public.report_answers a on a.report_id = r.id and a.question_key = q.key
    where q.year = p_year and q.section = p_section and q.retired_at is null and q.required
      and not coalesce(app.answer_given(q, a, p_org), false))
  end
$$;

-- Each section's state. Organization: needs_attention when an avoided channel or Other is ticked (never
-- blocks approval) or a required answer is empty after something was entered.
create or replace function public.report_sections_status(p_org uuid, p_year integer)
returns table (section text, status text, missing integer, approved_by uuid, approved_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  prof public.org_profiles;
  prof_started boolean;
  prof_flag boolean;
begin
  if not app.can_read_annual(p_org, p_year) then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into prof from public.org_profiles x where x.organization_id = p_org;
  prof_started := (found and (prof.mission is not null or prof.privacy is not null or prof.ai is not null
                              or cardinality(prof.channels) > 0 or prof.other_channel is not null))
                  or exists (select 1 from public.org_documents d where d.organization_id = p_org);
  prof_flag := found and (prof.channels && app.org_avoided_channels() or prof.other_channel is not null);
  return query
  select s.section,
    case
      when ap.approved then 'approved'
      when s.section = 'organization' then
        case
          when prof_flag or (prof_started and app.report_missing(p_org, p_year, 'organization') > 0) then 'needs_attention'
          when prof_started then 'draft'
          else 'not_started'
        end
      when app.report_missing(p_org, p_year, s.section) > 0 and (
        exists (select 1 from public.report_answers a join app.current_report_questions q
                  on q.year = a.year and q.key = a.question_key and q.section = s.section
                where a.organization_id = p_org and a.year = p_year)) then 'needs_attention'
      when exists (select 1 from public.report_answers a join app.current_report_questions q
                     on q.year = a.year and q.key = a.question_key and q.section = s.section
                   where a.organization_id = p_org and a.year = p_year)
        or (s.section = 'photos' and exists (select 1 from public.report_photos p where p.organization_id = p_org
                                             and p.report_year = p_year and p.removed_at is null)) then 'draft'
      when app.report_missing(p_org, p_year, s.section) > 0 then 'not_started'
      else 'draft'
    end,
    app.report_missing(p_org, p_year, s.section),
    case when ap.approved then ap.approved_by end,
    case when ap.approved then ap.approved_at end
  from unnest(app.report_sections()) with ordinality as s(section, n)
  left join public.annual_reports r on r.organization_id = p_org and r.year = p_year
  left join public.report_section_approvals ap on ap.report_id = r.id and ap.section = s.section
  order by s.n;
end;
$$;

-- Submit (as in 20261111000002, plus the frozen profile copy, criteria B.6).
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
      ack_name = who, ack_role = role_name, ack_date = app.today(), updated_at = now(),
      organization_snapshot = app.org_profile_json(p_org)
  where id = r.id returning * into r;
  insert into public.annual_report_events (report_id, organization_id, action, actor_person_id)
  values (r.id, p_org, 'submitted', me);
  return jsonb_build_object('submitted_at', r.submitted_at, 'name', r.ack_name, 'role', r.ack_role, 'date', r.ack_date);
end;
$$;

-- Reopen (as in 20261110000002). A reopened report shows the live profile again (criteria B.6).
create or replace function public.reopen_annual_report(p_org uuid, p_year integer, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  r public.annual_reports;
  closed boolean;
begin
  if me is null or not app.is_active_person() or not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_reason, ''))) = 0 then raise exception 'reason_required' using errcode = 'P0001'; end if;
  r := app.annual_report_row(p_org, p_year);
  closed := exists (select 1 from public.report_years y where y.year = p_year and y.deadline_at <= now());
  if not r.locked and not (closed and not r.open_after_deadline) then
    raise exception 'nothing_to_reopen' using errcode = 'P0001';
  end if;
  update public.annual_reports set locked = false, open_after_deadline = closed, organization_snapshot = null, updated_at = now()
  where id = r.id;
  insert into public.annual_report_events (report_id, organization_id, action, reason, actor_person_id)
  values (r.id, p_org, 'reopened', btrim(p_reason), me);
end;
$$;

-- Finalized snapshots carry the profile: the copy frozen at submit, or (a report never submitted) the profile
-- as it is at finalizing. As in 20261116000007, plus 'profile'.
create or replace function app.build_snapshot(p_org uuid, p_year integer)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'organization', (select jsonb_build_object('id', o.id, 'name', o.name, 'short_name', o.short_name) from public.organizations o where o.id = p_org),
    'year', p_year,
    'dates', (select to_jsonb(ry) - 'updated_by' from public.report_years ry where ry.year = p_year),
    'report', (select jsonb_build_object('locked', r.locked, 'submitted_at', r.submitted_at, 'ack_name', r.ack_name,
                 'ack_role', r.ack_role, 'ack_date', r.ack_date, 'prior_report_url', r.prior_report_url)
               from public.annual_reports r where r.organization_id = p_org and r.year = p_year),
    'profile', coalesce((select r.organization_snapshot from public.annual_reports r where r.organization_id = p_org and r.year = p_year),
                        app.org_profile_json(p_org)),
    'questions', coalesce((select jsonb_agg(jsonb_build_object('key', q.key, 'version', q.version, 'section', q.section,
                   'position', q.position, 'label', q.label, 'title', q.title, 'prompt', q.prompt, 'factors', q.factors,
                   'answer_type', q.answer_type, 'max_entries', q.max_entries, 'required', q.required) order by q.section, q.position)
                 from app.current_report_questions q where q.year = p_year and q.retired_at is null), '[]'::jsonb),
    'answers', coalesce((select jsonb_object_agg(a.question_key, jsonb_build_object('text', a.text_value, 'doc', a.text_doc, 'number', a.number_value,
                 'list', a.list_value, 'question_id', a.question_id, 'updated_at', a.updated_at))
               from public.report_answers a where a.organization_id = p_org and a.year = p_year), '{}'::jsonb),
    'venues', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'name', v.name, 'capacity', v.capacity)) from app.report_venues(p_org, p_year) v), '[]'::jsonb),
    'sections', coalesce((select jsonb_object_agg(s.section, jsonb_build_object('approved', s.approved, 'approved_at', s.approved_at,
                   'approved_by', (select p.display_name from public.people p where p.id = s.approved_by)))
                 from public.report_section_approvals s join public.annual_reports r on r.id = s.report_id
                 where r.organization_id = p_org and r.year = p_year), '{}'::jsonb),
    'photos', coalesce((select jsonb_agg(jsonb_build_object('path', ph.storage_path, 'type', ph.content_type,
                 'photographer', ph.photographer, 'caption', ph.caption) order by ph.added_at)
               from public.report_photos ph where ph.organization_id = p_org and ph.report_year = p_year and ph.removed_at is null), '[]'::jsonb),
    'tracking', public.report_tracking(p_org, p_year),
    'numbers', public.report_numbers(p_org, p_year),
    'compliance', coalesce((select jsonb_agg(jsonb_build_object('name', c.display_name, 'item', c.item, 'state', c.state))
                  from public.report_compliance(p_org, p_year) c), '[]'::jsonb),
    'rubric', coalesce((select jsonb_agg(jsonb_build_object('key', k.key, 'score', k.score, 'title', k.title, 'prompt', k.prompt) order by k.score desc, k.position)
                from public.rubric_criteria k where k.year = p_year), '[]'::jsonb),
    'board', jsonb_build_object('results', public.board_results(p_org, p_year),
               'feedback', (select r.board_feedback from public.annual_reports r where r.organization_id = p_org and r.year = p_year),
               'funding_percent', (select r.funding_percent from public.annual_reports r where r.organization_id = p_org and r.year = p_year))
  )
$$;

-- 11. Grants -------------------------------------------------------------------------------------------------

revoke all on function app.org_channel_keys(), app.org_avoided_channels(), app.can_read_org_profile(uuid),
  app.can_edit_org_profile(uuid), app.org_profile_locked(uuid), app.can_upload_org_document(text) from public, anon;
grant execute on function app.org_channel_keys(), app.org_avoided_channels(), app.can_read_org_profile(uuid),
  app.can_edit_org_profile(uuid), app.org_profile_locked(uuid), app.can_upload_org_document(text) to authenticated;
revoke all on function app.org_profile_json(uuid) from public, anon, authenticated;

revoke all on function public.save_org_profile(uuid, text, jsonb, integer), public.add_org_document(uuid, text, text, uuid),
  public.remove_org_document(uuid, uuid), public.org_profile_people(uuid), public.org_profile_access(uuid),
  public.save_finance_form(uuid, text, text, integer, boolean, integer), public.report_finance_forms(uuid) from public, anon;
grant execute on function public.save_org_profile(uuid, text, jsonb, integer), public.add_org_document(uuid, text, text, uuid),
  public.remove_org_document(uuid, uuid), public.org_profile_people(uuid), public.org_profile_access(uuid),
  public.save_finance_form(uuid, text, text, integer, boolean, integer), public.report_finance_forms(uuid) to authenticated;
