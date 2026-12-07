-- Task 2.5 (approved 2026-11-06, docs/task-2-5-criteria.md): goals and comparisons.
-- 1. Each metric says how its number gets into the portal (decision 16), so a metric an administrator adds
--    later and sets to "People type it in" appears on the Reporting page without a code change.
-- 2. Nine per-period totals added up from events (decision 3) and two yearly website figures (decision 4).
-- 3. Goals per organization, period, and metric, set by AO leaders and administrators (reports.submit),
--    with autosave, conflict check, history, and the report's lock (decision 1, criteria 9 to 14).
-- 4. item_totals: per-period counts and sums from events and rehearsals, for anyone who may see the
--    organization's numbers (criteria 2 to 6). Comparisons are worked out on the page from these.
-- No seed data and no role changes.

-- 1. How the number gets into the portal -------------------------------------------------------

alter table public.metrics add column entry text not null default 'calculated'
  check (entry in ('typed', 'import', 'events', 'calculated'));

update public.metrics m set entry = case
  when m.name in ('Participants who live in West Jordan', 'Participants from other communities', 'CASWJ funding request',
                  'Website site visits', 'Website unique visitors') then 'typed'
  when m.frequency in ('per_event', 'per_rehearsal', 'enrollment') then 'events'
  when m.name in ('Activities', 'Rehearsals held', 'Fully free activities', 'Uses of each named venue',
                  'Days of activity at a location') then 'events'
  when m.name in ('Volunteer hours', 'Total earned income', 'Total public support', 'Total private support',
                  'Total operating expenses', 'In-kind donations') then 'import'
  else 'calculated'
end;

-- Only per-period and monthly numbers can be typed on the Reporting page.
alter table public.metrics add constraint metrics_entry_frequency
  check (entry <> 'typed' or frequency in ('per_period', 'monthly'));

