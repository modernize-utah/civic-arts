-- Task 2.4 (approved 2026-11-06, docs/task-2-4-criteria.md): events, rehearsals, productions, and venues.
-- An event or rehearsal is one dated item of one AO. Its counts are per-event or per-rehearsal metrics,
-- saved one number at a time like Task 2.3: a save names the row version it changes, missing is not zero,
-- every save keeps who and when, and the calendar-year report that contains the item's date locks it once
-- submitted. Items are cancelled or removed (with a reason), never deleted. Counts only: no field names or
-- describes a person. Writes go through the functions below; the tables only allow reading (venues:
-- administrators write directly, under row-level security).

-- 1. Venues (administrators keep the list; decision 3) ----------------------------------------

create table public.venues (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0 and length(name) <= 160),
  -- A place of activity, never a home address. Utah only.
  street text check (street is null or length(street) <= 200),
  city text check (city is null or length(city) <= 100),
  zip text check (zip is null or zip ~ '^[0-9]{5}(-[0-9]{4})?$'),
  county text check (county is null or length(county) <= 100),
  state text not null default 'UT' check (state = 'UT'),
  capacity integer check (capacity is null or capacity >= 0),
  retired_at timestamptz,
  created_by uuid references public.people (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index venues_name_unique on public.venues (lower(btrim(name)));

create trigger venues_touch before update on public.venues
  for each row execute function app.touch_updated_at();
create trigger venues_audit after insert or update or delete on public.venues
  for each row execute function app.audit_row();

revoke all on public.venues from anon;
revoke delete, truncate on public.venues from authenticated;
alter table public.venues enable row level security;
create policy venues_read on public.venues for select to authenticated using (app.is_active_person());
create policy venues_admin_insert on public.venues for insert to authenticated
  with check (app.is_system_admin() and created_by = app.current_person_id());
create policy venues_admin_update on public.venues for update to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());

-- 2. Productions, events and rehearsals, and their counts ---------------------------------------

-- A name that groups an AO's events and rehearsals (decision 5). Name only.
create table public.productions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  name text not null check (length(btrim(name)) > 0 and length(name) <= 160),
  removed_at timestamptz,
  removed_by uuid references public.people (id),
  removed_reason text check (removed_reason is null or length(removed_reason) <= 1000),
  created_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index productions_name_unique on public.productions (organization_id, lower(btrim(name)))
  where removed_at is null;

create table public.program_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  kind text not null check (kind in ('event', 'rehearsal')),
  -- One day. A festival or series is one item per day, since each session counts once.
  item_date date not null,
  name text not null check (length(btrim(name)) > 0 and length(name) <= 200),
  -- Events: the activity type (phase-2-inputs Guide 6 and question 16). Auditions do not count as public activities.
  activity_type text check (activity_type is null or activity_type in (
    'class', 'festival_day', 'performance', 'film_lecture', 'workshop', 'exhibition_day', 'virtual_live', 'audition')),
  -- Rehearsals: full group, sectional or small group, tech or dress, or a class or workshop for members.
  rehearsal_kind text check (rehearsal_kind is null or rehearsal_kind in ('full_group', 'sectional', 'tech_dress', 'member_class')),
  venue_id uuid references public.venues (id),
  -- "Not listed": a typed venue name an administrator can later match to the list.
  venue_other text check (venue_other is null or (length(btrim(venue_other)) > 0 and length(venue_other) <= 160)),
  production_id uuid references public.productions (id),
  -- Events only. Null means not said yet.
  is_free boolean,
  residency_method text check (residency_method is null or residency_method in ('ticketing', 'sign_in', 'estimate')),
  cancelled_at timestamptz,
  cancelled_by uuid references public.people (id),
  removed_at timestamptz,
  removed_by uuid references public.people (id),
  removed_reason text check (removed_reason is null or length(removed_reason) <= 1000),
  row_version integer not null default 1,
  created_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  updated_by uuid not null references public.people (id),
  updated_at timestamptz not null default now(),
  constraint program_items_kind_fields check (
    (kind = 'event' and activity_type is not null and rehearsal_kind is null)
    or (kind = 'rehearsal' and rehearsal_kind is not null and activity_type is null
        and is_free is null and residency_method is null)
  ),
  constraint program_items_one_venue check (venue_id is null or venue_other is null),
  constraint program_items_removed_reason check (removed_at is null or length(btrim(coalesce(removed_reason, ''))) > 0)
);
-- Decision 8: the same organization, date, and name (ignoring case and spaces) is a duplicate.
create unique index program_items_unique on public.program_items
  (organization_id, item_date, lower(regexp_replace(btrim(name), '\s+', ' ', 'g')))
  where removed_at is null;
