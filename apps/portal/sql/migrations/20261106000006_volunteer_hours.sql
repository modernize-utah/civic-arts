-- Task 2.7 (approved 2026-11-06, docs/task-2-7-criteria.md): volunteer hours.
-- An administrator brings in a calendar year of volunteer hours from a Volunteer Log CSV or a Clockify
-- export. The file is read and checked on the administrator's device; youth volunteers are swapped for
-- "Youth 1", "Youth 2" there, so a youth name or email never reaches the database. One call saves the
-- whole file or nothing. A newer file replaces that year's entries for each organization in it; earlier
-- imports stay as history. Adult names and emails are read only by administrators, CASWJ staff, and the
-- organization's leaders (volunteers.names); everyone who sees the organization's reports sees totals.

-- 1. Who sees names (decision 6) ------------------------------------------------------------------

insert into public.permissions (key, description) values
  ('volunteers.names', 'See adult volunteer names and emails on volunteer hour entries (CASWJ memberships: every organization)');

create or replace function app.can_see_volunteer_names(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person() and org is not null and (
    app.is_system_admin()
    or app.holds('volunteers.names', org)
    or exists (select 1 from public.organizations s where s.kind = 'society' and s.active and app.holds('volunteers.names', s.id))
  )
$$;

-- 2. Task categories (from the Volunteer Hours template's Lists & Settings) -------------------------

create table public.volunteer_task_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(name) between 1 and 100),
  sort integer not null,
  active boolean not null default true
);
insert into public.volunteer_task_categories (name, sort) values
  ('Administration', 10), ('Artistic / Performance', 20), ('Board / Governance', 30), ('Event Setup', 40),
  ('Event Cleanup', 50), ('Front of House', 60), ('Marketing / Communications', 70), ('Production / Technical', 80),
  ('Rehearsal', 90), ('Teaching / Education', 100), ('Fundraising', 110), ('Community Outreach', 120), ('Other', 130);

create trigger volunteer_task_categories_audit after insert or update or delete on public.volunteer_task_categories
  for each row execute function app.audit_row();

-- 3. Imports, entries, and which import is current ----------------------------------------------------

create table public.volunteer_imports (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null references public.reporting_periods (id),
  kind text not null check (kind in ('log', 'clockify')),
  fingerprint text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  file_name text not null check (length(file_name) between 1 and 255),
  organizations uuid[] not null,
  rows_ready integer not null check (rows_ready >= 0),
  rows_problem integer not null check (rows_problem >= 0),
  -- Row problems: [{"row": 12, "reason": "..."}], row numbers and reasons only.
  problems jsonb not null default '[]' check (jsonb_typeof(problems) = 'array'),
  created_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  unique (period_id, fingerprint)
);

create table public.volunteer_entries (
  id uuid primary key default gen_random_uuid(),
  import_id uuid not null references public.volunteer_imports (id),
  organization_id uuid not null references public.organizations (id),
  period_id uuid not null references public.reporting_periods (id),
  entry_date date not null,
  project text check (project is null or length(project) <= 200),
  task_category_id uuid not null references public.volunteer_task_categories (id),
  hours numeric(6, 2) not null check (hours > 0 and hours <= 24),
  volunteer_name text check (volunteer_name is null or length(volunteer_name) between 1 and 200),
  volunteer_email text check (volunteer_email is null or (length(volunteer_email) <= 320 and volunteer_email = lower(volunteer_email))),
  -- Youth are never stored by name (decision 5): "Youth 1", "Youth 2", numbered per organization and year.
  youth_label text check (youth_label is null or youth_label ~ '^Youth [1-9][0-9]{0,5}$'),
  entered_by text check (entered_by is null or length(entered_by) <= 200),
  row_number integer not null check (row_number > 0),
  check (youth_label is null or (volunteer_name is null and volunteer_email is null)),
  check (youth_label is not null or volunteer_name is not null or volunteer_email is not null)
);
create index volunteer_entries_import_idx on public.volunteer_entries (import_id, organization_id);

create table public.volunteer_current (
  organization_id uuid not null references public.organizations (id),
  period_id uuid not null references public.reporting_periods (id),
  import_id uuid not null references public.volunteer_imports (id),
  updated_at timestamptz not null default now(),
  primary key (organization_id, period_id)
);

create trigger volunteer_imports_audit after insert or update or delete on public.volunteer_imports
  for each row execute function app.audit_row();
create trigger volunteer_current_audit after insert or update or delete on public.volunteer_current
  for each row execute function app.audit_row();
create trigger volunteer_entries_audit after insert or update or delete on public.volunteer_entries
  for each row execute function app.audit_row();

revoke all on public.volunteer_task_categories, public.volunteer_imports, public.volunteer_entries,
  public.volunteer_current from anon;
