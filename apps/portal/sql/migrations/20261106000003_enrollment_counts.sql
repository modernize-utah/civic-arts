-- Task 2.4b (approved 2026-11-06, docs/task-2-4b-criteria.md): enrollment counts.
-- Counts from the Program Participant Enrollment form, per organization and calendar year: total enrolled,
-- by age range, ZIP code, role, how they heard, and West Jordan residency. Counts only: no table holds a
-- name, email, phone, address, free text from the form, or one row per person. Age range and ZIP are
-- separate breakdowns, never crossed. Each count saves like Task 2.3 (row version, missing is not zero,
-- history, the calendar-year report locks it). An administrator can replace a year's counts in one step
-- with counts made on their own device from the website export; the file itself never reaches the server,
-- only its fingerprint, so the same file cannot be used twice. Writes go through the functions below.

-- 1. Catalog (decision 7) ------------------------------------------------------------------------

-- Enrollment counts have their own screen, so they get their own frequency; save_report_value keeps
-- refusing them (it takes per_period and monthly only).
alter table public.metrics drop constraint metrics_frequency_check;
alter table public.metrics add constraint metrics_frequency_check
  check (frequency in ('per_event', 'per_rehearsal', 'monthly', 'per_period', 'enrollment'));

insert into public.metrics (name, area, reported_by, source, frequency, status) values
  ('Participants enrolled', 'participation', 'each_ao', 'Participant enrollment form', 'enrollment', 'confirmed'),
  ('Enrolled participants by age range', 'participation', 'each_ao', 'Participant enrollment form', 'enrollment', 'confirmed'),
  ('Enrolled participants by ZIP code', 'participation', 'each_ao', 'Participant enrollment form', 'enrollment', 'confirmed'),
  ('Enrolled participants by role', 'participation', 'each_ao', 'Participant enrollment form', 'enrollment', 'confirmed'),
  ('Enrolled participants by how they heard', 'participation', 'each_ao', 'Participant enrollment form', 'enrollment', 'confirmed'),
  ('Enrolled participants who live in West Jordan', 'participation', 'each_ao', 'Participant enrollment form', 'enrollment', 'confirmed'),
  ('Enrolled participants from other communities', 'participation', 'each_ao', 'Participant enrollment form', 'enrollment', 'confirmed');

insert into public.metric_versions (metric_id, definition, unit, calculated, formula, period_type)
select m.id, v.definition, 'count', false, null, 'calendar_year'
from (values
  ('Participants enrolled', 'People enrolled in the organization''s programs for the calendar year through the Program Participant Enrollment form, each person counted once. A count only.'),
  ('Enrolled participants by age range', 'Enrolled participants in each age range on the form (Under 13, 13 to 17, 18 to 24, 25 to 34, 35 to 54, 55 to 64, 65 and over). Never crossed with ZIP code. A count only.'),
  ('Enrolled participants by ZIP code', 'Enrolled participants by the ZIP code they gave on the form. Never crossed with age range. A count only.'),
  ('Enrolled participants by role', 'Enrolled participants who chose each role on the form. People may choose several, so these can add up to more than the total. A count only.'),
  ('Enrolled participants by how they heard', 'Enrolled participants who chose each answer to "How did you hear about your program or CASWJ?". People may choose several or none. A count only.'),
  ('Enrolled participants who live in West Jordan', 'Enrolled participants who marked "I am a resident of West Jordan City" on the form. A count only.'),
  ('Enrolled participants from other communities', 'Enrolled participants who did not mark "I am a resident of West Jordan City" on the form. A count only.')
) as v(name, definition)
join public.metrics m on m.name = v.name;