create index program_items_org_date_idx on public.program_items (organization_id, item_date);

-- Every saved state of an item's details, newest last.
create table public.program_item_history (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.program_items (id),
  organization_id uuid not null references public.organizations (id),
  row_version integer not null,
  action text not null check (action in ('added', 'changed', 'cancelled', 'restored', 'removed')),
  details jsonb not null,
  reason text,
  changed_by uuid not null references public.people (id),
  changed_at timestamptz not null default now(),
  unique (item_id, row_version)
);

-- One number per item and metric. Null means not entered.
create table public.item_values (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.program_items (id),
  organization_id uuid not null references public.organizations (id),
  metric_id uuid not null references public.metrics (id),
  -- The meaning in effect on the item's date when this number was saved (decision 7).
  metric_version_id uuid not null references public.metric_versions (id),
  value numeric,
  is_estimate boolean not null default false,
  note text check (note is null or length(note) <= 500),
  row_version integer not null default 1,
  created_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  updated_by uuid not null references public.people (id),
  updated_at timestamptz not null default now(),
  unique (item_id, metric_id)
);
create index item_values_org_idx on public.item_values (organization_id);

create table public.item_value_history (
  id uuid primary key default gen_random_uuid(),
  value_id uuid not null references public.item_values (id),
  organization_id uuid not null references public.organizations (id),
  row_version integer not null,
  metric_version_id uuid not null references public.metric_versions (id),
  value numeric,
  is_estimate boolean not null,
  note text,
  changed_by uuid not null references public.people (id),
  changed_at timestamptz not null default now(),
  unique (value_id, row_version)
);

create trigger productions_audit after insert or update or delete on public.productions
  for each row execute function app.audit_row();
create trigger program_items_audit after insert or update or delete on public.program_items
  for each row execute function app.audit_row();
create trigger program_item_history_audit after insert or update or delete on public.program_item_history
  for each row execute function app.audit_row();
create trigger item_values_audit after insert or update or delete on public.item_values
  for each row execute function app.audit_row();
create trigger item_value_history_audit after insert or update or delete on public.item_value_history
  for each row execute function app.audit_row();

revoke all on public.productions, public.program_items, public.program_item_history,
  public.item_values, public.item_value_history from anon;
revoke insert, update, delete, truncate on public.productions, public.program_items, public.program_item_history,
  public.item_values, public.item_value_history from authenticated;

alter table public.productions enable row level security;
alter table public.program_items enable row level security;
alter table public.program_item_history enable row level security;
alter table public.item_values enable row level security;
alter table public.item_value_history enable row level security;

create policy productions_read on public.productions for select to authenticated
  using (app.can_see_reports(organization_id));
create policy program_items_read on public.program_items for select to authenticated
  using (app.can_see_reports(organization_id));
create policy program_item_history_read on public.program_item_history for select to authenticated
  using (app.can_see_reports(organization_id));
create policy item_values_read on public.item_values for select to authenticated
  using (app.can_see_reports(organization_id));
create policy item_value_history_read on public.item_value_history for select to authenticated
  using (app.can_see_reports(organization_id));

-- 3. Catalog changes from Dillon's answers (2026-11-06) ------------------------------------------