revoke insert, update, delete, truncate on public.volunteer_task_categories, public.volunteer_imports,
  public.volunteer_entries, public.volunteer_current from authenticated;

alter table public.volunteer_task_categories enable row level security;
alter table public.volunteer_imports enable row level security;
alter table public.volunteer_entries enable row level security;
alter table public.volunteer_current enable row level security;

create policy volunteer_task_categories_read on public.volunteer_task_categories for select to authenticated
  using (app.is_active_person());
-- Import history and row problems: administrators only (Who table).
create policy volunteer_imports_read on public.volunteer_imports for select to authenticated
  using (app.is_active_person() and app.is_system_admin());
-- Entries hold names: only the people who may see names (criterion 19). Others read totals (below).
create policy volunteer_entries_read on public.volunteer_entries for select to authenticated
  using (app.can_see_volunteer_names(organization_id));
create policy volunteer_current_read on public.volunteer_current for select to authenticated
  using (app.can_see_reports(organization_id));

-- 4. Saving a file (criteria 1 to 14) ----------------------------------------------------------------

-- p_entries: [{"org", "date", "project", "category", "hours", "name", "email", "youth", "entered_by", "row"}],
-- category by name. p_problems: [{"row", "reason"}]. Refusals (P0001): volunteer_file_used,
-- volunteer_entries_bad, volunteer_calendar_year, period_archived, report_locked, inactive_org.
-- 42501: not_allowed (not an administrator). Returns the import id.
create or replace function public.import_volunteer_hours(
  p_period uuid, p_kind text, p_fingerprint text, p_file_name text, p_entries jsonb, p_problems jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  per public.reporting_periods;
  imp uuid;
  orgs uuid[];
  o uuid;
  r record;
begin
  if me is null or not app.is_active_person() or not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select * into per from public.reporting_periods where id = p_period;
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
  if per.kind <> 'calendar_year' then raise exception 'volunteer_calendar_year' using errcode = 'P0001'; end if;
  if per.archived_at is not null then raise exception 'period_archived' using errcode = 'P0001'; end if;
  if p_kind not in ('log', 'clockify') or p_fingerprint is null or p_fingerprint !~ '^[0-9a-f]{64}$'
     or p_file_name is null or length(btrim(p_file_name)) = 0 or length(p_file_name) > 255
     or p_entries is null or jsonb_typeof(p_entries) <> 'array' or jsonb_array_length(p_entries) = 0
     or jsonb_array_length(p_entries) > 5000
     or p_problems is null or jsonb_typeof(p_problems) <> 'array' or jsonb_array_length(p_problems) > 5000 then
    raise exception 'volunteer_entries_bad' using errcode = 'P0001';
  end if;

  select array_agg(distinct (x->>'org')::uuid) into orgs from jsonb_array_elements(p_entries) x;
  foreach o in array orgs loop
    perform 1 from public.organizations where id = o and active;
    if not found then raise exception 'inactive_org' using errcode = 'P0001'; end if;
    perform 1 from public.report_submissions s where s.organization_id = o and s.period_id = p_period and s.locked;
    if found then raise exception 'report_locked' using errcode = 'P0001'; end if;
  end loop;

  begin
    insert into public.volunteer_imports (period_id, kind, fingerprint, file_name, organizations, rows_ready, rows_problem,
                                          problems, created_by)
    values (p_period, p_kind, p_fingerprint, btrim(p_file_name), orgs, jsonb_array_length(p_entries),
            jsonb_array_length(p_problems), p_problems, me)
    returning id into imp;
  exception when unique_violation then
    raise exception 'volunteer_file_used' using errcode = 'P0001';
  end;

  for r in
    select (x.org)::uuid as org, x.date, nullif(btrim(coalesce(x.project, '')), '') as project, c.id as category,
           x.hours, nullif(btrim(coalesce(x.name, '')), '') as name, nullif(lower(btrim(coalesce(x.email, ''))), '') as email,
           nullif(btrim(coalesce(x.youth, '')), '') as youth, nullif(btrim(coalesce(x.entered_by, '')), '') as entered_by, x.row
    from jsonb_to_recordset(p_entries) as x(org text, date date, project text, category text, hours numeric, name text,
                                            email text, youth text, entered_by text, row integer)
    left join public.volunteer_task_categories c on c.name = x.category and c.active
  loop
    if r.date is null or r.date < per.starts_on or r.date > per.ends_on or r.date > app.today()
       or r.category is null or r.hours is null or r.hours <= 0 or r.hours > 24 or r.hours <> round(r.hours, 2)
       or r.row is null or r.row < 1 then
      raise exception 'volunteer_entries_bad' using errcode = 'P0001';
    end if;
    begin
      insert into public.volunteer_entries (import_id, organization_id, period_id, entry_date, project, task_category_id, hours,
                                            volunteer_name, volunteer_email, youth_label, entered_by, row_number)
      values (imp, r.org, p_period, r.date, left(r.project, 200), r.category, r.hours,
              case when r.youth is null then left(r.name, 200) end,
              case when r.youth is null then left(r.email, 320) end,
              r.youth, left(r.entered_by, 200), r.row);
    exception when check_violation then
      raise exception 'volunteer_entries_bad' using errcode = 'P0001';
    end;
  end loop;

  -- Criterion 10: this file is now the year's entries for each organization in it.
  insert into public.volunteer_current (organization_id, period_id, import_id, updated_at)
  select unnest(orgs), p_period, imp, now()
  on conflict (organization_id, period_id) do update set import_id = excluded.import_id, updated_at = excluded.updated_at;
  return imp;
end;
$$;

-- 5. Totals for anyone who sees the organization's reports (criteria 15 to 17) -----------------------

-- Hours, entries, different volunteers, and breakdowns for the dates p_from to p_to, from the current
-- import of each calendar year in that span. "imported" is false when any of those years has no import.
-- Unique volunteers: by email, else by name, else by youth label (decision 9).
create or replace function public.volunteer_totals(p_org uuid, p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
  years integer;
  covered integer;
begin
  if not app.can_see_reports(p_org) then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_from is null or p_to is null or p_to < p_from then raise exception 'bad_dates' using errcode = 'P0001'; end if;

  select count(*), count(c.import_id) into years, covered
  from public.reporting_periods p
  left join public.volunteer_current c on c.period_id = p.id and c.organization_id = p_org
  where p.kind = 'calendar_year' and p.archived_at is null and p.starts_on <= p_to and p.ends_on >= p_from;

  with cur as (
    select e.* from public.volunteer_entries e
    join public.volunteer_current c on c.import_id = e.import_id and c.organization_id = e.organization_id and c.period_id = e.period_id
    where e.organization_id = p_org and e.entry_date between p_from and p_to
  )
  select jsonb_build_object(
    'imported', years > 0 and covered = years,
    'hours', (select sum(hours) from cur),
    'entries', (select count(*) from cur),
    'unique_volunteers', (select count(distinct coalesce(volunteer_email, 'n:' || lower(volunteer_name), 'y:' || youth_label)) from cur),
    'youth_entries', (select count(*) from cur where youth_label is not null),
    'by_month', coalesce((select jsonb_agg(jsonb_build_object('month', m, 'hours', h) order by m)
                          from (select to_char(entry_date, 'YYYY-MM') as m, sum(hours) as h from cur group by 1) s), '[]'::jsonb),
    'by_category', coalesce((select jsonb_agg(jsonb_build_object('name', t.name, 'hours', s.h) order by t.sort)
                             from (select task_category_id, sum(hours) as h from cur group by 1) s
                             join public.volunteer_task_categories t on t.id = s.task_category_id), '[]'::jsonb),
    'by_project', coalesce((select jsonb_agg(jsonb_build_object('name', coalesce(project, 'No project given'), 'hours', h) order by h desc)
                            from (select project, sum(hours) as h from cur group by 1) s), '[]'::jsonb),
    'sources', coalesce((select jsonb_agg(jsonb_build_object('period_id', c.period_id, 'kind', i.kind, 'imported_at', i.created_at,
                                                             'imported_by', pp.display_name) order by i.created_at)
                         from public.volunteer_current c
                         join public.volunteer_imports i on i.id = c.import_id
                         join public.people pp on pp.id = i.created_by
                         join public.reporting_periods p on p.id = c.period_id
                         where c.organization_id = p_org and p.starts_on <= p_to and p.ends_on >= p_from), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

revoke all on function app.can_see_volunteer_names(uuid) from public, anon;
grant execute on function app.can_see_volunteer_names(uuid) to authenticated;
revoke all on function public.import_volunteer_hours(uuid, text, text, text, jsonb, jsonb) from public, anon;
grant execute on function public.import_volunteer_hours(uuid, text, text, text, jsonb, jsonb) to authenticated;
revoke all on function public.volunteer_totals(uuid, date, date) from public, anon;
grant execute on function public.volunteer_totals(uuid, date, date) to authenticated;

-- 6. Give volunteers.names to the starting roles (fixed IDs from the dev seed; skipped where a role is
--    not there). AO leader: own AO. CASWJ staff: every organization, through CASWJ. Contributors: no.
insert into public.role_permissions (role_id, permission_key)
select r.id, 'volunteers.names'
from public.roles r
where r.id in ('00000000-0000-4000-8100-000000000003', '00000000-0000-4000-8100-000000000002')
on conflict do nothing;
