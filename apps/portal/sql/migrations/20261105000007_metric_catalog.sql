-- Task 2.2 (approved 2026-11-05, docs/task-2-2-criteria.md): the metric catalog.
-- Definitions only: no numbers and no calculations. A metric's meaning (definition, unit, entered or
-- calculated, formula, period type) lives in numbered versions; numbers added later point at a version,
-- so they keep the definition they were entered under. Labels live on the metric itself.
-- Administrators change the catalog; everyone signed in reads it. Nothing is deleted.

-- 1. Tables -------------------------------------------------------------------------------------

create table public.metrics (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0 and length(name) <= 160),
  area text not null check (area in ('programs', 'attendance', 'participation', 'volunteers', 'finance',
                                     'locations', 'venues', 'compliance', 'website')),
  reported_by text not null check (reported_by in ('each_ao', 'caswj')),
  source text check (source is null or length(source) <= 300),
  frequency text not null check (frequency in ('per_event', 'per_rehearsal', 'monthly', 'per_period')),
  status text not null check (status in ('confirmed', 'open')),
  current_version integer not null default 0,
  retired_at timestamptz,
  created_by uuid references public.people (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index metrics_name_unique on public.metrics (lower(btrim(name)));

create table public.metric_versions (
  id uuid primary key default gen_random_uuid(),
  metric_id uuid not null references public.metrics (id),
  version integer not null,
  definition text not null check (length(btrim(definition)) > 0 and length(definition) <= 2000),
  unit text not null check (unit in ('count', 'percent', 'dollars', 'hours', 'status')),
  calculated boolean not null,
  formula text check (formula is null or length(formula) <= 1000),
  period_type text not null check (period_type in ('calendar_year', 'fiscal_year', 'season', 'any')),
  -- Empty for version 1 (applies from the start); required for later versions.
  effective_on date,
  reason text check (reason is null or length(reason) <= 1000),
  created_by uuid references public.people (id),
  created_at timestamptz not null default now(),
  unique (metric_id, version),
  constraint metric_versions_formula check (not calculated or length(btrim(coalesce(formula, ''))) > 0)
);

-- 2. Versions number themselves and keep the metric's current version up to date --------------

create or replace function app.number_metric_version()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.metrics where id = new.metric_id for update;
  select coalesce(max(v.version), 0) + 1 into new.version from public.metric_versions v where v.metric_id = new.metric_id;
  if new.version > 1 then
    if length(btrim(coalesce(new.reason, ''))) = 0 then
      raise exception 'reason_required' using errcode = 'P0001';
    end if;
    if new.effective_on is null then
      raise exception 'effective_required' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

create or replace function app.set_current_metric_version()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.metrics set current_version = new.version where id = new.metric_id;
  return null;
end;
$$;

create trigger metric_versions_number before insert on public.metric_versions
  for each row execute function app.number_metric_version();
create trigger metric_versions_current after insert on public.metric_versions
  for each row execute function app.set_current_metric_version();
create trigger metrics_touch before update on public.metrics
  for each row execute function app.touch_updated_at();
create trigger metrics_audit after insert or update or delete on public.metrics
  for each row execute function app.audit_row();
create trigger metric_versions_audit after insert or update or delete on public.metric_versions
  for each row execute function app.audit_row();

-- 3. Adding a metric with its first version in one step ------------------------------------------

create or replace function public.add_metric(
  p_name text, p_area text, p_reported_by text, p_source text, p_frequency text, p_status text,
  p_definition text, p_unit text, p_calculated boolean, p_formula text, p_period_type text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  mid uuid;
begin
  insert into public.metrics (name, area, reported_by, source, frequency, status, created_by)
  values (btrim(p_name), p_area, p_reported_by, nullif(btrim(p_source), ''), p_frequency, p_status, app.current_person_id())
  returning id into mid;
  insert into public.metric_versions (metric_id, definition, unit, calculated, formula, period_type, created_by)
  values (mid, btrim(p_definition), p_unit, p_calculated, nullif(btrim(p_formula), ''), p_period_type, app.current_person_id());
  return mid;
end;
$$;

-- 4. Privileges and row-level security ---------------------------------------------------------

revoke all on public.metrics, public.metric_versions from anon;
revoke delete, truncate on public.metrics, public.metric_versions from authenticated;
-- Versions are never changed after they are written.
revoke update on public.metric_versions from authenticated;

alter table public.metrics enable row level security;
alter table public.metric_versions enable row level security;

create policy metrics_read on public.metrics for select to authenticated using (app.is_active_person());
create policy metrics_admin_insert on public.metrics for insert to authenticated
  with check (app.is_system_admin() and created_by = app.current_person_id());
create policy metrics_admin_update on public.metrics for update to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());

create policy metric_versions_read on public.metric_versions for select to authenticated using (app.is_active_person());
create policy metric_versions_admin_insert on public.metric_versions for insert to authenticated
  with check (app.is_system_admin() and created_by = app.current_person_id());

revoke all on function app.number_metric_version() from public, anon, authenticated;
revoke all on function app.set_current_metric_version() from public, anon, authenticated;
revoke all on function public.add_metric(text, text, text, text, text, text, text, text, boolean, text, text) from public, anon;
grant execute on function public.add_metric(text, text, text, text, text, text, text, text, boolean, text, text) to authenticated;

-- 5. Starting list (docs/task-2-2-criteria.md Appendix, from docs/phase-2-inputs.md). Not personal data. --

insert into public.metrics (name, area, reported_by, source, frequency, status) values
  ('Activities', 'programs', 'each_ao', 'Events list (Task 2.4)', 'per_period', 'confirmed'),
  ('Rehearsals held', 'programs', 'each_ao', 'Rehearsal records (Task 2.4)', 'per_period', 'open'),
  ('Participants present at a rehearsal', 'programs', 'each_ao', 'Rehearsal participation records', 'per_rehearsal', 'open'),
  ('Participants expected at a rehearsal', 'programs', 'each_ao', 'Rehearsal participation records', 'per_rehearsal', 'open'),
  ('Rehearsal participation rate', 'programs', 'each_ao', 'Calculated', 'per_rehearsal', 'open'),
  ('Attendance per event', 'attendance', 'each_ao', '[AO] Event Attendance sheet', 'per_event', 'confirmed'),
  ('West Jordan residents at the event', 'attendance', 'each_ao', '[AO] Event Attendance sheet', 'per_event', 'confirmed'),
  ('Non-West Jordan residents at the event', 'attendance', 'each_ao', '[AO] Event Attendance sheet', 'per_event', 'confirmed'),
  ('Residency unknown at the event', 'attendance', 'each_ao', 'Calculated', 'per_event', 'confirmed'),
  ('Venue capacity for the event', 'attendance', 'each_ao', 'Venue list or the AO', 'per_event', 'confirmed'),
  ('Capacity utilization', 'attendance', 'each_ao', 'Calculated', 'per_event', 'confirmed'),
  ('Fully free activities', 'attendance', 'each_ao', 'Events list (Task 2.4)', 'per_period', 'confirmed'),
  ('Free or discounted tickets used', 'attendance', 'each_ao', 'Ticketing reports or sign-in', 'per_event', 'confirmed'),
  ('Participants who live in West Jordan', 'participation', 'each_ao', 'Participant City of Residence sheet', 'per_period', 'confirmed'),
  ('Participants from other communities', 'participation', 'each_ao', 'Participant City of Residence sheet', 'per_period', 'confirmed'),
  ('Total participants', 'participation', 'each_ao', 'Calculated', 'per_period', 'confirmed'),
  ('Percent of participants from West Jordan', 'participation', 'each_ao', 'Calculated', 'per_period', 'confirmed'),
  ('Volunteer hours', 'volunteers', 'each_ao', 'Clockify through the Volunteer Hours sheet (Task 2.7)', 'monthly', 'confirmed'),
  ('Unique volunteers', 'volunteers', 'each_ao', 'Calculated from the volunteer log', 'per_period', 'confirmed'),
  ('Volunteer entries', 'volunteers', 'each_ao', 'Calculated from the volunteer log', 'per_period', 'confirmed'),
  ('In-kind value of volunteer time', 'volunteers', 'each_ao', 'Calculated', 'per_period', 'open'),
  ('Total earned income', 'finance', 'each_ao', 'Budget & Actuals sheet (Task 2.6)', 'per_period', 'confirmed'),
  ('Total public support', 'finance', 'each_ao', 'Budget & Actuals sheet (Task 2.6)', 'per_period', 'confirmed'),
  ('Total private support', 'finance', 'each_ao', 'Budget & Actuals sheet (Task 2.6)', 'per_period', 'confirmed'),
  ('Total operating revenue', 'finance', 'each_ao', 'Calculated', 'per_period', 'confirmed'),
  ('Total operating expenses', 'finance', 'each_ao', 'Budget & Actuals sheet (Task 2.6)', 'per_period', 'confirmed'),
  ('In-kind donations', 'finance', 'each_ao', 'Budget & Actuals sheet (Task 2.6)', 'per_period', 'confirmed'),
  ('CASWJ funding request', 'finance', 'each_ao', 'Proposed budget', 'per_period', 'confirmed'),
  ('Funding request growth', 'finance', 'each_ao', 'Calculated', 'per_period', 'confirmed'),
  ('Contributed revenue', 'finance', 'each_ao', 'CASWJ KPI MASTER', 'per_period', 'open'),
  ('Self-generated revenue', 'finance', 'each_ao', 'CASWJ KPI MASTER', 'per_period', 'open'),
  ('Days of activity at a location', 'locations', 'each_ao', 'UA&M Project Activity Location sheet', 'per_period', 'confirmed'),
  ('Uses of each named venue', 'venues', 'each_ao', 'Events list (Task 2.4)', 'per_period', 'open'),
  ('Leadership compliance status', 'compliance', 'each_ao', 'Onboarding checklists', 'per_period', 'confirmed'),
  ('Website site visits', 'website', 'caswj', 'Wix reports', 'monthly', 'confirmed'),
  ('Website unique visitors', 'website', 'caswj', 'Wix reports', 'monthly', 'confirmed');

insert into public.metric_versions (metric_id, definition, unit, calculated, formula, period_type)
select m.id, v.definition, v.unit, v.calculated, v.formula, v.period_type
from (values
  ('Activities', 'Number of activities. Each session counts once, even within a series: a 12-week class is 12 activities.', 'count', true, 'Count of the organization''s events and sessions in the period.', 'calendar_year'),
  ('Rehearsals held', 'Number of rehearsals or recurring artistic sessions held. Open: confirm what counts as a rehearsal for organizations without rehearsals.', 'count', true, 'Count of rehearsal records in the period.', 'calendar_year'),
  ('Participants present at a rehearsal', 'Number of participants present at one rehearsal. A count only; no names.', 'count', false, null, 'any'),
  ('Participants expected at a rehearsal', 'Number of participants expected or enrolled for one rehearsal. Open: expected or enrolled, confirm which.', 'count', false, null, 'any'),
  ('Rehearsal participation rate', 'Share of expected participants who were present.', 'percent', true, 'Participants present divided by participants expected; N/A when none were expected.', 'any'),
  ('Attendance per event', 'Every attendee counted every time they come, including repeat visitors across a series. No de-duplication. Use the best available data (ticket counts, sign-ins, good-faith estimates).', 'count', false, null, 'calendar_year'),
  ('West Jordan residents at the event', 'Number of attendees at the event who live in West Jordan.', 'count', false, null, 'calendar_year'),
  ('Non-West Jordan residents at the event', 'Number of attendees at the event who live outside West Jordan.', 'count', false, null, 'calendar_year'),
  ('Residency unknown at the event', 'Attendees whose city of residence is not known. Shown as unknown, never guessed.', 'count', true, 'Attendance minus West Jordan residents minus non-West Jordan residents.', 'calendar_year'),
  ('Venue capacity for the event', 'Seating or attendance capacity of the venue as set up for the event.', 'count', false, null, 'any'),
  ('Capacity utilization', 'How full the venue was for the event.', 'percent', true, 'Attendance divided by venue capacity, per event; N/A when capacity is missing.', 'calendar_year'),
  ('Fully free activities', 'Number of activities that were completely free to attend.', 'count', true, 'Count of the period''s events marked free.', 'calendar_year'),
  ('Free or discounted tickets used', 'Number of people who actually used a free or discounted ticket. Only actual use counts, not how many comps or discounts were offered.', 'count', false, null, 'calendar_year'),
  ('Participants who live in West Jordan', 'Unique participants in the organization during the period who live in West Jordan. A count only.', 'count', false, null, 'calendar_year'),
  ('Participants from other communities', 'Unique participants in the organization during the period who live outside West Jordan. A count only.', 'count', false, null, 'calendar_year'),
  ('Total participants', 'Unique participants in the organization during the period.', 'count', true, 'Participants who live in West Jordan plus participants from other communities.', 'calendar_year'),
  ('Percent of participants from West Jordan', 'Share of the period''s participants who live in West Jordan.', 'percent', true, 'Participants who live in West Jordan divided by total participants; N/A when there are none.', 'calendar_year'),
  ('Volunteer hours', 'Hours of volunteer service given to the organization, recorded through the year rather than reconstructed at the end.', 'hours', false, null, 'calendar_year'),
  ('Unique volunteers', 'Number of different volunteers who logged time in the period.', 'count', true, 'Count of distinct volunteers in the volunteer log for the period.', 'calendar_year'),
  ('Volunteer entries', 'Number of volunteer time entries in the period.', 'count', true, 'Count of volunteer log entries for the period.', 'calendar_year'),
  ('In-kind value of volunteer time', 'Value of volunteer time. Open: confirm where each year''s Utah volunteer rate comes from and when a professional rate applies.', 'dollars', true, 'Hours times the hourly rate: the year''s Utah volunteer rate, or an approved professional billing rate for that volunteer.', 'calendar_year'),
  ('Total earned income', 'Ticket sales, participant fees or tuition, merchandise and concessions, cast DVD and T-shirt sales, and other earned income.', 'dollars', false, null, 'fiscal_year'),
  ('Total public support', 'CASWJ funding, city, state, county, and other public support.', 'dollars', false, null, 'fiscal_year'),
  ('Total private support', 'Business and corporate donations or grants, business and individual donations, fundraising events, and other private support.', 'dollars', false, null, 'fiscal_year'),
  ('Total operating revenue', 'All operating revenue. Excludes in-kind.', 'dollars', true, 'Total earned income plus total public support plus total private support.', 'fiscal_year'),
  ('Total operating expenses', 'All operating expenses on the Budget Template. Excludes in-kind.', 'dollars', false, null, 'fiscal_year'),
  ('In-kind donations', 'In-kind services and goods, kept apart from revenue and expenses.', 'dollars', false, null, 'fiscal_year'),
  ('CASWJ funding request', 'Amount the organization requests from CASWJ in its proposed budget for the fiscal year.', 'dollars', false, null, 'fiscal_year'),
  ('Funding request growth', 'Change in the CASWJ funding request from the previous fiscal year.', 'percent', true, 'This year''s request minus last year''s, divided by last year''s; N/A (new) when last year''s request was zero or missing.', 'fiscal_year'),
  ('Contributed revenue', 'Revenue given to the organization. Open: confirm which budget lines count as contributed.', 'dollars', true, 'Open: to be confirmed by Dillon.', 'any'),
  ('Self-generated revenue', 'Revenue the organization raises itself. Open: confirm the formula (contributed plus earned, or another).', 'dollars', true, 'Open: to be confirmed by Dillon.', 'any'),
  ('Days of activity at a location', 'Number of days of activity at one street location, for the Utah Arts & Museums grant. No home addresses; Utah only.', 'count', false, null, 'fiscal_year'),
  ('Uses of each named venue', 'Number of uses of each named venue by type (event, audition, exhibit). Open: confirm the venue list.', 'count', true, 'Count of the period''s events at each venue, by use type.', 'calendar_year'),
  ('Leadership compliance status', 'Complete only when every key volunteer and committee member has every required compliance item; In progress when one or more items remain; Incomplete otherwise.', 'status', true, 'From the onboarding checklists of the organization''s key volunteers and committee members.', 'calendar_year'),
  ('Website site visits', 'Visits to wjarts.org in the month, from Wix reports. The Wix report name is to be confirmed from an export.', 'count', false, null, 'calendar_year'),
  ('Website unique visitors', 'Unique visitors to wjarts.org in the month, from Wix reports. The Wix report name is to be confirmed from an export.', 'count', false, null, 'calendar_year')
) as v(name, definition, unit, calculated, formula, period_type)
join public.metrics m on m.name = v.name;