-- Which metric is which breakdown, by id, so renaming a metric is safe.
create table app.enrollment_metrics (
  role text primary key,
  metric_id uuid not null unique references public.metrics (id)
);
insert into app.enrollment_metrics (role, metric_id)
select r.role, m.id
from (values
  ('total', 'Participants enrolled'),
  ('age_range', 'Enrolled participants by age range'),
  ('zip', 'Enrolled participants by ZIP code'),
  ('role', 'Enrolled participants by role'),
  ('heard', 'Enrolled participants by how they heard'),
  ('west_jordan', 'Enrolled participants who live in West Jordan'),
  ('other_residents', 'Enrolled participants from other communities')
) as r(role, name)
join public.metrics m on m.name = r.name;
revoke all on app.enrollment_metrics from public, anon, authenticated;

-- The form's fixed choices, as keys (labels live in the app).
create or replace function app.enrollment_category_ok(p_role text, p_category text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case p_role
    when 'total' then p_category = 'all'
    when 'west_jordan' then p_category = 'all'
    when 'other_residents' then p_category = 'all'
    when 'age_range' then p_category in ('under_13', '13_17', '18_24', '25_34', '35_54', '55_64', '65_over')
    when 'role' then p_category in ('musician', 'actor', 'visual_artist', 'writer', 'crew_tech', 'director_leader',
                                    'volunteer', 'other')
    when 'heard' then p_category in ('friend_family', 'another_participant', 'social_media', 'caswj_website',
                                     'caswj_event', 'audition_rehearsal', 'school', 'other')
    when 'zip' then p_category ~ '^[0-9]{5}$' or p_category = 'not_valid'
    else false
  end
$$;

-- 2. Tables ------------------------------------------------------------------------------------

-- Each administrator CSV count: who, when, how many rows, and the file's fingerprint (never the file).
create table public.enrollment_imports (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  period_id uuid not null references public.reporting_periods (id),
  fingerprint text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  rows_counted integer not null check (rows_counted >= 0),
  rows_skipped integer not null check (rows_skipped >= 0),
  created_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  unique (organization_id, period_id, fingerprint)
);

-- One count per organization, calendar year, breakdown metric, and category. Null means not entered.
create table public.enrollment_counts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  period_id uuid not null references public.reporting_periods (id),
  metric_id uuid not null references public.metrics (id),
  category text not null check (length(category) <= 40),
  metric_version_id uuid not null references public.metric_versions (id),
  value numeric check (value is null or (value >= 0 and value = trunc(value))),
  is_estimate boolean not null default false,
  note text check (note is null or length(note) <= 500),
  row_version integer not null default 1,
  created_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  updated_by uuid not null references public.people (id),
  updated_at timestamptz not null default now(),
  unique (organization_id, period_id, metric_id, category)
);
create index enrollment_counts_org_period_idx on public.enrollment_counts (organization_id, period_id);

create table public.enrollment_count_history (
  id uuid primary key default gen_random_uuid(),
  count_id uuid not null references public.enrollment_counts (id),
  organization_id uuid not null references public.organizations (id),
  row_version integer not null,
  metric_version_id uuid not null references public.metric_versions (id),
  value numeric,
  is_estimate boolean not null,
  note text,
  -- typed by a person, or from an administrator's CSV count (import_id).
  source text not null check (source in ('typed', 'csv')),
  import_id uuid references public.enrollment_imports (id),
  changed_by uuid not null references public.people (id),
  changed_at timestamptz not null default now(),
  unique (count_id, row_version)
);

create trigger enrollment_imports_audit after insert or update or delete on public.enrollment_imports
  for each row execute function app.audit_row();
create trigger enrollment_counts_audit after insert or update or delete on public.enrollment_counts
  for each row execute function app.audit_row();
create trigger enrollment_count_history_audit after insert or update or delete on public.enrollment_count_history
  for each row execute function app.audit_row();

revoke all on public.enrollment_imports, public.enrollment_counts, public.enrollment_count_history from anon;
revoke insert, update, delete, truncate on public.enrollment_imports, public.enrollment_counts,
  public.enrollment_count_history from authenticated;

