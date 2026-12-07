-- Step 14: the season calendar and the venue Google calendars (docs/tasks/task-14-calendar-criteria.md,
-- approved by Dillon at Checkpoint 1 on 2026-11-17, as written; build-time answers 2026-11-17: Sky Island Quartet
-- is a calendar partner, not an organization; Art in the Park is 5/22, Confirmed).
-- A season event is one dated entry (one day or a run of days) of an AO, CASWJ, or a calendar partner. It is
-- separate from Reporting page events (program_items), which exist for counts. Dates and logistics only: no field
-- holds a person's name, contact, or a youth's details. Events are cancelled, never deleted; administrators can
-- remove a wrong row with a reason. Writes go through the functions below; the tables only allow reading, apart
-- from the venue's Google calendar field, calendar partners, and the settings row, which administrators keep under
-- row-level security. Google sync records are written by the server, during an administrator's request, through
-- record_season_sync. No seed data; the settings row starts with Google sending Paused.

-- 1. Who -----------------------------------------------------------------------------------------------------

insert into public.permissions (key, description) values
  ('calendar.propose', 'See the season calendar and propose Tentative events for the organization');

-- AO leader (fixed ID from the dev seed; the same on production). Skipped where the role is not there.
insert into public.role_permissions (role_id, permission_key)
select r.id, 'calendar.propose' from public.roles r where r.id = '00000000-0000-4000-8100-000000000003'
on conflict do nothing;