insert into public.metrics (name, area, reported_by, source, frequency, status) values
  ('Tickets sold', 'attendance', 'each_ao', 'Ticketing reports', 'per_event', 'confirmed'),
  ('Complimentary tickets', 'attendance', 'each_ao', 'Ticketing reports', 'per_event', 'confirmed'),
  ('Tickets issued', 'attendance', 'each_ao', 'Calculated', 'per_event', 'confirmed'),
  ('Tickets checked in', 'attendance', 'each_ao', 'Ticketing check-in or door count', 'per_event', 'confirmed'),
  ('Participants enrolled for a rehearsal', 'programs', 'each_ao', 'Rehearsal participation records', 'per_rehearsal', 'confirmed');

insert into public.metric_versions (metric_id, definition, unit, calculated, formula, period_type)
select m.id, v.definition, v.unit, v.calculated, v.formula, v.period_type
from (values
  ('Tickets sold', 'Tickets paid for at any price, discounted tickets included.', 'count', false, null, 'calendar_year'),
  ('Complimentary tickets', 'Tickets given at no charge, Insider seats included.', 'count', false, null, 'calendar_year'),
  ('Tickets issued', 'Every ticket created for the event, paid or complimentary.', 'count', true,
   'Tickets sold plus complimentary tickets; N/A when either is missing.', 'calendar_year'),
  ('Tickets checked in', 'Tickets scanned or marked at the door. Attendance stays a separate number, since it includes walk-ins without tickets.', 'count', false, null, 'calendar_year'),
  ('Participants enrolled for a rehearsal', 'Performers and crew enrolled in the production or group the rehearsal belongs to. A count only; no names.', 'count', false, null, 'any')
) as v(name, definition, unit, calculated, formula, period_type)
join public.metrics m on m.name = v.name;

update public.metrics set name = 'Participants called to a rehearsal' where name = 'Participants expected at a rehearsal';
update public.metrics set status = 'confirmed'
where name in ('Rehearsals held', 'Participants present at a rehearsal', 'Participants called to a rehearsal',
               'Rehearsal participation rate');

-- New versions (meaning changes), in effect from January 1, 2026 (decision 7).
insert into public.metric_versions (metric_id, definition, unit, calculated, formula, period_type, effective_on, reason)
select m.id, v.definition, v.unit, v.calculated, v.formula, v.period_type, date '2026-01-01',
       'Dillon''s rehearsal and ticket answers, 2026-11-06'
from (values
  ('Participants called to a rehearsal', 'Performers and crew called to that rehearsal. A count only; no names.', 'count', false, null, 'any'),
  ('Participants present at a rehearsal', 'Performers and crew present at one rehearsal (cast, musicians, singers, stage crew, tech, student helpers); not directors or staff. A count only; no names.', 'count', false, null, 'any'),
  ('Rehearsal participation rate', 'Share of those called to the rehearsal who were present.', 'percent', true,
   'Participants present divided by participants called; N/A when none were called.', 'any'),
  ('Rehearsals held', 'Number of rehearsals held: full-group rehearsals, sectionals and small groups, tech and dress rehearsals, and classes or workshops for the group''s own members. A class open to the public is a Class event instead.', 'count', true,
   'Count of rehearsal records in the period, not counting cancelled or removed ones.', 'calendar_year')
) as v(name, definition, unit, calculated, formula, period_type)
join public.metrics m on m.name = v.name;

-- Which metric plays which part in the count rules (criterion 5), by id, so renaming a metric is safe.
create table app.item_metrics (
  role text primary key,
  metric_id uuid not null references public.metrics (id)
);
insert into app.item_metrics (role, metric_id)
select r.role, m.id
from (values
  ('attendance', 'Attendance per event'),
  ('west_jordan', 'West Jordan residents at the event'),
  ('other_residents', 'Non-West Jordan residents at the event'),
  ('capacity', 'Venue capacity for the event'),
  ('free_used', 'Free or discounted tickets used'),
  ('sold', 'Tickets sold'),
  ('complimentary', 'Complimentary tickets'),
  ('checked_in', 'Tickets checked in')
) as r(role, name)
join public.metrics m on m.name = r.name;
revoke all on app.item_metrics from public, anon, authenticated;

-- 4. Helpers -----------------------------------------------------------------------------------

-- The calendar-year period (not archived) that contains a date, or null.
create or replace function app.calendar_year_of(d date)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.id from public.reporting_periods p
  where p.kind = 'calendar_year' and p.archived_at is null and d between p.starts_on and p.ends_on
  limit 1