alter table public.enrollment_imports enable row level security;
alter table public.enrollment_counts enable row level security;
alter table public.enrollment_count_history enable row level security;

create policy enrollment_imports_read on public.enrollment_imports for select to authenticated
  using (app.can_see_reports(organization_id));
create policy enrollment_counts_read on public.enrollment_counts for select to authenticated
  using (app.can_see_reports(organization_id));
create policy enrollment_count_history_read on public.enrollment_count_history for select to authenticated
  using (app.can_see_reports(organization_id));

-- 3. Helpers -----------------------------------------------------------------------------------

-- Checks shared by typing and replacing: who, organization, a calendar-year period, not archived, not locked.
create or replace function app.enrollment_period_check(p_org uuid, p_period uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  per public.reporting_periods;
begin
  if app.current_person_id() is null or not app.can_enter_reports(p_org) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform 1 from public.organizations where id = p_org and active;
  if not found then raise exception 'inactive_org' using errcode = 'P0001'; end if;
  select * into per from public.reporting_periods where id = p_period;
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
  -- Decision 1: enrollment counts belong to the calendar year.
  if per.kind <> 'calendar_year' then raise exception 'enrollment_calendar_year' using errcode = 'P0001'; end if;
  if per.archived_at is not null then raise exception 'period_archived' using errcode = 'P0001'; end if;
  if per.organization_id is not null and per.organization_id <> p_org then
    raise exception 'period_org' using errcode = 'P0001';
  end if;
  perform 1 from public.report_submissions s where s.organization_id = p_org and s.period_id = p_period and s.locked;
  if found then raise exception 'report_locked' using errcode = 'P0001'; end if;
end;
$$;

-- The version of a breakdown metric in effect for the period (newest started on or before its start).
create or replace function app.enrollment_version(p_metric uuid, p_period uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select v.id from public.metric_versions v, public.reporting_periods p
  where v.metric_id = p_metric and p.id = p_period
    and coalesce(v.effective_on, '-infinity'::date) <= p.starts_on
  order by v.version desc limit 1
$$;

-- Criterion 5: age ranges, ZIP codes, and West Jordan plus other residents each add up to no more than the
-- total, each only when the total and at least one part are entered.
create or replace function app.check_enrollment_sums(p_org uuid, p_period uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  t numeric; age numeric; zip numeric; res numeric;
begin
  select
    max(c.value) filter (where m.role = 'total'),
    sum(c.value) filter (where m.role = 'age_range'),
    sum(c.value) filter (where m.role = 'zip'),
    sum(c.value) filter (where m.role in ('west_jordan', 'other_residents'))
  into t, age, zip, res
  from public.enrollment_counts c join app.enrollment_metrics m on m.metric_id = c.metric_id
  where c.organization_id = p_org and c.period_id = p_period;
  if t is null then return; end if;
  if age is not null and age > t then raise exception 'age_over_total' using errcode = 'P0001'; end if;
  if zip is not null and zip > t then raise exception 'zip_over_total' using errcode = 'P0001'; end if;
  if res is not null and res > t then raise exception 'residency_over_total' using errcode = 'P0001'; end if;
end;
$$;

-- 4. Functions people call ----------------------------------------------------------------------

-- One count, typed. p_expected is the row version the screen last saw (0 when it saw none).
-- Refusals (P0001): report_conflict, report_locked, period_archived, period_org, inactive_org,
-- enrollment_calendar_year, enrollment_category, metric_not_entered, value_whole_number, value_negative,
-- note_too_long, age_over_total, zip_over_total, residency_over_total. 42501: not_allowed.
create or replace function public.save_enrollment_count(
  p_org uuid, p_period uuid, p_metric uuid, p_category text,
  p_value numeric, p_estimate boolean, p_note text, p_expected integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  r text;
  ver uuid;
  cur public.enrollment_counts;
  n text := nullif(btrim(coalesce(p_note, '')), '');
begin
  perform app.enrollment_period_check(p_org, p_period);
  select role into r from app.enrollment_metrics where metric_id = p_metric;
  if not found then raise exception 'metric_not_entered' using errcode = 'P0001'; end if;
  if not app.enrollment_category_ok(r, p_category) then raise exception 'enrollment_category' using errcode = 'P0001'; end if;
  ver := app.enrollment_version(p_metric, p_period);
  if ver is null then raise exception 'metric_not_entered' using errcode = 'P0001'; end if;
  if p_value is not null then
    if p_value < 0 then raise exception 'value_negative' using errcode = 'P0001'; end if;
    if p_value <> trunc(p_value) then raise exception 'value_whole_number' using errcode = 'P0001'; end if;
  end if;
  if length(n) > 500 then raise exception 'note_too_long' using errcode = 'P0001'; end if;

  select * into cur from public.enrollment_counts c
  where c.organization_id = p_org and c.period_id = p_period and c.metric_id = p_metric and c.category = p_category
  for update;
  if not found then
    if coalesce(p_expected, 0) <> 0 then raise exception 'report_conflict' using errcode = 'P0001'; end if;
    begin
      insert into public.enrollment_counts (organization_id, period_id, metric_id, category, metric_version_id,
                                            value, is_estimate, note, created_by, updated_by)
      values (p_org, p_period, p_metric, p_category, ver, p_value, coalesce(p_estimate, false), n, me, me)
      returning * into cur;
    exception when unique_violation then
      raise exception 'report_conflict' using errcode = 'P0001';
    end;
  else
    if coalesce(p_expected, 0) <> cur.row_version then raise exception 'report_conflict' using errcode = 'P0001'; end if;
    update public.enrollment_counts
    set metric_version_id = ver, value = p_value, is_estimate = coalesce(p_estimate, false), note = n,
        row_version = cur.row_version + 1, updated_by = me, updated_at = now()
    where id = cur.id
    returning * into cur;
  end if;

  insert into public.enrollment_count_history (count_id, organization_id, row_version, metric_version_id, value,
                                               is_estimate, note, source, changed_by, changed_at)
  values (cur.id, cur.organization_id, cur.row_version, cur.metric_version_id, cur.value, cur.is_estimate, cur.note,
          'typed', me, cur.updated_at);

  perform app.check_enrollment_sums(p_org, p_period);
  return jsonb_build_object('row_version', cur.row_version, 'updated_at', cur.updated_at, 'value', cur.value,
                            'is_estimate', cur.is_estimate, 'note', cur.note);
end;
$$;

-- Criteria 6 and 7, decision 6: an administrator replaces the year's counts with counts made from the
-- website export on their own device. p_counts is a list of {"role", "category", "value"}; every count of
-- the year not in the list becomes 0, since the export is the full list. Earlier counts stay in history.
-- Refusals as save_enrollment_count, plus enrollment_file_used (the same file for the same organization
-- and year), enrollment_counts_bad. 42501: not_allowed (not an administrator). Returns the import id.
create or replace function public.replace_enrollment_counts(
  p_org uuid, p_period uuid, p_fingerprint text, p_rows_counted integer, p_rows_skipped integer, p_counts jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  imp uuid;
  c record;
  cur public.enrollment_counts;
  ver uuid;
  touched uuid[] := '{}';
begin
  if me is null or not app.is_system_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  perform app.enrollment_period_check(p_org, p_period);
  if p_counts is null or jsonb_typeof(p_counts) <> 'array' or p_rows_counted is null or p_rows_counted < 0
     or p_rows_skipped is null or p_rows_skipped < 0 or p_fingerprint !~ '^[0-9a-f]{64}$' then
    raise exception 'enrollment_counts_bad' using errcode = 'P0001';
  end if;

  begin
    insert into public.enrollment_imports (organization_id, period_id, fingerprint, rows_counted, rows_skipped, created_by)
    values (p_org, p_period, p_fingerprint, p_rows_counted, p_rows_skipped, me)
    returning id into imp;
  exception when unique_violation then
    raise exception 'enrollment_file_used' using errcode = 'P0001';
  end;

  for c in
    select x.role, x.category, x.value, m.metric_id
    from jsonb_to_recordset(p_counts) as x(role text, category text, value numeric)
    left join app.enrollment_metrics m on m.role = x.role
  loop
    if c.metric_id is null or not app.enrollment_category_ok(c.role, c.category)
       or c.value is null or c.value < 0 or c.value <> trunc(c.value) then
      raise exception 'enrollment_counts_bad' using errcode = 'P0001';
    end if;
    ver := app.enrollment_version(c.metric_id, p_period);
    select * into cur from public.enrollment_counts e
    where e.organization_id = p_org and e.period_id = p_period and e.metric_id = c.metric_id and e.category = c.category
    for update;
    if not found then
      insert into public.enrollment_counts (organization_id, period_id, metric_id, category, metric_version_id,
                                            value, created_by, updated_by)
      values (p_org, p_period, c.metric_id, c.category, ver, c.value, me, me)
      returning * into cur;
    elsif cur.id = any (touched) then
      raise exception 'enrollment_counts_bad' using errcode = 'P0001';
    else
      update public.enrollment_counts
      set metric_version_id = ver, value = c.value, is_estimate = false, note = null,
          row_version = cur.row_version + 1, updated_by = me, updated_at = now()
      where id = cur.id
      returning * into cur;
    end if;
    touched := touched || cur.id;
    insert into public.enrollment_count_history (count_id, organization_id, row_version, metric_version_id, value,
                                                 is_estimate, note, source, import_id, changed_by, changed_at)
    values (cur.id, p_org, cur.row_version, cur.metric_version_id, cur.value, false, null, 'csv', imp, me, cur.updated_at);
  end loop;

  -- Counts of the year that the file does not mention are now zero (for example a ZIP nobody gave this time).
  for cur in
    update public.enrollment_counts e
    set value = 0, is_estimate = false, note = null, row_version = e.row_version + 1, updated_by = me, updated_at = now()
    where e.organization_id = p_org and e.period_id = p_period and not (e.id = any (touched))
      and e.value is distinct from 0
    returning e.*
  loop
    insert into public.enrollment_count_history (count_id, organization_id, row_version, metric_version_id, value,
                                                 is_estimate, note, source, import_id, changed_by, changed_at)
    values (cur.id, p_org, cur.row_version, cur.metric_version_id, 0, false, null, 'csv', imp, me, cur.updated_at);
  end loop;

  perform app.check_enrollment_sums(p_org, p_period);
  return imp;
end;
$$;

-- Names for "Changed by", now including the people who changed enrollment counts.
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
      or exists (select 1 from public.item_value_history h where h.organization_id = p_org and h.changed_by = p.id)
      or exists (select 1 from public.enrollment_count_history h where h.organization_id = p_org and h.changed_by = p.id)
      or exists (select 1 from public.enrollment_imports i where i.organization_id = p_org and i.created_by = p.id))
$$;

revoke all on function app.enrollment_category_ok(text, text), app.enrollment_period_check(uuid, uuid),
  app.enrollment_version(uuid, uuid), app.check_enrollment_sums(uuid, uuid) from public, anon, authenticated;
revoke all on function public.save_enrollment_count(uuid, uuid, uuid, text, numeric, boolean, text, integer) from public, anon;
grant execute on function public.save_enrollment_count(uuid, uuid, uuid, text, numeric, boolean, text, integer) to authenticated;
revoke all on function public.replace_enrollment_counts(uuid, uuid, text, integer, integer, jsonb) from public, anon;
grant execute on function public.replace_enrollment_counts(uuid, uuid, text, integer, integer, jsonb) to authenticated;