-- Part A.1: administrators, CASWJ staff, and AO leaders (calendar.propose in any active organization).
-- Contributors and board reviewers: no (Claude's call, approved with the criteria).
create or replace function app.can_see_calendar()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person() and (app.is_system_admin() or app.reads_all_orgs() or app.holds('calendar.propose', null))
$$;

-- Part B.6: propose (add or change, as Tentative) for an active AO where the person holds calendar.propose.
create or replace function app.can_propose_event(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select org is not null and app.is_active_person() and app.holds('calendar.propose', org)
    and exists (select 1 from public.organizations o where o.id = org and o.active and o.kind = 'ao')
$$;

-- Part B.7: the portal's week number. Weeks run Sunday to Saturday; week 1 is the week containing January 1
-- of the date's own year (Dillon 2026-11-07).
create or replace function app.portal_week(d date)
returns smallint
language sql
immutable
set search_path = ''
as $$
  select (((d - (make_date(extract(year from d)::int, 1, 1)
                 - extract(dow from make_date(extract(year from d)::int, 1, 1))::int)) / 7) + 1)::smallint
$$;

-- 2. Calendar partners (build-time answer: Sky Island Quartet) -------------------------------------------------

create table public.calendar_partners (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0 and length(name) <= 120),
  short_name text not null check (length(btrim(short_name)) > 0 and length(short_name) <= 20),
  retired_at timestamptz,
  created_by uuid references public.people (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index calendar_partners_name_unique on public.calendar_partners (lower(btrim(name)));
create index calendar_partners_created_by_idx on public.calendar_partners (created_by);
create trigger calendar_partners_touch before update on public.calendar_partners
  for each row execute function app.touch_updated_at();

-- 3. Venues gain a Google calendar (Part B.3) ------------------------------------------------------------------

alter table public.venues
  add column google_calendar_id text
    check (google_calendar_id is null or (length(btrim(google_calendar_id)) > 0 and length(google_calendar_id) <= 255
           and google_calendar_id !~ '\s'));

-- 4. Season events (Part B.1, B.2, B.7) -------------------------------------------------------------------------

create table public.season_events (
  id uuid primary key default gen_random_uuid(),
  -- An AO or CASWJ, or a calendar partner: exactly one.
  organization_id uuid references public.organizations (id),
  partner_id uuid references public.calendar_partners (id),
  name text not null check (length(btrim(name)) > 0 and length(name) <= 120),
  venue_id uuid references public.venues (id),
  -- The space or a place not on the Venues list ("Full", "Lobby", "City Hall lawn").
  venue_note text check (venue_note is null or (length(btrim(venue_note)) > 0 and length(venue_note) <= 120)),
  start_date date not null,
  end_date date not null,
  -- All-day when blank.
  start_time time,
  end_time time,
  status text not null default 'tentative' check (status in ('tentative', 'confirmed', 'cancelled')),
  -- Part B.6: an AO leader changed a Confirmed event, which set it back to Tentative.
  changed_after_confirm boolean not null default false,
  notes text check (notes is null or length(notes) <= 1000),
  import_id uuid,
  removed_at timestamptz,
  removed_by uuid references public.people (id),
  removed_reason text check (removed_reason is null or length(removed_reason) <= 1000),
  row_version integer not null default 1,
  created_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  updated_by uuid not null references public.people (id),
  updated_at timestamptz not null default now(),
  start_week smallint generated always as (app.portal_week(start_date)) stored,
  constraint season_events_owner check ((organization_id is null) <> (partner_id is null)),
  constraint season_events_dates check (end_date >= start_date and end_date - start_date <= 366),
  constraint season_events_times check (
    (start_time is null and end_time is null)
    or (start_time is not null and (end_time is null or start_date < end_date or end_time > start_time))),
  constraint season_events_removed_reason check (removed_at is null or length(btrim(coalesce(removed_reason, ''))) > 0)
);
-- Part C.2: the same organization (or partner), event name, and start date is a duplicate, never added twice.
create unique index season_events_unique on public.season_events
  (coalesce(organization_id, partner_id), start_date, lower(regexp_replace(btrim(name), '\s+', ' ', 'g')))
  where removed_at is null;
create index season_events_start_idx on public.season_events (start_date) where removed_at is null;
create index season_events_org_idx on public.season_events (organization_id);
create index season_events_partner_idx on public.season_events (partner_id);
create index season_events_venue_idx on public.season_events (venue_id);
create index season_events_import_idx on public.season_events (import_id);
create index season_events_created_by_idx on public.season_events (created_by);
create index season_events_updated_by_idx on public.season_events (updated_by);
create index season_events_removed_by_idx on public.season_events (removed_by);

-- Every saved state, newest last (Part B.2).
create table public.season_event_history (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.season_events (id),
  row_version integer not null,
  action text not null check (action in ('added', 'imported', 'changed', 'confirmed', 'tentative', 'cancelled', 'removed')),
  details jsonb not null,
  reason text,
  changed_by uuid not null references public.people (id),
  changed_at timestamptz not null default now(),
  unique (event_id, row_version)
);
create index season_event_history_changed_by_idx on public.season_event_history (changed_by);

-- 5. Imports (Part C.5) -------------------------------------------------------------------------------------------

create table public.season_event_imports (
  id uuid primary key default gen_random_uuid(),
  file_name text not null check (length(btrim(file_name)) > 0 and length(file_name) <= 200),
  rows_added integer not null check (rows_added >= 0),
  rows_skipped integer not null check (rows_skipped >= 0),
  rows_failed integer not null check (rows_failed >= 0),
  -- Each failed or skipped row: its row number in the file and the reason (no other content).
  problems jsonb not null default '[]'::jsonb check (jsonb_typeof(problems) = 'array'),
  dismissed_at timestamptz,
  dismissed_by uuid references public.people (id),
  imported_by uuid not null references public.people (id),
  imported_at timestamptz not null default now()
);
create index season_event_imports_imported_by_idx on public.season_event_imports (imported_by);
create index season_event_imports_dismissed_by_idx on public.season_event_imports (dismissed_by);
alter table public.season_events
  add constraint season_events_import_fk foreign key (import_id) references public.season_event_imports (id);

-- 6. Google sync records (Part B.4) -------------------------------------------------------------------------------

create table public.season_event_sync (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.season_events (id),
  -- Which copy: the venue's Google calendar, or CASWJ Events.
  target text not null check (target in ('venue', 'caswj')),
  calendar_id text not null check (length(calendar_id) between 1 and 255),
  google_event_id text check (google_event_id is null or length(google_event_id) between 1 and 1024),
  -- The event's row version the copy shows; behind the event's row version means "waiting".
  sent_version integer,
  -- True once the copy was cancelled on Google (the event was cancelled or removed, or the venue changed).
  cancelled boolean not null default false,
  last_sent_at timestamptz,
  last_problem text check (last_problem is null or length(last_problem) <= 500),
  last_problem_at timestamptz,
  updated_by uuid references public.people (id),
  updated_at timestamptz not null default now(),
  unique (event_id, target)
);
create index season_event_sync_updated_by_idx on public.season_event_sync (updated_by);

-- 7. Settings (Part B.5; Part D.5: Google sending starts Paused) ------------------------------------------------

create table public.calendar_settings (
  id uuid primary key default gen_random_uuid(),
  singleton boolean not null default true unique check (singleton),
  google_sync_on boolean not null default false,
  caswj_events_calendar_id text check (caswj_events_calendar_id is null
    or (length(caswj_events_calendar_id) between 1 and 255 and caswj_events_calendar_id !~ '\s')),
  marketing_planner_url text check (marketing_planner_url is null
    or (marketing_planner_url ~ '^https://[^\s]+$' and length(marketing_planner_url) <= 500)),
  updated_by uuid references public.people (id),
  updated_at timestamptz not null default now()
);
create index calendar_settings_updated_by_idx on public.calendar_settings (updated_by);
insert into public.calendar_settings default values;
create trigger calendar_settings_touch before update on public.calendar_settings
  for each row execute function app.touch_updated_at();

-- History, View as, and no direct writes (partners and settings: administrators, under row-level security) ------

do $$
declare t text;
begin
  foreach t in array array['calendar_partners', 'season_events', 'season_event_history', 'season_event_imports',
                           'season_event_sync', 'calendar_settings'] loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function app.audit_row()', t || '_audit', t);
    execute format('create trigger zz_view_as_guard before insert or update or delete or truncate on public.%I '
                   'for each statement execute function app.view_as_guard()', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke insert, update, delete, truncate on public.%I from authenticated', t);
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

grant insert, update on public.calendar_partners to authenticated;
grant update on public.calendar_settings to authenticated;

create policy calendar_partners_read on public.calendar_partners for select to authenticated
  using ((select app.is_active_person()));
create policy calendar_partners_admin_insert on public.calendar_partners for insert to authenticated
  with check ((select app.is_system_admin()) and created_by = (select app.current_person_id()));
create policy calendar_partners_admin_update on public.calendar_partners for update to authenticated
  using ((select app.is_system_admin())) with check ((select app.is_system_admin()));

create policy season_events_read on public.season_events for select to authenticated
  using ((select app.can_see_calendar()));
create policy season_event_history_read on public.season_event_history for select to authenticated
  using ((select app.can_see_calendar()));
create policy season_event_imports_read on public.season_event_imports for select to authenticated
  using ((select app.is_system_admin()));
create policy season_event_sync_read on public.season_event_sync for select to authenticated
  using ((select app.is_system_admin()));
-- Everyone who sees the calendar reads the settings (the marketing link); administrators change them.
create policy calendar_settings_read on public.calendar_settings for select to authenticated
  using ((select app.can_see_calendar()));
create policy calendar_settings_admin_update on public.calendar_settings for update to authenticated
  using ((select app.is_system_admin())) with check ((select app.is_system_admin()) and updated_by = (select app.current_person_id()));

-- 8. Helpers ------------------------------------------------------------------------------------------------------

create or replace function app.season_event_details(e public.season_events)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'organization_id', e.organization_id, 'partner_id', e.partner_id, 'name', e.name,
    'venue_id', e.venue_id, 'venue_note', e.venue_note, 'start_date', e.start_date, 'end_date', e.end_date,
    'start_time', e.start_time, 'end_time', e.end_time, 'status', e.status, 'notes', e.notes,
    'removed', e.removed_at is not null)
$$;

create or replace function app.season_history(e public.season_events, p_action text, p_reason text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.season_event_history (event_id, row_version, action, details, reason, changed_by, changed_at)
  values (e.id, e.row_version, p_action, app.season_event_details(e), p_reason, app.current_person_id(), e.updated_at)
$$;

-- Shared checks on the fields of an added or changed event. Refusals (P0001): owner_required, partner_retired,
-- inactive_org, name_required, name_too_long, dates_required, end_before_start, times_invalid, venue_retired,
-- notes_too_long, venue_note_too_long.
create or replace function app.check_season_fields(
  p_org uuid, p_partner uuid, p_name text, p_venue uuid, p_venue_note text, p_start date, p_end date,
  p_start_time time, p_end_time time, p_notes text, p_old public.season_events
)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (p_org is null) = (p_partner is null) then raise exception 'owner_required' using errcode = 'P0001'; end if;
  if p_org is not null and p_org is distinct from p_old.organization_id then
    perform 1 from public.organizations o where o.id = p_org and o.active;
    if not found then raise exception 'inactive_org' using errcode = 'P0001'; end if;
  end if;
  if p_partner is not null and p_partner is distinct from p_old.partner_id then
    perform 1 from public.calendar_partners c where c.id = p_partner and c.retired_at is null;
    if not found then raise exception 'partner_retired' using errcode = 'P0001'; end if;
  end if;
  if p_name = '' then raise exception 'name_required' using errcode = 'P0001'; end if;
  if length(p_name) > 120 then raise exception 'name_too_long' using errcode = 'P0001'; end if;
  if p_start is null or p_end is null then raise exception 'dates_required' using errcode = 'P0001'; end if;
  if p_end < p_start or p_end - p_start > 366 then raise exception 'end_before_start' using errcode = 'P0001'; end if;
  if (p_start_time is null and p_end_time is not null)
     or (p_end_time is not null and p_start = p_end and p_end_time <= p_start_time) then
    raise exception 'times_invalid' using errcode = 'P0001';
  end if;
  if p_venue is not null and p_venue is distinct from p_old.venue_id then
    perform 1 from public.venues v where v.id = p_venue and v.retired_at is null;
    if not found then raise exception 'venue_retired' using errcode = 'P0001'; end if;
  end if;
  if length(p_venue_note) > 120 then raise exception 'venue_note_too_long' using errcode = 'P0001'; end if;
  if length(p_notes) > 1000 then raise exception 'notes_too_long' using errcode = 'P0001'; end if;
end;
$$;

-- 9. Functions people call -----------------------------------------------------------------------------------------

-- Adds one event. Administrators: any AO, CASWJ, or partner, Tentative or Confirmed. AO leaders: their own AO
-- only, always Tentative. Refusals as check_season_fields, plus event_duplicate and status_invalid;
-- 42501 not_allowed. Returns the new event's id.
create or replace function public.add_season_event(
  p_org uuid, p_partner uuid, p_name text, p_venue uuid, p_venue_note text, p_start date, p_end date,
  p_start_time time, p_end_time time, p_notes text, p_status text default 'tentative'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  admin boolean := app.is_system_admin();
  e public.season_events;
  nm text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
  vn text := nullif(btrim(coalesce(p_venue_note, '')), '');
  nt text := nullif(btrim(coalesce(p_notes, '')), '');
  st text := coalesce(p_status, 'tentative');
begin
  if me is null or not (admin or (p_partner is null and app.can_propose_event(p_org))) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if st not in ('tentative', 'confirmed') then raise exception 'status_invalid' using errcode = 'P0001'; end if;
  if not admin then st := 'tentative'; end if;
  perform app.check_season_fields(p_org, p_partner, nm, p_venue, vn, p_start, coalesce(p_end, p_start),
                                  p_start_time, p_end_time, nt, null::public.season_events);
  begin
    insert into public.season_events (organization_id, partner_id, name, venue_id, venue_note, start_date, end_date,
                                       start_time, end_time, status, notes, created_by, updated_by)
    values (p_org, p_partner, nm, p_venue, vn, p_start, coalesce(p_end, p_start), p_start_time, p_end_time, st, nt, me, me)
    returning * into e;
  exception when unique_violation then raise exception 'event_duplicate' using errcode = 'P0001';
  end;
  perform app.season_history(e, 'added', null);
  return e.id;
end;
$$;

-- Locks the event for a change and checks who, removed, and version.
create or replace function app.season_event_for_change(p_event uuid, p_expected integer, p_admin_only boolean)
returns public.season_events
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.season_events;
begin
  select * into e from public.season_events where id = p_event for update;
  if not found or app.current_person_id() is null
     or not (app.is_system_admin() or (not p_admin_only and app.can_propose_event(e.organization_id))) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if e.removed_at is not null then raise exception 'event_removed' using errcode = 'P0001'; end if;
  if p_expected is distinct from e.row_version then raise exception 'event_conflict' using errcode = 'P0001'; end if;
  return e;
end;
$$;

-- Changes an event's details, naming the version it changes. An AO leader's change keeps the event in their own AO
-- and sets a Confirmed event back to Tentative, flagged "Changed after confirming" (Part B.6). A Cancelled event is
-- changed only by administrators. Refusals as add_season_event, plus event_conflict, event_removed.
create or replace function public.update_season_event(
  p_event uuid, p_expected integer, p_org uuid, p_partner uuid, p_name text, p_venue uuid, p_venue_note text,
  p_start date, p_end date, p_start_time time, p_end_time time, p_notes text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  admin boolean := app.is_system_admin();
  e public.season_events := app.season_event_for_change(p_event, p_expected, false);
  nm text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
  vn text := nullif(btrim(coalesce(p_venue_note, '')), '');
  nt text := nullif(btrim(coalesce(p_notes, '')), '');
  back boolean;
begin
  if not admin and (p_partner is not null or not app.can_propose_event(p_org) or e.status = 'cancelled') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform app.check_season_fields(p_org, p_partner, nm, p_venue, vn, p_start, coalesce(p_end, p_start),
                                  p_start_time, p_end_time, nt, e);
  back := not admin and e.status = 'confirmed';
  begin
    update public.season_events
    set organization_id = p_org, partner_id = p_partner, name = nm, venue_id = p_venue, venue_note = vn,
        start_date = p_start, end_date = coalesce(p_end, p_start), start_time = p_start_time, end_time = p_end_time,
        notes = nt,
        status = case when back then 'tentative' else status end,
        changed_after_confirm = changed_after_confirm or back,
        row_version = row_version + 1, updated_by = me, updated_at = now()
    where id = e.id
    returning * into e;
  exception when unique_violation then raise exception 'event_duplicate' using errcode = 'P0001';
  end;
  perform app.season_history(e, 'changed', case when back then 'Changed after confirming' end);
  return jsonb_build_object('row_version', e.row_version, 'status', e.status);
end;
$$;

-- Confirm, cancel, or set back to Tentative: administrators only (Part B.6). Confirming clears "Changed after
-- confirming". Returns the new row version.
create or replace function public.set_season_event_status(p_event uuid, p_status text, p_expected integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  e public.season_events := app.season_event_for_change(p_event, p_expected, true);
begin
  if p_status not in ('tentative', 'confirmed', 'cancelled') then raise exception 'status_invalid' using errcode = 'P0001'; end if;
  if p_status = e.status and not (p_status = 'confirmed' and e.changed_after_confirm) then return e.row_version; end if;
  update public.season_events
  set status = p_status, changed_after_confirm = case when p_status = 'confirmed' then false else changed_after_confirm end,
      row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = e.id returning * into e;
  perform app.season_history(e, p_status, null);
  return e.row_version;
end;
$$;

-- A wrong row leaves the calendar but stays in history, with the reason (Part B.2). Administrators only.
create or replace function public.remove_season_event(p_event uuid, p_reason text, p_expected integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  e public.season_events := app.season_event_for_change(p_event, p_expected, true);
  r text := btrim(coalesce(p_reason, ''));
begin
  if r = '' then raise exception 'reason_required' using errcode = 'P0001'; end if;
  if length(r) > 1000 then raise exception 'reason_too_long' using errcode = 'P0001'; end if;
  update public.season_events
  set removed_at = now(), removed_by = me, removed_reason = r,
      row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = e.id returning * into e;
  perform app.season_history(e, 'removed', r);
end;
$$;

-- Part C: saves the rows an administrator chose to import, all or nothing. p_rows is an array of objects with
-- organization_id or partner_id, name, venue_id, venue_note, start_date, end_date, status, notes, row (the row
-- number in the file). Duplicates (Part C.2) are skipped, never added twice, whether already in the portal or twice
-- in the file. p_failed lists the rows the preview could not import ({row, reason}); they are recorded with the
-- import. Any other problem refuses the whole import with import_row_<n>_<refusal>. Returns the import record.
create or replace function public.import_season_events(p_file_name text, p_rows jsonb, p_failed jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  imp public.season_event_imports;
  r jsonb;
  e public.season_events;
  nm text; vn text; nt text; st text;
  added integer := 0;
  skipped integer := 0;
  probs jsonb := coalesce(p_failed, '[]'::jsonb);
  fn text := btrim(coalesce(p_file_name, ''));
begin
  if me is null or not app.is_system_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if fn = '' or length(fn) > 200 then raise exception 'file_name_invalid' using errcode = 'P0001'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_typeof(probs) <> 'array' then
    raise exception 'import_invalid' using errcode = 'P0001';
  end if;
  if jsonb_array_length(p_rows) > 500 then raise exception 'import_too_large' using errcode = 'P0001'; end if;

  insert into public.season_event_imports (file_name, rows_added, rows_skipped, rows_failed, problems, imported_by)
  values (fn, 0, 0, jsonb_array_length(probs), probs, me)
  returning * into imp;

  for r in select value from jsonb_array_elements(p_rows) loop
    nm := regexp_replace(btrim(coalesce(r->>'name', '')), '\s+', ' ', 'g');
    vn := nullif(btrim(coalesce(r->>'venue_note', '')), '');
    nt := nullif(btrim(coalesce(r->>'notes', '')), '');
    st := coalesce(r->>'status', 'tentative');
    begin
      if st not in ('tentative', 'confirmed') then raise exception 'status_invalid' using errcode = 'P0001'; end if;
      perform app.check_season_fields((r->>'organization_id')::uuid, (r->>'partner_id')::uuid, nm,
        (r->>'venue_id')::uuid, vn, (r->>'start_date')::date, (r->>'end_date')::date, null, null, nt,
        null::public.season_events);
      insert into public.season_events (organization_id, partner_id, name, venue_id, venue_note, start_date, end_date,
                                         status, notes, import_id, created_by, updated_by)
      values ((r->>'organization_id')::uuid, (r->>'partner_id')::uuid, nm, (r->>'venue_id')::uuid, vn,
              (r->>'start_date')::date, (r->>'end_date')::date, st, nt, imp.id, me, me)
      returning * into e;
      perform app.season_history(e, 'imported', null);
      added := added + 1;
    exception
      when unique_violation then
        skipped := skipped + 1;
        probs := probs || jsonb_build_array(jsonb_build_object('row', r->'row', 'reason', 'duplicate'));
      when sqlstate 'P0001' or invalid_text_representation or invalid_datetime_format or datetime_field_overflow then
        raise exception 'import_row_%_%', coalesce(r->>'row', '?'), sqlerrm using errcode = 'P0001';
    end;
  end loop;

  update public.season_event_imports
  set rows_added = added, rows_skipped = skipped, problems = probs
  where id = imp.id returning * into imp;
  return jsonb_build_object('id', imp.id, 'added', added, 'skipped', skipped, 'failed', imp.rows_failed);
end;
$$;

-- Part C.5: failures stay visible until an administrator dismisses them.
create or replace function public.dismiss_season_import(p_import uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
begin
  if me is null or not app.is_system_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  update public.season_event_imports set dismissed_at = now(), dismissed_by = me
  where id = p_import and dismissed_at is null;
end;
$$;

-- Part D: the server records each Google send during an administrator's request (confirm, change, cancel, Try again).
-- One row per event and target; a send that worked keeps the Google event ID so a retry updates, never duplicates
-- (Part D.3). p_problem set means the send failed: the ID and sent version stay as they were.
create or replace function public.record_season_sync(
  p_event uuid, p_target text, p_calendar_id text, p_google_event_id text, p_sent_version integer,
  p_cancelled boolean, p_problem text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  pr text := left(nullif(btrim(coalesce(p_problem, '')), ''), 500);
begin
  if me is null or not app.is_system_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  perform 1 from public.season_events where id = p_event;
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_target not in ('venue', 'caswj') then raise exception 'target_invalid' using errcode = 'P0001'; end if;
  if pr is null then
    insert into public.season_event_sync (event_id, target, calendar_id, google_event_id, sent_version, cancelled,
                                          last_sent_at, last_problem, last_problem_at, updated_by, updated_at)
    values (p_event, p_target, p_calendar_id, p_google_event_id, p_sent_version, coalesce(p_cancelled, false),
            now(), null, null, me, now())
    on conflict (event_id, target) do update
      set calendar_id = excluded.calendar_id, google_event_id = excluded.google_event_id,
          sent_version = excluded.sent_version, cancelled = excluded.cancelled, last_sent_at = now(),
          last_problem = null, last_problem_at = null, updated_by = me, updated_at = now();
  else
    insert into public.season_event_sync (event_id, target, calendar_id, last_problem, last_problem_at, updated_by, updated_at)
    values (p_event, p_target, p_calendar_id, pr, now(), me, now())
    on conflict (event_id, target) do update
      set last_problem = pr, last_problem_at = now(), updated_by = me, updated_at = now();
  end if;
end;
$$;

-- Names for "Changed by" in an event's history, for anyone who sees the calendar. Names only.
create or replace function public.season_event_people(p_event uuid)
returns table (id uuid, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name from public.people p
  where app.can_see_calendar()
    and exists (select 1 from public.season_event_history h where h.event_id = p_event and h.changed_by = p.id)
$$;

-- 10. Grants ---------------------------------------------------------------------------------------------------------

revoke all on function app.can_see_calendar(), app.can_propose_event(uuid) from public, anon;
grant execute on function app.can_see_calendar(), app.can_propose_event(uuid) to authenticated;
revoke all on function app.season_history(public.season_events, text, text),
  app.check_season_fields(uuid, uuid, text, uuid, text, date, date, time, time, text, public.season_events),
  app.season_event_for_change(uuid, integer, boolean) from public, anon, authenticated;
revoke all on function public.add_season_event(uuid, uuid, text, uuid, text, date, date, time, time, text, text),
  public.update_season_event(uuid, integer, uuid, uuid, text, uuid, text, date, date, time, time, text),
  public.set_season_event_status(uuid, text, integer), public.remove_season_event(uuid, text, integer),
  public.import_season_events(text, jsonb, jsonb), public.dismiss_season_import(uuid),
  public.record_season_sync(uuid, text, text, text, integer, boolean, text), public.season_event_people(uuid)
  from public, anon;
grant execute on function public.add_season_event(uuid, uuid, text, uuid, text, date, date, time, time, text, text),
  public.update_season_event(uuid, integer, uuid, uuid, text, uuid, text, date, date, time, time, text),
  public.set_season_event_status(uuid, text, integer), public.remove_season_event(uuid, text, integer),
  public.import_season_events(text, jsonb, jsonb), public.dismiss_season_import(uuid),
  public.record_season_sync(uuid, text, text, text, integer, boolean, text), public.season_event_people(uuid)
  to authenticated;