$$;

-- Decision 4: items are locked by the organization's calendar-year report that contains their date.
create or replace function app.item_locked(org uuid, d date)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.report_submissions s
    join public.reporting_periods p on p.id = s.period_id
    where s.organization_id = org and s.locked and p.kind = 'calendar_year' and d between p.starts_on and p.ends_on
  )
$$;

create or replace function app.item_details(i public.program_items)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'item_date', i.item_date, 'name', i.name, 'activity_type', i.activity_type, 'rehearsal_kind', i.rehearsal_kind,
    'venue_id', i.venue_id, 'venue_other', i.venue_other, 'production_id', i.production_id,
    'is_free', i.is_free, 'residency_method', i.residency_method,
    'cancelled', i.cancelled_at is not null, 'removed', i.removed_at is not null)
$$;

-- Checks shared by every change to an item: who, removed, version, lock. Returns the locked row.
create or replace function app.item_for_change(p_item uuid, p_expected integer)
returns public.program_items
language plpgsql
security definer
set search_path = ''
as $$
declare
  it public.program_items;
begin
  select * into it from public.program_items where id = p_item for update;
  if not found or app.current_person_id() is null or not app.can_enter_reports(it.organization_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if it.removed_at is not null then raise exception 'item_removed' using errcode = 'P0001'; end if;
  if p_expected is not null and p_expected <> it.row_version then
    raise exception 'item_conflict' using errcode = 'P0001';
  end if;
  if app.item_locked(it.organization_id, it.item_date) then raise exception 'report_locked' using errcode = 'P0001'; end if;
  return it;
end;
$$;

-- Venue and production checks for adding or changing an item. A retired venue or removed production
-- may stay on an item that already has it, but cannot be newly chosen.
create or replace function app.check_item_links(p_org uuid, p_venue uuid, p_production uuid,
                                                p_old_venue uuid, p_old_production uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_venue is not null and p_venue is distinct from p_old_venue then
    perform 1 from public.venues v where v.id = p_venue and v.retired_at is null;
    if not found then raise exception 'venue_retired' using errcode = 'P0001'; end if;
  end if;
  if p_production is not null then
    perform 1 from public.productions pr where pr.id = p_production and pr.organization_id = p_org
      and (pr.removed_at is null or p_production is not distinct from p_old_production);
    if not found then raise exception 'production_org' using errcode = 'P0001'; end if;
  end if;
end;
$$;

-- Writes one number for an item after the caller's checks. Unit rules, version in effect, row version,
-- history, then the count rules across the item's numbers (criterion 5).
create or replace function app.put_item_value(
  it public.program_items, p_metric uuid, p_value numeric, p_estimate boolean, p_note text, p_expected integer
)
returns public.item_values
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  met public.metrics;
  ver public.metric_versions;
  cur public.item_values;
  n text := nullif(btrim(coalesce(p_note, '')), '');
  att numeric; wj numeric; other numeric; free numeric; sold numeric; comp numeric; chk numeric;
begin
  select * into met from public.metrics where id = p_metric;
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
  if met.retired_at is not null then raise exception 'metric_retired' using errcode = 'P0001'; end if;
  if met.reported_by <> 'each_ao' then raise exception 'metric_reported_by' using errcode = 'P0001'; end if;
  if met.frequency <> (case it.kind when 'event' then 'per_event' else 'per_rehearsal' end) then
    raise exception 'metric_not_entered' using errcode = 'P0001';
  end if;

  -- Decision 7: the newest version that started on or before the item's date.
  select * into ver from public.metric_versions v
  where v.metric_id = p_metric and coalesce(v.effective_on, '-infinity'::date) <= it.item_date
  order by v.version desc limit 1;
  if not found or ver.calculated or ver.unit = 'status' then
    raise exception 'metric_not_entered' using errcode = 'P0001';
  end if;

  if p_value is not null then
    if p_value < 0 then raise exception 'value_negative' using errcode = 'P0001'; end if;
    if ver.unit = 'count' and p_value <> trunc(p_value) then
      raise exception 'value_whole_number' using errcode = 'P0001';
    end if;
    if ver.unit in ('dollars', 'hours', 'percent') and p_value <> round(p_value, 2) then
      raise exception 'value_decimals' using errcode = 'P0001';
    end if;
    if ver.unit = 'percent' and p_value > 100 then raise exception 'value_percent' using errcode = 'P0001'; end if;
  end if;
  if length(n) > 500 then raise exception 'note_too_long' using errcode = 'P0001'; end if;

  select * into cur from public.item_values r where r.item_id = it.id and r.metric_id = p_metric for update;
  if not found then
    if coalesce(p_expected, 0) <> 0 then raise exception 'report_conflict' using errcode = 'P0001'; end if;
    begin
      insert into public.item_values (item_id, organization_id, metric_id, metric_version_id, value, is_estimate, note,
                                      created_by, updated_by)
      values (it.id, it.organization_id, p_metric, ver.id, p_value, coalesce(p_estimate, false), n, me, me)
      returning * into cur;
    exception when unique_violation then
      raise exception 'report_conflict' using errcode = 'P0001';
    end;
  else
    if coalesce(p_expected, 0) <> cur.row_version then raise exception 'report_conflict' using errcode = 'P0001'; end if;
    update public.item_values
    set metric_version_id = ver.id, value = p_value, is_estimate = coalesce(p_estimate, false), note = n,
        row_version = cur.row_version + 1, updated_by = me, updated_at = now()
    where id = cur.id
    returning * into cur;
  end if;

  insert into public.item_value_history (value_id, organization_id, row_version, metric_version_id,
                                         value, is_estimate, note, changed_by, changed_at)
  values (cur.id, cur.organization_id, cur.row_version, cur.metric_version_id, cur.value, cur.is_estimate, cur.note,
          me, cur.updated_at);

  -- Count rules across the item's numbers; each applies only when its numbers are entered.
  select
    max(v.value) filter (where m.role = 'attendance'),
    max(v.value) filter (where m.role = 'west_jordan'),
    max(v.value) filter (where m.role = 'other_residents'),
    max(v.value) filter (where m.role = 'free_used'),
    max(v.value) filter (where m.role = 'sold'),
    max(v.value) filter (where m.role = 'complimentary'),
    max(v.value) filter (where m.role = 'checked_in')
  into att, wj, other, free, sold, comp, chk
  from public.item_values v join app.item_metrics m on m.metric_id = v.metric_id
  where v.item_id = it.id;
  if att is not null and (wj is not null or other is not null) and coalesce(wj, 0) + coalesce(other, 0) > att then
    raise exception 'residency_over_attendance' using errcode = 'P0001';
  end if;
  if att is not null and free is not null and free > att then
    raise exception 'free_over_attendance' using errcode = 'P0001';
  end if;
  if chk is not null and sold is not null and comp is not null and chk > sold + comp then
    raise exception 'checked_in_over_issued' using errcode = 'P0001';
  end if;
  return cur;
end;
$$;

-- 5. Functions people call ----------------------------------------------------------------------

-- Refusals (P0001): items_ao_only, inactive_org, name_required, item_kind, no_calendar_year, report_locked,
-- venue_retired, production_org, item_duplicate. 42501: not_allowed. Returns the new item's id.
create or replace function public.add_program_item(
  p_org uuid, p_kind text, p_date date, p_name text, p_type text,
  p_venue uuid, p_venue_other text, p_production uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  org public.organizations;
  it public.program_items;
  nm text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
  other text := nullif(btrim(coalesce(p_venue_other, '')), '');
  cap integer;
  cap_metric uuid;
begin
  if me is null or not app.can_enter_reports(p_org) then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into org from public.organizations where id = p_org and active;
  if not found then raise exception 'inactive_org' using errcode = 'P0001'; end if;
  if org.kind <> 'ao' then raise exception 'items_ao_only' using errcode = 'P0001'; end if;
  if nm = '' then raise exception 'name_required' using errcode = 'P0001'; end if;
  if p_kind not in ('event', 'rehearsal') or p_type is null then raise exception 'item_kind' using errcode = 'P0001'; end if;
  if p_date is null or app.calendar_year_of(p_date) is null then raise exception 'no_calendar_year' using errcode = 'P0001'; end if;
  if app.item_locked(p_org, p_date) then raise exception 'report_locked' using errcode = 'P0001'; end if;
  if p_venue is not null and other is not null then other := null; end if;
  perform app.check_item_links(p_org, p_venue, p_production, null, null);

  begin
    insert into public.program_items (organization_id, kind, item_date, name, activity_type, rehearsal_kind,
                                      venue_id, venue_other, production_id, created_by, updated_by)
    values (p_org, p_kind, p_date, nm,
            case when p_kind = 'event' then p_type end, case when p_kind = 'rehearsal' then p_type end,
            p_venue, other, p_production, me, me)
    returning * into it;
  exception
    when unique_violation then raise exception 'item_duplicate' using errcode = 'P0001';
    when check_violation then raise exception 'item_kind' using errcode = 'P0001';
  end;

  insert into public.program_item_history (item_id, organization_id, row_version, action, details, changed_by, changed_at)
  values (it.id, it.organization_id, it.row_version, 'added', app.item_details(it), me, it.updated_at);

  -- An event's capacity starts from the venue's usual capacity; it can be changed on the event.
  if p_kind = 'event' and p_venue is not null then
    select v.capacity into cap from public.venues v where v.id = p_venue;
    select m.metric_id into cap_metric from app.item_metrics m where m.role = 'capacity';
    if cap is not null and cap_metric is not null then
      perform app.put_item_value(it, cap_metric, cap, false, null, 0);
    end if;
  end if;
  return it.id;
end;
$$;

-- The id of the item that a new one would duplicate (for the "already there" link), if the caller may see it.
create or replace function public.find_program_item(p_org uuid, p_date date, p_name text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select i.id from public.program_items i
  where app.can_see_reports(p_org) and i.organization_id = p_org and i.item_date = p_date and i.removed_at is null
    and lower(regexp_replace(btrim(i.name), '\s+', ' ', 'g')) = lower(regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g'))
  limit 1
$$;

-- Changes an item's details, naming the version it changes. Refusals as add_program_item, plus
-- item_conflict, item_removed, event_only. Returns the new row version and time.
create or replace function public.update_program_item(
  p_item uuid, p_expected integer, p_date date, p_name text, p_type text,
  p_venue uuid, p_venue_other text, p_production uuid, p_is_free boolean, p_residency_method text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  it public.program_items := app.item_for_change(p_item, coalesce(p_expected, -1));
  nm text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
  other text := nullif(btrim(coalesce(p_venue_other, '')), '');
begin
  if nm = '' then raise exception 'name_required' using errcode = 'P0001'; end if;
  if p_type is null then raise exception 'item_kind' using errcode = 'P0001'; end if;
  if p_date is null or app.calendar_year_of(p_date) is null then raise exception 'no_calendar_year' using errcode = 'P0001'; end if;
  if app.item_locked(it.organization_id, p_date) then raise exception 'report_locked' using errcode = 'P0001'; end if;
  if it.kind = 'rehearsal' and (p_is_free is not null or p_residency_method is not null) then
    raise exception 'event_only' using errcode = 'P0001';
  end if;
  if p_venue is not null and other is not null then other := null; end if;
  perform app.check_item_links(it.organization_id, p_venue, p_production, it.venue_id, it.production_id);

  begin
    update public.program_items
    set item_date = p_date, name = nm,
        activity_type = case when kind = 'event' then p_type end,
        rehearsal_kind = case when kind = 'rehearsal' then p_type end,
        venue_id = p_venue, venue_other = other, production_id = p_production,
        is_free = p_is_free, residency_method = p_residency_method,
        row_version = row_version + 1, updated_by = me, updated_at = now()
    where id = it.id
    returning * into it;
  exception
    when unique_violation then raise exception 'item_duplicate' using errcode = 'P0001';
    when check_violation then raise exception 'item_kind' using errcode = 'P0001';
  end;

  insert into public.program_item_history (item_id, organization_id, row_version, action, details, changed_by, changed_at)
  values (it.id, it.organization_id, it.row_version, 'changed', app.item_details(it), me, it.updated_at);
  return jsonb_build_object('row_version', it.row_version, 'updated_at', it.updated_at);
end;
$$;

-- Decision 6: a Cancelled item stays on the list and in history; it is not an activity and takes no counts.
create or replace function public.set_program_item_cancelled(p_item uuid, p_cancelled boolean, p_expected integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  it public.program_items := app.item_for_change(p_item, coalesce(p_expected, -1));
begin
  if coalesce(p_cancelled, false) = (it.cancelled_at is not null) then return it.row_version; end if;
  update public.program_items
  set cancelled_at = case when p_cancelled then now() end, cancelled_by = case when p_cancelled then me end,
      row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = it.id returning * into it;
  insert into public.program_item_history (item_id, organization_id, row_version, action, details, changed_by, changed_at)
  values (it.id, it.organization_id, it.row_version, case when p_cancelled then 'cancelled' else 'restored' end,
          app.item_details(it), me, it.updated_at);
  return it.row_version;
end;
$$;

-- Criterion 10: an item entered in error leaves lists and counts but stays in history. Reason required.
create or replace function public.remove_program_item(p_item uuid, p_reason text, p_expected integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  it public.program_items;
  r text := btrim(coalesce(p_reason, ''));
begin
  it := app.item_for_change(p_item, coalesce(p_expected, -1));
  if r = '' then raise exception 'reason_required' using errcode = 'P0001'; end if;
  if length(r) > 1000 then raise exception 'reason_too_long' using errcode = 'P0001'; end if;
  update public.program_items
  set removed_at = now(), removed_by = me, removed_reason = r,
      row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = it.id returning * into it;
  insert into public.program_item_history (item_id, organization_id, row_version, action, details, reason, changed_by, changed_at)
  values (it.id, it.organization_id, it.row_version, 'removed', app.item_details(it), r, me, it.updated_at);
end;
$$;

-- One count of one item. Refusals as save_report_value, plus item_removed, item_cancelled,
-- residency_over_attendance, free_over_attendance, checked_in_over_issued.
create or replace function public.save_item_value(
  p_item uuid, p_metric uuid, p_value numeric, p_estimate boolean, p_note text, p_expected integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  it public.program_items := app.item_for_change(p_item, null);
  cur public.item_values;
begin
  if it.cancelled_at is not null then raise exception 'item_cancelled' using errcode = 'P0001'; end if;
  if app.calendar_year_of(it.item_date) is null then raise exception 'period_archived' using errcode = 'P0001'; end if;
  cur := app.put_item_value(it, p_metric, p_value, p_estimate, p_note, p_expected);
  return jsonb_build_object('id', cur.id, 'row_version', cur.row_version, 'value', cur.value,
                            'is_estimate', cur.is_estimate, 'note', cur.note, 'updated_at', cur.updated_at,
                            'metric_version_id', cur.metric_version_id);
end;
$$;

-- Productions: anyone who may enter for the AO adds, renames, or removes (with a reason). Refusals:
-- items_ao_only, name_required, production_duplicate, production_removed, reason_required; not_allowed.
create or replace function public.add_production(p_org uuid, p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  nm text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
  pid uuid;
begin
  if me is null or not app.can_enter_reports(p_org) then raise exception 'not_allowed' using errcode = '42501'; end if;
  perform 1 from public.organizations where id = p_org and active and kind = 'ao';
  if not found then raise exception 'items_ao_only' using errcode = 'P0001'; end if;
  if nm = '' or length(nm) > 160 then raise exception 'name_required' using errcode = 'P0001'; end if;
  begin
    insert into public.productions (organization_id, name, created_by) values (p_org, nm, me) returning id into pid;
  exception when unique_violation then
    raise exception 'production_duplicate' using errcode = 'P0001';
  end;
  return pid;
end;
$$;

create or replace function public.rename_production(p_id uuid, p_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  pr public.productions;
  nm text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  select * into pr from public.productions where id = p_id for update;
  if not found or app.current_person_id() is null or not app.can_enter_reports(pr.organization_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if pr.removed_at is not null then raise exception 'production_removed' using errcode = 'P0001'; end if;
  if nm = '' or length(nm) > 160 then raise exception 'name_required' using errcode = 'P0001'; end if;
  begin
    update public.productions set name = nm, updated_at = now() where id = p_id;
  exception when unique_violation then
    raise exception 'production_duplicate' using errcode = 'P0001';
  end;
end;
$$;

create or replace function public.remove_production(p_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  pr public.productions;
  r text := btrim(coalesce(p_reason, ''));
begin
  select * into pr from public.productions where id = p_id for update;
  if not found or app.current_person_id() is null or not app.can_enter_reports(pr.organization_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if pr.removed_at is not null then raise exception 'production_removed' using errcode = 'P0001'; end if;
  if r = '' then raise exception 'reason_required' using errcode = 'P0001'; end if;
  update public.productions
  set removed_at = now(), removed_by = app.current_person_id(), removed_reason = left(r, 1000), updated_at = now()
  where id = p_id;
end;
$$;

-- Whether an item's calendar-year report is submitted (for the item page).
create or replace function public.program_item_locked(p_item uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.item_locked(i.organization_id, i.item_date)
  from public.program_items i
  where i.id = p_item and app.can_see_reports(i.organization_id)
$$;

-- Names for "Changed by", now including the people who changed events, rehearsals, and their counts.
create or replace function public.report_people(p_org uuid)
returns table (id uuid, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name
  from public.people p
  where app.can_see_reports(p_org)
    and (exists (select 1 from public.report_value_history h where h.organization_id = p_org and h.changed_by = p.id)
      or exists (select 1 from public.report_submission_events e where e.organization_id = p_org and e.actor_person_id = p.id)
      or exists (select 1 from public.program_item_history h where h.organization_id = p_org and h.changed_by = p.id)
      or exists (select 1 from public.item_value_history h where h.organization_id = p_org and h.changed_by = p.id))
$$;

revoke all on function app.calendar_year_of(date), app.item_locked(uuid, date), app.item_details(public.program_items),
  app.item_for_change(uuid, integer), app.check_item_links(uuid, uuid, uuid, uuid, uuid),
  app.put_item_value(public.program_items, uuid, numeric, boolean, text, integer) from public, anon, authenticated;
revoke all on function public.add_program_item(uuid, text, date, text, text, uuid, text, uuid) from public, anon;
grant execute on function public.add_program_item(uuid, text, date, text, text, uuid, text, uuid) to authenticated;
revoke all on function public.find_program_item(uuid, date, text) from public, anon;
grant execute on function public.find_program_item(uuid, date, text) to authenticated;
revoke all on function public.update_program_item(uuid, integer, date, text, text, uuid, text, uuid, boolean, text) from public, anon;
grant execute on function public.update_program_item(uuid, integer, date, text, text, uuid, text, uuid, boolean, text) to authenticated;
revoke all on function public.set_program_item_cancelled(uuid, boolean, integer) from public, anon;
grant execute on function public.set_program_item_cancelled(uuid, boolean, integer) to authenticated;
revoke all on function public.remove_program_item(uuid, text, integer) from public, anon;
grant execute on function public.remove_program_item(uuid, text, integer) to authenticated;
revoke all on function public.save_item_value(uuid, uuid, numeric, boolean, text, integer) from public, anon;
grant execute on function public.save_item_value(uuid, uuid, numeric, boolean, text, integer) to authenticated;
revoke all on function public.add_production(uuid, text) from public, anon;
grant execute on function public.add_production(uuid, text) to authenticated;
revoke all on function public.rename_production(uuid, text) from public, anon;
grant execute on function public.rename_production(uuid, text) to authenticated;
revoke all on function public.remove_production(uuid, text) from public, anon;
grant execute on function public.remove_production(uuid, text) to authenticated;
revoke all on function public.program_item_locked(uuid) from public, anon;
grant execute on function public.program_item_locked(uuid) to authenticated;
