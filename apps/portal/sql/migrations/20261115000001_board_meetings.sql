-- Task 5.1: board meetings and agendas (docs/tasks/task-5-1-criteria.md, Checkpoint 1 approved by Dillon 2026-11-15).
-- Table names start with board_ on purpose: production already has the agenda builder's public tables
-- (agendas, agenda_items, agenda_sections, templates, goals, events, settings, ...; issue #25), and every
-- migration also runs there. This file does not touch those tables (they are locked by a production-only script at
-- Checkpoint 3, criterion 29).
-- Who manages and who reads comes from current CASWJ positions (criteria 22 to 24); no permission key is used.
-- Every change goes through the functions below (permission check, row version, history); tables are read only
-- for signed-in people, through row-level security.

-- 1. Positions: President, Vice President, Board Member, and the Board seat setting (criteria 1 and 2) -------

alter table public.positions add column board_seat boolean not null default false;
comment on column public.positions.board_seat is
  'Holding this position at CASWJ (the society) is a Board seat: it gives read access to Board meetings and a place on the minutes roll call. Set by migration, not on a screen (Task 5.1).';

-- Plain insert on purpose: if a position with one of these names already exists, the migration stops
-- (names are unique) instead of guessing which row is meant.
insert into public.positions (id, name, sees_onboarding, board_seat) values
  ('00000000-0000-4000-8500-000000000011', 'President', false, true),
  ('00000000-0000-4000-8500-000000000012', 'Vice President', false, true),
  ('00000000-0000-4000-8500-000000000013', 'Board Member', false, true);

-- Secretary and Treasurer (seeded in 20261105000001 with these ids).
update public.positions set board_seat = true, updated_at = now()
where id in ('00000000-0000-4000-8500-000000000003', '00000000-0000-4000-8500-000000000004');

-- 2. Who manages, approves, and reads (criteria 22 to 24) ---------------------------------------------------

-- President, Vice President, Secretary, Treasurer: the officers who manage meetings (decision 2).
create or replace function app.meeting_officer_positions()
returns uuid[]
language sql
immutable
set search_path = ''
as $$
  select array['00000000-0000-4000-8500-000000000011', '00000000-0000-4000-8500-000000000012',
               '00000000-0000-4000-8500-000000000003', '00000000-0000-4000-8500-000000000004']::uuid[]
$$;

-- Positions the signed-in identity holds today at CASWJ (View as aware, through app.my_positions()). Only while
-- the person also has portal access today (an active membership), so suspended or ended access counts for
-- nothing even if the position row is still current (criterion 26).
create or replace function app.my_caswj_positions()
returns table (position_id uuid, board_seat boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select pp.position_id, p.board_seat
  from app.my_positions() pp
  join public.positions p on p.id = pp.position_id and p.active
  join public.organizations o on o.id = pp.organization_id and o.active and o.kind = 'society'
  where exists (
    select 1 from app.my_memberships() mm
    join public.roles r on r.id = mm.role_id and r.active
    join public.organizations mo on mo.id = mm.organization_id and mo.active)
$$;

create or replace function app.is_board_president()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person()
    and exists (select 1 from app.my_caswj_positions() c where c.position_id = '00000000-0000-4000-8500-000000000011')
$$;

-- Administrators, or a current CASWJ President, Vice President, Secretary, or Treasurer (criterion 22).
create or replace function app.can_manage_meetings()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person() and (
    app.is_system_admin()
    or exists (select 1 from app.my_caswj_positions() c where c.position_id = any (app.meeting_officer_positions()))
  )
$$;

-- Managers, administrators, and anyone holding a CASWJ board seat today (criterion 24). Board reviewers
-- (reports.board_read) are not included.
create or replace function app.can_read_meetings()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.can_manage_meetings()
    or (app.is_active_person() and exists (select 1 from app.my_caswj_positions() c where c.board_seat))
$$;

-- Everyone holding a board seat at CASWJ on a given date: the minutes roll call (criterion 12). Real
-- positions only, never a View-as stand-in.
create or replace function app.board_seat_holders(d date)
returns table (person_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct pp.person_id
  from public.person_positions pp
  join public.positions p on p.id = pp.position_id and p.active and p.board_seat
  join public.organizations o on o.id = pp.organization_id and o.active and o.kind = 'society'
  where pp.starts_on <= d and (pp.ends_on is null or pp.ends_on >= d)
$$;

-- 3. Tables ------------------------------------------------------------------------------------------------

create table public.board_meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 1 and 200),
  meeting_on date not null,
  -- Utah time; optional.
  start_time time,
  location text check (location is null or length(location) <= 200),
  notes text check (notes is null or length(notes) <= 2000),
  cancelled_at timestamptz,
  -- Agenda approval by the President, or by an administrator for the President (criterion 10).
  agenda_approved_on date,
  agenda_approved_by uuid references public.people (id),
  agenda_approved_for_president boolean not null default false,
  -- Minutes: the latest version number and whether it is approved (criteria 11 and 13).
  minutes_version integer not null default 0 check (minutes_version >= 0),
  minutes_approved boolean not null default false,
  row_version integer not null default 1,
  created_by uuid not null references public.people (id),
  updated_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint board_meetings_approval check ((agenda_approved_on is null) = (agenda_approved_by is null)),
  constraint board_meetings_minutes check (not minutes_approved or minutes_version > 0)
);
create index board_meetings_date_idx on public.board_meetings (meeting_on);

create table public.board_agenda_items (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.board_meetings (id),
  position integer not null,
  title text not null check (length(btrim(title)) between 1 and 200),
  item_type text not null check (item_type in ('report', 'decision', 'discussion', 'consent')),
  presenter_id uuid references public.people (id),
  presenter_name text check (presenter_name is null or length(btrim(presenter_name)) between 1 and 120),
  minutes integer check (minutes is null or minutes between 1 and 600),
  details text check (details is null or length(details) <= 2000),
  -- Criterion 8: where the item came from. Kept as a reference; nothing is copied from the source.
  source_kind text check (source_kind in ('report_section', 'feedback')),
  source_org_id uuid references public.organizations (id),
  source_year smallint,
  source_section text,
  source_feedback_id uuid references public.feedback (id),
  removed_at timestamptz,
  row_version integer not null default 1,
  created_by uuid not null references public.people (id),
  updated_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint board_agenda_items_presenter check (presenter_id is null or presenter_name is null),
  constraint board_agenda_items_source check (
    (source_kind is null and source_org_id is null and source_year is null and source_section is null and source_feedback_id is null)
    or (source_kind = 'report_section' and source_org_id is not null and source_year is not null and source_section is not null
        and source_feedback_id is null)
    or (source_kind = 'feedback' and source_feedback_id is not null and source_org_id is null and source_year is null
        and source_section is null))
);
create index board_agenda_items_meeting_idx on public.board_agenda_items (meeting_id, position);

create table public.board_meeting_documents (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.board_meetings (id),
  agenda_item_id uuid references public.board_agenda_items (id),
  label text not null check (length(btrim(label)) between 1 and 120),
  url text not null check (url ~ '^https://[^\s]+$' and length(url) <= 500),
  added_by uuid not null references public.people (id),
  added_at timestamptz not null default now(),
  removed_at timestamptz,
  removed_by uuid references public.people (id)
);
create index board_meeting_documents_meeting_idx on public.board_meeting_documents (meeting_id);

-- Every saved version of the minutes; the highest number is the current one (criterion 11).
create table public.board_minutes_versions (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.board_meetings (id),
  version integer not null check (version >= 1),
  body text not null check (length(btrim(body)) between 1 and 100000),
  saved_by uuid not null references public.people (id),
  saved_at timestamptz not null default now(),
  -- Set by a Passed vote (criterion 13).
  approved_on date,
  approved_by uuid references public.people (id),
  approved_recorded_at timestamptz,
  unique (meeting_id, version),
  constraint board_minutes_versions_approval check ((approved_on is null) = (approved_by is null))
);

-- The board's roll-call vote on one minutes version (criterion 12). Failed votes are kept (criterion 13).
create table public.board_minutes_votes (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.board_meetings (id),
  version integer not null,
  voted_on date not null,
  motion text not null check (length(btrim(motion)) between 1 and 500),
  mover_id uuid not null references public.people (id),
  seconder_id uuid not null references public.people (id),
  result text not null check (result in ('passed', 'failed')),
  recorded_by uuid not null references public.people (id),
  recorded_at timestamptz not null default now(),
  foreign key (meeting_id, version) references public.board_minutes_versions (meeting_id, version),
  constraint board_minutes_votes_two_people check (mover_id <> seconder_id)
);
create index board_minutes_votes_meeting_idx on public.board_minutes_votes (meeting_id, version);
-- At most one Passed vote per version.
create unique index board_minutes_votes_passed_idx on public.board_minutes_votes (meeting_id, version) where result = 'passed';

create table public.board_minutes_vote_members (
  vote_id uuid not null references public.board_minutes_votes (id),
  person_id uuid not null references public.people (id),
  vote text not null check (vote in ('yes', 'no', 'abstain', 'absent')),
  primary key (vote_id, person_id)
);

create table public.board_action_items (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.board_meetings (id),
  agenda_item_id uuid references public.board_agenda_items (id),
  title text not null check (length(btrim(title)) between 1 and 300),
  -- An account holder, or a typed name for someone without an account (criterion 15).
  owner_id uuid references public.people (id),
  owner_name text check (owner_name is null or length(btrim(owner_name)) between 1 and 120),
  due_on date not null,
  done_at timestamptz,
  done_by uuid references public.people (id),
  removed_at timestamptz,
  row_version integer not null default 1,
  created_by uuid not null references public.people (id),
  updated_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint board_action_items_owner check ((owner_id is null) <> (owner_name is null)),
  constraint board_action_items_done check ((done_at is null) = (done_by is null))
);
create index board_action_items_owner_idx on public.board_action_items (owner_id) where removed_at is null;
create index board_action_items_meeting_idx on public.board_action_items (meeting_id);

-- One line per change, approvals included (criteria 18 and 19). No minutes text here: readers see this table.
create table public.board_meeting_history (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.board_meetings (id),
  action text not null check (action in (
    'created', 'changed', 'cancelled', 'restored',
    'item_added', 'item_changed', 'item_removed', 'item_moved',
    'document_added', 'document_removed',
    'action_added', 'action_changed', 'action_removed', 'action_done', 'action_reopened',
    'agenda_approved', 'agenda_reopened', 'minutes_saved', 'vote_recorded', 'minutes_reopened')),
  details jsonb not null default '{}'::jsonb,
  note text check (note is null or length(note) <= 500),
  changed_by uuid not null references public.people (id),
  changed_at timestamptz not null default clock_timestamp()
);
create index board_meeting_history_meeting_idx on public.board_meeting_history (meeting_id, changed_at);

do $$
declare
  t text;
begin
  foreach t in array array['board_meetings', 'board_agenda_items', 'board_meeting_documents', 'board_minutes_versions',
                           'board_minutes_votes', 'board_minutes_vote_members', 'board_action_items',
                           'board_meeting_history'] loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function app.audit_row()',
                   t || '_audit', t);
    -- Every public table carries the View-as guard (tests/db/view-as.test.mjs checks it).
    execute format('create trigger zz_view_as_guard before insert or update or delete or truncate on public.%I
                    for each statement execute function app.view_as_guard()', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke insert, update, delete, truncate on public.%I from authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('alter table public.%I enable row level security', t);
  end loop;
end;
$$;

-- 4. Who reads (criteria 24 to 26) --------------------------------------------------------------------------
-- (select ...) lets Postgres evaluate the check once per query, not once per row.

create policy board_meetings_read on public.board_meetings for select to authenticated
  using ((select app.can_read_meetings()));
create policy board_agenda_items_read on public.board_agenda_items for select to authenticated
  using ((select app.can_read_meetings()));
create policy board_meeting_documents_read on public.board_meeting_documents for select to authenticated
  using ((select app.can_read_meetings()));
create policy board_action_items_read on public.board_action_items for select to authenticated
  using ((select app.can_read_meetings()));
create policy board_meeting_history_read on public.board_meeting_history for select to authenticated
  using ((select app.can_read_meetings()));
create policy board_minutes_votes_read on public.board_minutes_votes for select to authenticated
  using ((select app.can_read_meetings()));
create policy board_minutes_vote_members_read on public.board_minutes_vote_members for select to authenticated
  using ((select app.can_read_meetings()));
-- Draft minutes: managers only (decision 8).
create policy board_minutes_versions_read on public.board_minutes_versions for select to authenticated
  using ((select app.can_manage_meetings()) or ((select app.can_read_meetings()) and approved_on is not null));

-- 5. Helpers ------------------------------------------------------------------------------------------------

create or replace function app.meeting_manager()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not app.can_manage_meetings() then raise exception 'not_allowed' using errcode = '42501'; end if;
  return app.current_person_id();
end;
$$;

create or replace function app.meeting_log(p_meeting uuid, p_action text, p_details jsonb, p_note text, p_by uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.board_meeting_history (meeting_id, action, details, note, changed_by)
  values (p_meeting, p_action, coalesce(p_details, '{}'::jsonb), p_note, p_by)
$$;

-- The meeting, locked for this change; refuses a stale row version (conflict) unless p_expected is null.
create or replace function app.meeting_for_change(p_meeting uuid, p_expected integer)
returns public.board_meetings
language plpgsql
security definer
set search_path = ''
as $$
declare
  m public.board_meetings;
begin
  select * into m from public.board_meetings where id = p_meeting for update;
  if not found then raise exception 'meeting_not_found' using errcode = 'P0001'; end if;
  if p_expected is not null and m.row_version <> p_expected then raise exception 'conflict' using errcode = 'P0001'; end if;
  return m;
end;
$$;

-- Agenda items and documents change only while the agenda is a draft and the meeting is not cancelled.
create or replace function app.check_agenda_open(m public.board_meetings)
returns void
language plpgsql
immutable
set search_path = ''
as $$
begin
  if m.cancelled_at is not null then raise exception 'meeting_cancelled' using errcode = 'P0001'; end if;
  if m.agenda_approved_on is not null then raise exception 'agenda_locked' using errcode = 'P0001'; end if;
end;
$$;

create or replace function app.meeting_text(v text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(btrim(coalesce(v, '')), '')
$$;

create or replace function app.touch_meeting(p_meeting uuid, me uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.board_meetings set row_version = row_version + 1, updated_by = me, updated_at = now() where id = p_meeting
$$;

-- 6. Meetings (criteria 3 and 4) ----------------------------------------------------------------------------

-- Adds a meeting (p_id null) or changes one. Returns the meeting id.
create or replace function public.save_board_meeting(
  p_id uuid, p_expected integer, p_title text, p_date date, p_start time, p_location text, p_notes text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.meeting_manager();
  m public.board_meetings;
  t text := app.meeting_text(p_title);
begin
  if t is null then raise exception 'title_required' using errcode = 'P0001'; end if;
  if p_date is null then raise exception 'meeting_date_required' using errcode = 'P0001'; end if;
  if p_id is null then
    insert into public.board_meetings (title, meeting_on, start_time, location, notes, created_by, updated_by)
    values (t, p_date, p_start, app.meeting_text(p_location), app.meeting_text(p_notes), me, me)
    returning * into m;
    perform app.meeting_log(m.id, 'created', jsonb_build_object('title', m.title, 'meeting_on', m.meeting_on), null, me);
    return m.id;
  end if;
  m := app.meeting_for_change(p_id, coalesce(p_expected, -1));
  if m.cancelled_at is not null then raise exception 'meeting_cancelled' using errcode = 'P0001'; end if;
  -- An approved agenda fixes the date and time it was approved for.
  if m.agenda_approved_on is not null and (p_date <> m.meeting_on or p_start is distinct from m.start_time) then
    raise exception 'agenda_locked' using errcode = 'P0001';
  end if;
  update public.board_meetings
  set title = t, meeting_on = p_date, start_time = p_start, location = app.meeting_text(p_location),
      notes = app.meeting_text(p_notes), row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = m.id returning * into m;
  perform app.meeting_log(m.id, 'changed', jsonb_build_object('title', m.title, 'meeting_on', m.meeting_on,
    'start_time', m.start_time, 'location', m.location), null, me);
  return m.id;
end;
$$;

create or replace function public.set_board_meeting_cancelled(p_id uuid, p_expected integer, p_cancel boolean, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.meeting_manager();
  m public.board_meetings := app.meeting_for_change(p_id, coalesce(p_expected, -1));
  r text := app.meeting_text(p_reason);
begin
  if p_cancel and r is null then raise exception 'reason_required' using errcode = 'P0001'; end if;
  if r is not null and length(r) > 500 then raise exception 'note_too_long' using errcode = 'P0001'; end if;
  if p_cancel = (m.cancelled_at is not null) then return; end if;
  update public.board_meetings
  set cancelled_at = case when p_cancel then now() end, row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = m.id;
  perform app.meeting_log(m.id, case when p_cancel then 'cancelled' else 'restored' end, '{}'::jsonb, r, me);
end;
$$;

-- 7. Agenda items (criteria 5 to 8) -------------------------------------------------------------------------

-- Adds an item (p_item null; the source is set only here) or changes one. Returns the item id.
create or replace function public.save_agenda_item(
  p_meeting uuid, p_item uuid, p_expected integer, p_title text, p_type text, p_presenter uuid,
  p_presenter_name text, p_minutes integer, p_details text,
  p_source_kind text default null, p_source_org uuid default null, p_source_year integer default null,
  p_source_section text default null, p_source_feedback uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.meeting_manager();
  m public.board_meetings := app.meeting_for_change(p_meeting, null);
  it public.board_agenda_items;
  t text := app.meeting_text(p_title);
  pname text := app.meeting_text(p_presenter_name);
begin
  perform app.check_agenda_open(m);
  if t is null then raise exception 'title_required' using errcode = 'P0001'; end if;
  if p_type is null or p_type not in ('report', 'decision', 'discussion', 'consent') then
    raise exception 'item_type_invalid' using errcode = 'P0001';
  end if;
  if p_minutes is not null and (p_minutes < 1 or p_minutes > 600) then raise exception 'item_minutes_invalid' using errcode = 'P0001'; end if;
  if p_presenter is not null then
    if not app.person_has_access(p_presenter) then raise exception 'person_invalid' using errcode = 'P0001'; end if;
    pname := null;
  end if;

  if p_item is null then
    if p_source_kind = 'report_section' then
      if p_source_section is null or not (p_source_section = any (app.report_sections()))
         or not exists (select 1 from public.organizations o where o.id = p_source_org and o.kind = 'ao' and o.active)
         or not exists (select 1 from public.report_years y where y.year = p_source_year) then
        raise exception 'source_invalid' using errcode = 'P0001';
      end if;
    elsif p_source_kind = 'feedback' then
      -- Feedback is read by administrators only (decision 10).
      if not app.is_system_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
      if not exists (select 1 from public.feedback f where f.id = p_source_feedback) then
        raise exception 'source_invalid' using errcode = 'P0001';
      end if;
    elsif p_source_kind is not null then
      raise exception 'source_invalid' using errcode = 'P0001';
    end if;
    insert into public.board_agenda_items (meeting_id, position, title, item_type, presenter_id, presenter_name, minutes, details,
      source_kind, source_org_id, source_year, source_section, source_feedback_id, created_by, updated_by)
    values (m.id, coalesce((select max(i.position) from public.board_agenda_items i where i.meeting_id = m.id), 0) + 1,
      t, p_type, p_presenter, pname, p_minutes, app.meeting_text(p_details),
      p_source_kind,
      case when p_source_kind = 'report_section' then p_source_org end,
      case when p_source_kind = 'report_section' then p_source_year end,
      case when p_source_kind = 'report_section' then p_source_section end,
      case when p_source_kind = 'feedback' then p_source_feedback end,
      me, me)
    returning * into it;
    perform app.meeting_log(m.id, 'item_added', jsonb_build_object('item_id', it.id, 'title', it.title, 'type', it.item_type,
      'source', it.source_kind), null, me);
  else
    select * into it from public.board_agenda_items where id = p_item and meeting_id = m.id and removed_at is null for update;
    if not found then raise exception 'item_not_found' using errcode = 'P0001'; end if;
    if it.row_version <> coalesce(p_expected, -1) then raise exception 'conflict' using errcode = 'P0001'; end if;
    update public.board_agenda_items
    set title = t, item_type = p_type, presenter_id = p_presenter, presenter_name = pname, minutes = p_minutes,
        details = app.meeting_text(p_details), row_version = row_version + 1, updated_by = me, updated_at = now()
    where id = it.id returning * into it;
    perform app.meeting_log(m.id, 'item_changed', jsonb_build_object('item_id', it.id, 'title', it.title, 'type', it.item_type,
      'minutes', it.minutes), null, me);
  end if;
  perform app.touch_meeting(m.id, me);
  return it.id;
end;
$$;

-- Moves an item one place up or down among the items still on the agenda.
create or replace function public.move_agenda_item(p_item uuid, p_up boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.meeting_manager();
  it public.board_agenda_items;
  other public.board_agenda_items;
  m public.board_meetings;
begin
  select * into it from public.board_agenda_items where id = p_item and removed_at is null;
  if not found then raise exception 'item_not_found' using errcode = 'P0001'; end if;
  m := app.meeting_for_change(it.meeting_id, null);
  perform app.check_agenda_open(m);
  select * into other from public.board_agenda_items i
  where i.meeting_id = it.meeting_id and i.removed_at is null and i.id <> it.id
    and case when p_up then i.position < it.position else i.position > it.position end
  order by case when p_up then -i.position else i.position end
  limit 1;
  if not found then return; end if;
  update public.board_agenda_items set position = other.position, row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = it.id;
  update public.board_agenda_items set position = it.position, row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = other.id;
  perform app.meeting_log(m.id, 'item_moved', jsonb_build_object('item_id', it.id, 'title', it.title,
    'direction', case when p_up then 'up' else 'down' end), null, me);
  perform app.touch_meeting(m.id, me);
end;
$$;

-- Removed, never deleted (criterion 7).
create or replace function public.remove_agenda_item(p_item uuid, p_expected integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.meeting_manager();
  it public.board_agenda_items;
  m public.board_meetings;
begin
  select * into it from public.board_agenda_items where id = p_item and removed_at is null;
  if not found then raise exception 'item_not_found' using errcode = 'P0001'; end if;
  m := app.meeting_for_change(it.meeting_id, null);
  perform app.check_agenda_open(m);
  if it.row_version <> coalesce(p_expected, -1) then raise exception 'conflict' using errcode = 'P0001'; end if;
  update public.board_agenda_items set removed_at = now(), row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = it.id;
  perform app.meeting_log(m.id, 'item_removed', jsonb_build_object('item_id', it.id, 'title', it.title), null, me);
  perform app.touch_meeting(m.id, me);
end;
$$;

-- 8. Documents as links (criterion 9) ----------------------------------------------------------------------

create or replace function public.add_meeting_document(p_meeting uuid, p_item uuid, p_label text, p_url text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.meeting_manager();
  m public.board_meetings := app.meeting_for_change(p_meeting, null);
  d uuid;
  l text := app.meeting_text(p_label);
  u text := btrim(coalesce(p_url, ''));
begin
  perform app.check_agenda_open(m);
  if l is null or length(l) > 120 then raise exception 'label_required' using errcode = 'P0001'; end if;
  if u !~ '^https://[^\s]+$' or length(u) > 500 then raise exception 'url_invalid' using errcode = 'P0001'; end if;
  if p_item is not null and not exists (
    select 1 from public.board_agenda_items i where i.id = p_item and i.meeting_id = m.id and i.removed_at is null) then
    raise exception 'item_not_found' using errcode = 'P0001';
  end if;
  insert into public.board_meeting_documents (meeting_id, agenda_item_id, label, url, added_by)
  values (m.id, p_item, l, u, me) returning id into d;
  perform app.meeting_log(m.id, 'document_added', jsonb_build_object('document_id', d, 'label', l, 'item_id', p_item), null, me);
  perform app.touch_meeting(m.id, me);
  return d;
end;
$$;

create or replace function public.remove_meeting_document(p_document uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.meeting_manager();
  d public.board_meeting_documents;
  m public.board_meetings;
begin
  select * into d from public.board_meeting_documents where id = p_document and removed_at is null;
  if not found then raise exception 'document_not_found' using errcode = 'P0001'; end if;
  m := app.meeting_for_change(d.meeting_id, null);
  perform app.check_agenda_open(m);
  update public.board_meeting_documents set removed_at = now(), removed_by = me where id = d.id;
  perform app.meeting_log(m.id, 'document_removed', jsonb_build_object('document_id', d.id, 'label', d.label), null, me);
  perform app.touch_meeting(m.id, me);
end;
$$;

-- 9. Agenda approval: the President, or an administrator for the President (criteria 10 and 23) -------------

create or replace function public.approve_agenda(p_meeting uuid, p_expected integer, p_on date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.meeting_manager();
  president boolean := app.is_board_president();
  m public.board_meetings;
begin
  if not (president or app.is_system_admin()) then raise exception 'not_allowed' using errcode = '42501'; end if;
  m := app.meeting_for_change(p_meeting, coalesce(p_expected, -1));
  perform app.check_agenda_open(m);
  if not exists (select 1 from public.board_agenda_items i where i.meeting_id = m.id and i.removed_at is null) then
    raise exception 'agenda_empty' using errcode = 'P0001';
  end if;
  -- Decision 9: not in the future, and no later than the meeting date.
  if p_on is null or p_on > app.today() or p_on > m.meeting_on then
    raise exception 'agenda_date_invalid' using errcode = 'P0001';
  end if;
  update public.board_meetings
  set agenda_approved_on = p_on, agenda_approved_by = me, agenda_approved_for_president = not president,
      row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = m.id;
  perform app.meeting_log(m.id, 'agenda_approved',
    jsonb_build_object('approved_on', p_on, 'for_president', not president), null, me);
end;
$$;

create or replace function public.reopen_agenda(p_meeting uuid, p_expected integer, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.meeting_manager();
  m public.board_meetings := app.meeting_for_change(p_meeting, coalesce(p_expected, -1));
  r text := app.meeting_text(p_reason);
begin
  if m.agenda_approved_on is null then raise exception 'not_approved' using errcode = 'P0001'; end if;
  if r is null then raise exception 'reason_required' using errcode = 'P0001'; end if;
  if length(r) > 500 then raise exception 'note_too_long' using errcode = 'P0001'; end if;
  update public.board_meetings
  set agenda_approved_on = null, agenda_approved_by = null, agenda_approved_for_president = false,
      row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = m.id;
  perform app.meeting_log(m.id, 'agenda_reopened',
    jsonb_build_object('was_approved_on', m.agenda_approved_on), r, me);
end;
$$;

-- 10. Minutes and the roll-call vote (criteria 11 to 14) ---------------------------------------------------

-- Saves a new version. p_expected_version is the latest version the page showed (0 for none).
create or replace function public.save_minutes(p_meeting uuid, p_expected_version integer, p_body text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.meeting_manager();
  m public.board_meetings := app.meeting_for_change(p_meeting, null);
  b text := btrim(coalesce(p_body, ''));
begin
  if m.cancelled_at is not null then raise exception 'meeting_cancelled' using errcode = 'P0001'; end if;
  if m.minutes_approved then raise exception 'minutes_locked' using errcode = 'P0001'; end if;
  if m.minutes_version <> coalesce(p_expected_version, -1) then raise exception 'conflict' using errcode = 'P0001'; end if;
  if b = '' then raise exception 'minutes_required' using errcode = 'P0001'; end if;
  if length(b) > 100000 then raise exception 'minutes_too_long' using errcode = 'P0001'; end if;
  insert into public.board_minutes_versions (meeting_id, version, body, saved_by)
  values (m.id, m.minutes_version + 1, b, me);
  update public.board_meetings
  set minutes_version = minutes_version + 1, row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = m.id;
  perform app.meeting_log(m.id, 'minutes_saved', jsonb_build_object('version', m.minutes_version + 1), null, me);
  return m.minutes_version + 1;
end;
$$;

-- The roll call for a vote date: everyone holding a board seat that day, with names. Managers only.
create or replace function public.board_roll_call(p_on date)
returns table (person_id uuid, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select h.person_id, p.display_name
  from app.board_seat_holders(p_on) h
  join public.people p on p.id = h.person_id
  where app.can_manage_meetings()
  order by p.display_name, h.person_id
$$;

-- Records the board's vote on the latest saved version. p_votes is {"<person id>": "yes" | "no" | "abstain" |
-- "absent"} for exactly the people holding a board seat on p_on. The manager records the result; the portal
-- checks no quorum or voting rule (decision 7). Passed approves and locks the version; Failed keeps it a draft.
create or replace function public.record_minutes_vote(
  p_meeting uuid, p_version integer, p_on date, p_motion text, p_mover uuid, p_seconder uuid, p_votes jsonb, p_result text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.meeting_manager();
  m public.board_meetings := app.meeting_for_change(p_meeting, null);
  motion text := app.meeting_text(p_motion);
  holders uuid[];
  given uuid[];
  vid uuid;
  counts jsonb;
begin
  if m.cancelled_at is not null then raise exception 'meeting_cancelled' using errcode = 'P0001'; end if;
  if m.minutes_approved then raise exception 'minutes_locked' using errcode = 'P0001'; end if;
  if m.minutes_version = 0 then raise exception 'minutes_required' using errcode = 'P0001'; end if;
  if m.minutes_version <> coalesce(p_version, -1) then raise exception 'conflict' using errcode = 'P0001'; end if;
  -- After a reopening, a new version must be saved; an approval is never overwritten.
  if exists (select 1 from public.board_minutes_versions v where v.meeting_id = m.id and v.version = m.minutes_version
             and v.approved_on is not null) then
    raise exception 'minutes_unchanged' using errcode = 'P0001';
  end if;
  -- Decision 9: on or after the meeting, and not in the future.
  if p_on is null or p_on > app.today() or p_on < m.meeting_on then
    raise exception 'vote_date_invalid' using errcode = 'P0001';
  end if;
  if motion is null or length(motion) > 500 then raise exception 'motion_required' using errcode = 'P0001'; end if;
  if p_result is null or p_result not in ('passed', 'failed') then raise exception 'result_required' using errcode = 'P0001'; end if;

  select array_agg(h.person_id order by h.person_id) into holders from app.board_seat_holders(p_on) h;
  if holders is null then raise exception 'no_board_seats' using errcode = 'P0001'; end if;
  if p_mover is null or p_seconder is null or p_mover = p_seconder
     or not (p_mover = any (holders)) or not (p_seconder = any (holders)) then
    raise exception 'mover_invalid' using errcode = 'P0001';
  end if;
  if p_votes is null or jsonb_typeof(p_votes) <> 'object'
     or exists (select 1 from jsonb_each(p_votes) e
                where e.key !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
                   or jsonb_typeof(e.value) <> 'string'
                   or e.value #>> '{}' not in ('yes', 'no', 'abstain', 'absent')) then
    raise exception 'votes_invalid' using errcode = 'P0001';
  end if;
  select array_agg(k::uuid order by k::uuid) into given from jsonb_object_keys(p_votes) k;
  -- The roll call is exactly the seat holders on the vote date (criterion 12).
  if given is distinct from holders then raise exception 'roll_call_mismatch' using errcode = 'P0001'; end if;

  insert into public.board_minutes_votes (meeting_id, version, voted_on, motion, mover_id, seconder_id, result, recorded_by)
  values (m.id, m.minutes_version, p_on, motion, p_mover, p_seconder, p_result, me)
  returning id into vid;
  insert into public.board_minutes_vote_members (vote_id, person_id, vote)
  select vid, e.key::uuid, e.value from jsonb_each_text(p_votes) e;

  select jsonb_build_object(
    'yes', count(*) filter (where vote = 'yes'), 'no', count(*) filter (where vote = 'no'),
    'abstain', count(*) filter (where vote = 'abstain'), 'absent', count(*) filter (where vote = 'absent'))
  into counts from public.board_minutes_vote_members where vote_id = vid;

  if p_result = 'passed' then
    update public.board_minutes_versions
    set approved_on = p_on, approved_by = me, approved_recorded_at = now()
    where meeting_id = m.id and version = m.minutes_version;
    update public.board_meetings
    set minutes_approved = true, row_version = row_version + 1, updated_by = me, updated_at = now()
    where id = m.id;
  else
    perform app.touch_meeting(m.id, me);
  end if;
  perform app.meeting_log(m.id, 'vote_recorded', jsonb_build_object('vote_id', vid, 'version', m.minutes_version,
    'voted_on', p_on, 'result', p_result, 'counts', counts), null, me);
  return vid;
end;
$$;

-- The approved version stays approved and readable, with its vote; the next save is a new draft version.
create or replace function public.reopen_minutes(p_meeting uuid, p_version integer, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.meeting_manager();
  m public.board_meetings := app.meeting_for_change(p_meeting, null);
  r text := app.meeting_text(p_reason);
begin
  if not m.minutes_approved then raise exception 'not_approved' using errcode = 'P0001'; end if;
  if m.minutes_version <> coalesce(p_version, -1) then raise exception 'conflict' using errcode = 'P0001'; end if;
  if r is null then raise exception 'reason_required' using errcode = 'P0001'; end if;
  if length(r) > 500 then raise exception 'note_too_long' using errcode = 'P0001'; end if;
  update public.board_meetings
  set minutes_approved = false, row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = m.id;
  perform app.meeting_log(m.id, 'minutes_reopened', jsonb_build_object('version', m.minutes_version), r, me);
end;
$$;

-- 11. Action items (criteria 15 to 17) ---------------------------------------------------------------------

-- The owner is an account holder (p_owner) or a typed name (p_owner_name), not both.
create or replace function public.save_action_item(
  p_meeting uuid, p_action uuid, p_expected integer, p_title text, p_owner uuid, p_owner_name text, p_due date,
  p_agenda_item uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.meeting_manager();
  m public.board_meetings := app.meeting_for_change(p_meeting, null);
  a public.board_action_items;
  t text := app.meeting_text(p_title);
  oname text := app.meeting_text(p_owner_name);
begin
  if t is null then raise exception 'title_required' using errcode = 'P0001'; end if;
  if length(t) > 300 then raise exception 'title_too_long' using errcode = 'P0001'; end if;
  if p_due is null then raise exception 'due_required' using errcode = 'P0001'; end if;
  if (p_owner is null) = (oname is null) then raise exception 'owner_required' using errcode = 'P0001'; end if;
  if oname is not null and length(oname) > 120 then raise exception 'owner_required' using errcode = 'P0001'; end if;
  if p_owner is not null and not app.person_has_access(p_owner) then raise exception 'person_invalid' using errcode = 'P0001'; end if;
  if p_agenda_item is not null and not exists (
    select 1 from public.board_agenda_items i where i.id = p_agenda_item and i.meeting_id = m.id) then
    raise exception 'item_not_found' using errcode = 'P0001';
  end if;
  if p_action is null then
    insert into public.board_action_items (meeting_id, agenda_item_id, title, owner_id, owner_name, due_on, created_by, updated_by)
    values (m.id, p_agenda_item, t, p_owner, oname, p_due, me, me) returning * into a;
    perform app.meeting_log(m.id, 'action_added', jsonb_build_object('action_id', a.id, 'title', t, 'owner_id', p_owner,
      'owner_name', oname, 'due_on', p_due), null, me);
  else
    select * into a from public.board_action_items where id = p_action and meeting_id = m.id and removed_at is null for update;
    if not found then raise exception 'action_not_found' using errcode = 'P0001'; end if;
    if a.row_version <> coalesce(p_expected, -1) then raise exception 'conflict' using errcode = 'P0001'; end if;
    update public.board_action_items
    set title = t, owner_id = p_owner, owner_name = oname, due_on = p_due, agenda_item_id = p_agenda_item,
        row_version = row_version + 1, updated_by = me, updated_at = now()
    where id = a.id returning * into a;
    perform app.meeting_log(m.id, 'action_changed', jsonb_build_object('action_id', a.id, 'title', t, 'owner_id', p_owner,
      'owner_name', oname, 'due_on', p_due), null, me);
  end if;
  return a.id;
end;
$$;

create or replace function public.remove_action_item(p_action uuid, p_expected integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.meeting_manager();
  a public.board_action_items;
begin
  select * into a from public.board_action_items where id = p_action and removed_at is null for update;
  if not found then raise exception 'action_not_found' using errcode = 'P0001'; end if;
  if a.row_version <> coalesce(p_expected, -1) then raise exception 'conflict' using errcode = 'P0001'; end if;
  update public.board_action_items set removed_at = now(), row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = a.id;
  perform app.meeting_log(a.meeting_id, 'action_removed', jsonb_build_object('action_id', a.id, 'title', a.title), null, me);
end;
$$;

-- Managers, or the account-holder owner (criterion 16), mark it done or open again. Typed-name items: managers.
create or replace function public.set_action_done(p_action uuid, p_expected integer, p_done boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  a public.board_action_items;
begin
  if me is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into a from public.board_action_items where id = p_action and removed_at is null for update;
  if not found or not (a.owner_id is not distinct from me or app.can_manage_meetings()) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if a.row_version <> coalesce(p_expected, -1) then raise exception 'conflict' using errcode = 'P0001'; end if;
  if p_done = (a.done_at is not null) then return; end if;
  update public.board_action_items
  set done_at = case when p_done then now() end, done_by = case when p_done then me end,
      row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = a.id;
  perform app.meeting_log(a.meeting_id, case when p_done then 'action_done' else 'action_reopened' end,
    jsonb_build_object('action_id', a.id, 'title', a.title), null, me);
end;
$$;

-- The signed-in person's own action items (open first), with only the meeting's title and date (criteria 17
-- and 25). For "My tasks" (Task 3.5) and the "Your action items" list. Typed-name items have no owner_id, so
-- they are never here.
create or replace function public.my_board_actions()
returns table (id uuid, title text, due_on date, done_at timestamptz, row_version integer,
               meeting_id uuid, meeting_title text, meeting_on date)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.title, a.due_on, a.done_at, a.row_version, m.id, m.title, m.meeting_on
  from public.board_action_items a
  join public.board_meetings m on m.id = a.meeting_id
  where a.owner_id = app.current_person_id() and a.removed_at is null and app.is_active_person()
  order by (a.done_at is not null), a.due_on, a.title
$$;

-- People who can be picked as presenter or owner: those with portal access. Managers only.
create or replace function public.meeting_people()
returns table (id uuid, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name from public.people p
  where app.can_manage_meetings() and app.person_has_access(p.id)
  order by p.display_name
$$;

-- Display names of the people named on one meeting (presenters, owners, authors, approvers, voters), for its
-- readers only. Board seat holders may not read the people table, so names come through here.
create or replace function public.meeting_names(p_meeting uuid)
returns table (id uuid, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name from public.people p
  where app.can_read_meetings() and p.id in (
    select i.presenter_id from public.board_agenda_items i where i.meeting_id = p_meeting
    union select a.owner_id from public.board_action_items a where a.meeting_id = p_meeting
    union select m.agenda_approved_by from public.board_meetings m where m.id = p_meeting
    union select v.saved_by from public.board_minutes_versions v where v.meeting_id = p_meeting
    union select v.approved_by from public.board_minutes_versions v where v.meeting_id = p_meeting
    union select v.mover_id from public.board_minutes_votes v where v.meeting_id = p_meeting
    union select v.seconder_id from public.board_minutes_votes v where v.meeting_id = p_meeting
    union select vm.person_id from public.board_minutes_vote_members vm
          join public.board_minutes_votes v on v.id = vm.vote_id where v.meeting_id = p_meeting
    union select h.changed_by from public.board_meeting_history h where h.meeting_id = p_meeting)
$$;

-- What the signed-in person may do here, for the menu and pages (the functions above check again).
create or replace function public.my_meeting_access()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'reads', app.can_read_meetings(),
    'manages', app.can_manage_meetings(),
    'approves_agenda', app.is_board_president() or (app.is_active_person() and app.is_system_admin()),
    'for_president', not app.is_board_president() and app.is_active_person() and app.is_system_admin(),
    'feedback_source', app.is_active_person() and app.is_system_admin())
$$;

-- 12. Grants ------------------------------------------------------------------------------------------------

revoke all on function app.can_manage_meetings(), app.can_read_meetings(), app.is_board_president(),
  app.my_caswj_positions() from public, anon;
grant execute on function app.can_manage_meetings(), app.can_read_meetings(), app.is_board_president(),
  app.my_caswj_positions() to authenticated;
revoke all on function app.meeting_manager(), app.meeting_log(uuid, text, jsonb, text, uuid),
  app.meeting_for_change(uuid, integer), app.check_agenda_open(public.board_meetings), app.meeting_text(text),
  app.touch_meeting(uuid, uuid), app.board_seat_holders(date), app.meeting_officer_positions()
  from public, anon, authenticated;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.save_board_meeting(uuid, integer, text, date, time, text, text)',
    'public.set_board_meeting_cancelled(uuid, integer, boolean, text)',
    'public.save_agenda_item(uuid, uuid, integer, text, text, uuid, text, integer, text, text, uuid, integer, text, uuid)',
    'public.move_agenda_item(uuid, boolean)',
    'public.remove_agenda_item(uuid, integer)',
    'public.add_meeting_document(uuid, uuid, text, text)',
    'public.remove_meeting_document(uuid)',
    'public.approve_agenda(uuid, integer, date)',
    'public.reopen_agenda(uuid, integer, text)',
    'public.save_minutes(uuid, integer, text)',
    'public.board_roll_call(date)',
    'public.record_minutes_vote(uuid, integer, date, text, uuid, uuid, jsonb, text)',
    'public.reopen_minutes(uuid, integer, text)',
    'public.save_action_item(uuid, uuid, integer, text, uuid, text, date, uuid)',
    'public.remove_action_item(uuid, integer)',
    'public.set_action_done(uuid, integer, boolean)',
    'public.my_board_actions()',
    'public.meeting_people()',
    'public.my_meeting_access()',
    'public.meeting_names(uuid)'] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