-- add_metric now asks how the number gets in.
drop function public.add_metric(text, text, text, text, text, text, text, text, boolean, text, text);
create or replace function public.add_metric(
  p_name text, p_area text, p_reported_by text, p_source text, p_frequency text, p_status text,
  p_definition text, p_unit text, p_calculated boolean, p_formula text, p_period_type text, p_entry text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  mid uuid;
begin
  insert into public.metrics (name, area, reported_by, source, frequency, status, entry, created_by)
  values (btrim(p_name), p_area, p_reported_by, nullif(btrim(p_source), ''), p_frequency, p_status, p_entry,
          app.current_person_id())
  returning id into mid;
  insert into public.metric_versions (metric_id, definition, unit, calculated, formula, period_type, created_by)
  values (mid, btrim(p_definition), p_unit, p_calculated, nullif(btrim(p_formula), ''), p_period_type, app.current_person_id());
  return mid;
end;
$$;
revoke all on function public.add_metric(text, text, text, text, text, text, text, text, boolean, text, text, text) from public, anon;
grant execute on function public.add_metric(text, text, text, text, text, text, text, text, boolean, text, text, text) to authenticated;

-- 2. New catalog metrics (decisions 3 and 4) -----------------------------------------------------

insert into public.metrics (name, area, reported_by, source, frequency, status, entry) values
  ('Attendance, period total', 'attendance', 'each_ao', 'Events list (Task 2.4)', 'per_period', 'confirmed', 'events'),
  ('West Jordan residents at events, period total', 'attendance', 'each_ao', 'Events list (Task 2.4)', 'per_period', 'confirmed', 'events'),
  ('Non-West Jordan residents at events, period total', 'attendance', 'each_ao', 'Events list (Task 2.4)', 'per_period', 'confirmed', 'events'),
  ('Residency unknown at events, period total', 'attendance', 'each_ao', 'Events list (Task 2.4)', 'per_period', 'confirmed', 'events'),
  ('Free or discounted tickets used, period total', 'attendance', 'each_ao', 'Events list (Task 2.4)', 'per_period', 'confirmed', 'events'),
  ('Tickets sold, period total', 'attendance', 'each_ao', 'Events list (Task 2.4)', 'per_period', 'confirmed', 'events'),
  ('Complimentary tickets, period total', 'attendance', 'each_ao', 'Events list (Task 2.4)', 'per_period', 'confirmed', 'events'),
  ('Tickets issued, period total', 'attendance', 'each_ao', 'Events list (Task 2.4)', 'per_period', 'confirmed', 'events'),
  ('Tickets checked in, period total', 'attendance', 'each_ao', 'Events list (Task 2.4)', 'per_period', 'confirmed', 'events'),
  ('Website site visits, yearly', 'website', 'caswj', 'Calculated from the monthly Wix figures', 'per_period', 'confirmed', 'calculated'),
  ('Website unique visitors, yearly', 'website', 'caswj', 'Wix reports (yearly)', 'per_period', 'confirmed', 'typed');

insert into public.metric_versions (metric_id, definition, unit, calculated, formula, period_type)
select m.id, v.definition, 'count', v.calculated, v.formula, 'calendar_year'
from (values
  ('Attendance, period total',
   'Everyone counted at the period''s activities, added up from each event''s attendance. Auditions and cancelled or removed events are not included. Not the same as tickets sold.',
   true, 'Sum of Attendance per event over the period''s activities; events without it entered are listed as not entered.'),
  ('West Jordan residents at events, period total',
   'Attendees who live in West Jordan, added up over the period''s activities.',
   true, 'Sum of West Jordan residents at the event over the period''s activities.'),
  ('Non-West Jordan residents at events, period total',
   'Attendees who live outside West Jordan, added up over the period''s activities.',
   true, 'Sum of Non-West Jordan residents at the event over the period''s activities.'),
  ('Residency unknown at events, period total',
   'Attendees whose city of residence is not known, added up over the period''s activities. Never guessed.',
   true, 'Sum of Residency unknown at the event over the period''s activities (events with attendance and both residency counts entered).'),
  ('Free or discounted tickets used, period total',
   'People who actually used a free or discounted ticket, added up over the period''s activities.',
   true, 'Sum of Free or discounted tickets used over the period''s activities.'),
  ('Tickets sold, period total',
   'Tickets paid for at any price, added up over the period''s activities. Not attendance.',
   true, 'Sum of Tickets sold over the period''s activities.'),
  ('Complimentary tickets, period total',
   'Tickets given at no charge, Insider seats included, added up over the period''s activities.',
   true, 'Sum of Complimentary tickets over the period''s activities.'),
  ('Tickets issued, period total',
   'Every ticket created, paid or complimentary, added up over the period''s activities.',
   true, 'Sum of Tickets issued (sold plus complimentary) over the period''s activities with both entered.'),
  ('Tickets checked in, period total',
   'Tickets scanned or marked at the door, added up over the period''s activities. Not attendance.',
   true, 'Sum of Tickets checked in over the period''s activities.'),
  ('Website site visits, yearly',
   'Visits to wjarts.org in the calendar year: the twelve monthly figures added up.',
   true, 'Sum of Website site visits for January to December; incomplete while any month is not entered.'),
  ('Website unique visitors, yearly',
   'Unique visitors to wjarts.org in the calendar year, typed from Wix''s yearly report. Not added up from months, since the same visitor comes back in different months.',
   false, null)
) as v(name, definition, calculated, formula)
join public.metrics m on m.name = v.name;

-- Which total plays which part, by id, so renaming a metric is safe (as app.item_metrics in Task 2.4).
create table app.total_metrics (
  role text primary key,
  metric_id uuid not null references public.metrics (id)
);
insert into app.total_metrics (role, metric_id)
select r.role, m.id
from (values
  ('activities', 'Activities'),
  ('free_activities', 'Fully free activities'),
  ('rehearsals', 'Rehearsals held'),
  ('attendance', 'Attendance, period total'),
  ('west_jordan', 'West Jordan residents at events, period total'),
  ('other_residents', 'Non-West Jordan residents at events, period total'),
  ('unknown', 'Residency unknown at events, period total'),
  ('free_used', 'Free or discounted tickets used, period total'),
  ('sold', 'Tickets sold, period total'),
  ('complimentary', 'Complimentary tickets, period total'),
  ('issued', 'Tickets issued, period total'),
  ('checked_in', 'Tickets checked in, period total'),
  ('site_visits_year', 'Website site visits, yearly')
) as r(role, name)
join public.metrics m on m.name = r.name;
revoke all on app.total_metrics from public, anon, authenticated;

-- 3. Typing only "People type it in" metrics ------------------------------------------------------

create or replace function public.save_report_value(
  p_org uuid, p_period uuid, p_metric uuid, p_month smallint,
  p_value numeric, p_estimate boolean, p_note text, p_expected integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  per public.reporting_periods;
  org public.organizations;
  met public.metrics;
  ver public.metric_versions;
  cur public.report_values;
  m smallint := coalesce(p_month, 0);
  n text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if me is null or not app.can_enter_reports(p_org) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  select * into org from public.organizations where id = p_org and active;
  if not found then raise exception 'inactive_org' using errcode = 'P0001'; end if;
  select * into per from public.reporting_periods where id = p_period;
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
  if per.archived_at is not null then raise exception 'period_archived' using errcode = 'P0001'; end if;
  if per.organization_id is not null and per.organization_id <> p_org then
    raise exception 'period_org' using errcode = 'P0001';
  end if;

  -- Locked once submitted.
  perform 1 from public.report_submissions s where s.organization_id = p_org and s.period_id = p_period and s.locked;
  if found then raise exception 'report_locked' using errcode = 'P0001'; end if;

  select * into met from public.metrics where id = p_metric;
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
  if met.retired_at is not null then raise exception 'metric_retired' using errcode = 'P0001'; end if;
  if (met.reported_by = 'caswj') <> (org.kind = 'society') then
    raise exception 'metric_reported_by' using errcode = 'P0001';
  end if;
  -- Task 2.5 decision 16: only metrics set to "People type it in" are typed on the Reporting page.
  if met.entry <> 'typed' then raise exception 'metric_not_entered' using errcode = 'P0001'; end if;
  if met.frequency not in ('per_period', 'monthly') then
    raise exception 'metric_not_entered' using errcode = 'P0001';
  end if;
  if met.frequency = 'monthly' and m = 0 then raise exception 'month_required' using errcode = 'P0001'; end if;
  if met.frequency <> 'monthly' and m <> 0 then raise exception 'month_not_allowed' using errcode = 'P0001'; end if;

  -- The version in effect: the newest one that started on or before the period's start.
  select * into ver from public.metric_versions v
  where v.metric_id = p_metric and coalesce(v.effective_on, '-infinity'::date) <= per.starts_on
  order by v.version desc limit 1;
  if not found then raise exception 'metric_not_entered' using errcode = 'P0001'; end if;
  if ver.calculated or ver.unit = 'status' then raise exception 'metric_not_entered' using errcode = 'P0001'; end if;
  if ver.period_type <> 'any' and ver.period_type <> per.kind then
    raise exception 'metric_period_type' using errcode = 'P0001';
  end if;
  if met.frequency = 'monthly' and per.kind <> 'calendar_year' then
    raise exception 'metric_period_type' using errcode = 'P0001';
  end if;

  -- Unit rules. Null means not entered and is always allowed.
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

  select * into cur from public.report_values r
  where r.organization_id = p_org and r.period_id = p_period and r.metric_id = p_metric and r.month = m
  for update;

  if not found then
    if coalesce(p_expected, 0) <> 0 then raise exception 'report_conflict' using errcode = 'P0001'; end if;
    begin
      insert into public.report_values (organization_id, period_id, metric_id, month, metric_version_id,
                                        value, is_estimate, note, created_by, updated_by)
      values (p_org, p_period, p_metric, m, ver.id, p_value, coalesce(p_estimate, false), n, me, me)
      returning * into cur;
    exception when unique_violation then
      -- Someone else saved the first number at the same moment.
      raise exception 'report_conflict' using errcode = 'P0001';
    end;
  else
    if coalesce(p_expected, 0) <> cur.row_version then
      raise exception 'report_conflict' using errcode = 'P0001';
    end if;
    update public.report_values
    set metric_version_id = ver.id, value = p_value, is_estimate = coalesce(p_estimate, false), note = n,
        row_version = cur.row_version + 1, updated_by = me, updated_at = now()
    where id = cur.id
    returning * into cur;
  end if;

  insert into public.report_value_history (value_id, organization_id, row_version, metric_version_id,
                                           value, is_estimate, note, changed_by, changed_at)
  values (cur.id, cur.organization_id, cur.row_version, cur.metric_version_id,
          cur.value, cur.is_estimate, cur.note, me, cur.updated_at);

  return jsonb_build_object('id', cur.id, 'row_version', cur.row_version, 'value', cur.value,
                            'is_estimate', cur.is_estimate, 'note', cur.note, 'updated_at', cur.updated_at,
                            'metric_version_id', cur.metric_version_id);
end;
$$;

-- 4. Goals ---------------------------------------------------------------------------------------

-- One goal per organization, period, and metric. A null target means no goal (not zero).
create table public.report_goals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  period_id uuid not null references public.reporting_periods (id),
  metric_id uuid not null references public.metrics (id),
  -- The meaning in effect for the period when the goal was saved.
  metric_version_id uuid not null references public.metric_versions (id),
  target numeric,
  -- False: "At least" (more is better). True: "At most" (less is better).
  at_most boolean not null default false,
  note text check (note is null or length(note) <= 500),
  row_version integer not null default 1,
  created_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  updated_by uuid not null references public.people (id),
  updated_at timestamptz not null default now(),
  unique (organization_id, period_id, metric_id)
);
create index report_goals_org_period_idx on public.report_goals (organization_id, period_id);

create table public.report_goal_history (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.report_goals (id),
  organization_id uuid not null references public.organizations (id),
  row_version integer not null,
  metric_version_id uuid not null references public.metric_versions (id),
  target numeric,
  at_most boolean not null,
  note text,
  changed_by uuid not null references public.people (id),
  changed_at timestamptz not null default now(),
  unique (goal_id, row_version)
);

create trigger report_goals_audit after insert or update or delete on public.report_goals
  for each row execute function app.audit_row();
create trigger report_goal_history_audit after insert or update or delete on public.report_goal_history
  for each row execute function app.audit_row();

revoke all on public.report_goals, public.report_goal_history from anon;
revoke insert, update, delete, truncate on public.report_goals, public.report_goal_history from authenticated;
alter table public.report_goals enable row level security;
alter table public.report_goal_history enable row level security;
create policy report_goals_read on public.report_goals for select to authenticated
  using (app.can_see_reports(organization_id));
create policy report_goal_history_read on public.report_goal_history for select to authenticated
  using (app.can_see_reports(organization_id));

-- Refusals (P0001): report_conflict, report_locked, period_archived, period_org, inactive_org, goal_not_allowed,
-- metric_retired, metric_reported_by, metric_period_type, value_whole_number, value_negative, value_decimals,
-- value_percent, note_too_long. 42501: not_allowed.
create or replace function public.save_report_goal(
  p_org uuid, p_period uuid, p_metric uuid, p_target numeric, p_at_most boolean, p_note text, p_expected integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  per public.reporting_periods;
  org public.organizations;
  met public.metrics;
  ver public.metric_versions;
  cur public.report_goals;
  n text := nullif(btrim(coalesce(p_note, '')), '');
begin
  -- Decision 1: the people who submit an organization's numbers set its goals.
  if me is null or not app.can_submit_reports(p_org) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select * into org from public.organizations where id = p_org and active;
  if not found then raise exception 'inactive_org' using errcode = 'P0001'; end if;
  select * into per from public.reporting_periods where id = p_period;
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
  if per.archived_at is not null then raise exception 'period_archived' using errcode = 'P0001'; end if;
  if per.organization_id is not null and per.organization_id <> p_org then
    raise exception 'period_org' using errcode = 'P0001';
  end if;
  perform 1 from public.report_submissions s where s.organization_id = p_org and s.period_id = p_period and s.locked;
  if found then raise exception 'report_locked' using errcode = 'P0001'; end if;

  -- Decision 4: confirmed per-period metrics with a number unit, for periods of the metric's type.
  select * into met from public.metrics where id = p_metric;
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
  if met.retired_at is not null then raise exception 'metric_retired' using errcode = 'P0001'; end if;
  if met.status <> 'confirmed' or met.frequency <> 'per_period' then
    raise exception 'goal_not_allowed' using errcode = 'P0001';
  end if;
  if (met.reported_by = 'caswj') <> (org.kind = 'society') then
    raise exception 'metric_reported_by' using errcode = 'P0001';
  end if;
  select * into ver from public.metric_versions v
  where v.metric_id = p_metric and coalesce(v.effective_on, '-infinity'::date) <= per.starts_on
  order by v.version desc limit 1;
  if not found then raise exception 'goal_not_allowed' using errcode = 'P0001'; end if;
  if ver.unit not in ('count', 'dollars', 'hours', 'percent') then
    raise exception 'goal_not_allowed' using errcode = 'P0001';
  end if;
  if ver.period_type <> 'any' and ver.period_type <> per.kind then
    raise exception 'metric_period_type' using errcode = 'P0001';
  end if;

  if p_target is not null then
    if p_target < 0 then raise exception 'value_negative' using errcode = 'P0001'; end if;
    if ver.unit = 'count' and p_target <> trunc(p_target) then
      raise exception 'value_whole_number' using errcode = 'P0001';
    end if;
    if ver.unit in ('dollars', 'hours', 'percent') and p_target <> round(p_target, 2) then
      raise exception 'value_decimals' using errcode = 'P0001';
    end if;
    if ver.unit = 'percent' and p_target > 100 then raise exception 'value_percent' using errcode = 'P0001'; end if;
  end if;
  if length(n) > 500 then raise exception 'note_too_long' using errcode = 'P0001'; end if;

  select * into cur from public.report_goals g
  where g.organization_id = p_org and g.period_id = p_period and g.metric_id = p_metric
  for update;

  if not found then
    if coalesce(p_expected, 0) <> 0 then raise exception 'report_conflict' using errcode = 'P0001'; end if;
    begin
      insert into public.report_goals (organization_id, period_id, metric_id, metric_version_id, target, at_most,
                                        note, created_by, updated_by)
      values (p_org, p_period, p_metric, ver.id, p_target, coalesce(p_at_most, false), n, me, me)
      returning * into cur;
    exception when unique_violation then
      raise exception 'report_conflict' using errcode = 'P0001';
    end;
  else
    if coalesce(p_expected, 0) <> cur.row_version then
      raise exception 'report_conflict' using errcode = 'P0001';
    end if;
    update public.report_goals
    set metric_version_id = ver.id, target = p_target, at_most = coalesce(p_at_most, false), note = n,
        row_version = cur.row_version + 1, updated_by = me, updated_at = now()
    where id = cur.id
    returning * into cur;
  end if;

  insert into public.report_goal_history (goal_id, organization_id, row_version, metric_version_id,
                                          target, at_most, note, changed_by, changed_at)
  values (cur.id, cur.organization_id, cur.row_version, cur.metric_version_id,
          cur.target, cur.at_most, cur.note, me, cur.updated_at);

  return jsonb_build_object('id', cur.id, 'row_version', cur.row_version, 'target', cur.target,
                            'at_most', cur.at_most, 'note', cur.note, 'updated_at', cur.updated_at,
                            'metric_version_id', cur.metric_version_id);
end;
$$;

revoke all on function public.save_report_goal(uuid, uuid, uuid, numeric, boolean, text, integer) from public, anon;
grant execute on function public.save_report_goal(uuid, uuid, uuid, numeric, boolean, text, integer) to authenticated;

-- 5. Totals from events and rehearsals -----------------------------------------------------------

-- For one organization and a span of dates (a period, or the "so far" part of one; criteria 2 to 6, 16).
-- Activities: events that are not auditions, not cancelled, and not removed. Rehearsals held: rehearsals
-- not cancelled and not removed. Each sum counts only activities where its number is entered, and says how
-- many were entered, missing, or estimated, so a gap is never read as zero.
create or replace function public.item_totals(p_org uuid, p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  if not app.can_see_reports(p_org) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_from is null or p_to is null or p_to < p_from then
    raise exception 'bad_dates' using errcode = 'P0001';
  end if;

  with items as (
    select i.* from public.program_items i
    where i.organization_id = p_org and i.removed_at is null and i.item_date between p_from and p_to
  ),
  acts as (
    select * from items where kind = 'event' and activity_type <> 'audition' and cancelled_at is null
  ),
  -- One row per activity with each count it has (null when not entered).
  vals as (
    select a.id, a.item_date,
      max(v.value) filter (where r.role = 'attendance') as attendance,
      bool_or(v.is_estimate) filter (where r.role = 'attendance' and v.value is not null) as attendance_est,
      max(v.value) filter (where r.role = 'west_jordan') as west_jordan,
      bool_or(v.is_estimate) filter (where r.role = 'west_jordan' and v.value is not null) as west_jordan_est,
      max(v.value) filter (where r.role = 'other_residents') as other_residents,
      bool_or(v.is_estimate) filter (where r.role = 'other_residents' and v.value is not null) as other_residents_est,
      max(v.value) filter (where r.role = 'free_used') as free_used,
      bool_or(v.is_estimate) filter (where r.role = 'free_used' and v.value is not null) as free_used_est,
      max(v.value) filter (where r.role = 'sold') as sold,
      bool_or(v.is_estimate) filter (where r.role = 'sold' and v.value is not null) as sold_est,
      max(v.value) filter (where r.role = 'complimentary') as complimentary,
      bool_or(v.is_estimate) filter (where r.role = 'complimentary' and v.value is not null) as complimentary_est,
      max(v.value) filter (where r.role = 'checked_in') as checked_in,
      bool_or(v.is_estimate) filter (where r.role = 'checked_in' and v.value is not null) as checked_in_est
    from acts a
    left join public.item_values v on v.item_id = a.id
    left join app.item_metrics r on r.metric_id = v.metric_id
    group by a.id, a.item_date
  ),
  per_act as (
    select id, item_date,
      attendance, coalesce(attendance_est, false) as attendance_est,
      west_jordan, coalesce(west_jordan_est, false) as west_jordan_est,
      other_residents, coalesce(other_residents_est, false) as other_residents_est,
      case when attendance is not null and west_jordan is not null and other_residents is not null
           then attendance - west_jordan - other_residents end as unknown,
      coalesce(attendance_est, false) or coalesce(west_jordan_est, false) or coalesce(other_residents_est, false) as unknown_est,
      free_used, coalesce(free_used_est, false) as free_used_est,
      sold, coalesce(sold_est, false) as sold_est,
      complimentary, coalesce(complimentary_est, false) as complimentary_est,
      case when sold is not null and complimentary is not null then sold + complimentary end as issued,
      coalesce(sold_est, false) or coalesce(complimentary_est, false) as issued_est,
      checked_in, coalesce(checked_in_est, false) as checked_in_est
    from vals
  ),
  sums as (
    select jsonb_object_agg(role, jsonb_build_object(
      'value', total, 'entered', entered, 'missing', (select count(*) from acts) - entered, 'estimates', estimates)) as j
    from (
      select 'attendance' as role, sum(attendance) as total, count(attendance) as entered,
             count(*) filter (where attendance is not null and attendance_est) as estimates from per_act
      union all select 'west_jordan', sum(west_jordan), count(west_jordan),
             count(*) filter (where west_jordan is not null and west_jordan_est) from per_act
      union all select 'other_residents', sum(other_residents), count(other_residents),
             count(*) filter (where other_residents is not null and other_residents_est) from per_act
      union all select 'unknown', sum(unknown), count(unknown),
             count(*) filter (where unknown is not null and unknown_est) from per_act
      union all select 'free_used', sum(free_used), count(free_used),
             count(*) filter (where free_used is not null and free_used_est) from per_act
      union all select 'sold', sum(sold), count(sold),
             count(*) filter (where sold is not null and sold_est) from per_act
      union all select 'complimentary', sum(complimentary), count(complimentary),
             count(*) filter (where complimentary is not null and complimentary_est) from per_act
      union all select 'issued', sum(issued), count(issued),
             count(*) filter (where issued is not null and issued_est) from per_act
      union all select 'checked_in', sum(checked_in), count(checked_in),
             count(*) filter (where checked_in is not null and checked_in_est) from per_act
    ) s
  ),
  months as (
    select coalesce(jsonb_agg(jsonb_build_object('month', m, 'attendance', total, 'events', n) order by m), '[]'::jsonb) as j
    from (
      select to_char(item_date, 'YYYY-MM') as m, sum(attendance) as total, count(*) as n
      from per_act group by 1
    ) x
  )
  select jsonb_build_object(
    'activities', (select count(*) from acts),
    'free_activities', (select count(*) from acts where is_free),
    'free_unknown', (select count(*) from acts where is_free is null),
    'rehearsals', (select count(*) from items where kind = 'rehearsal' and cancelled_at is null),
    'cancelled_events', (select count(*) from items where kind = 'event' and cancelled_at is not null),
    'cancelled_rehearsals', (select count(*) from items where kind = 'rehearsal' and cancelled_at is not null),
    'auditions', (select count(*) from items where kind = 'event' and activity_type = 'audition' and cancelled_at is null),
    'sums', (select j from sums),
    'months', (select j from months)
  ) into result;
  return result;
end;
$$;

revoke all on function public.item_totals(uuid, date, date) from public, anon;
grant execute on function public.item_totals(uuid, date, date) to authenticated;

-- 6. Names for "Changed by", now including the people who set goals --------------------------------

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
      or exists (select 1 from public.enrollment_imports i where i.organization_id = p_org and i.created_by = p.id)
      or exists (select 1 from public.report_goal_history h where h.organization_id = p_org and h.changed_by = p.id))
$$;
