-- Task 2.3 (approved 2026-11-06, docs/task-2-3-criteria.md): entering numbers with autosave, and submitting.
-- One number per organization, reporting period, metric (and month, for monthly metrics). Empty is not
-- zero: a missing number is stored as null. Every save checks the row version it changes, so nobody
-- overwrites someone else's save without seeing it. Submitting locks the organization's numbers for the
-- period; only administrators reopen, with a reason. Writes go through the functions below, which check
-- every rule; the tables themselves only allow reading. Nothing is deleted.

-- 1. Permissions -------------------------------------------------------------------------------

insert into public.permissions (key, description) values
  ('reports.enter', 'See and enter report numbers for the organization (CASWJ memberships: every organization)'),
  ('reports.submit', 'Submit the organization''s report numbers for a period, which locks them');

-- See and enter: administrators, holders of reports.enter in that organization, and holders of
-- reports.enter through an active CASWJ membership (CASWJ staff, every organization).
create or replace function app.can_enter_reports(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person() and (
    app.is_system_admin()
    or (org is not null and (
      app.holds('reports.enter', org)
      or exists (select 1 from public.organizations s where s.kind = 'society' and s.active and app.holds('reports.enter', s.id))
    ))
  )
$$;

-- Submit: administrators and holders of reports.submit in that organization only (never through CASWJ).
create or replace function app.can_submit_reports(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person() and (app.is_system_admin() or (org is not null and app.holds('reports.submit', org)))
$$;

-- Seeing numbers: anyone who can enter or submit for that organization. Board reviewers: neither.
create or replace function app.can_see_reports(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.can_enter_reports(org) or app.can_submit_reports(org)
$$;

-- 2. Tables ------------------------------------------------------------------------------------

create table public.report_values (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  period_id uuid not null references public.reporting_periods (id),
  metric_id uuid not null references public.metrics (id),
  -- 1 to 12 for monthly metrics; 0 for one number per period (so the unique key has no nulls).
  month smallint not null default 0 check (month between 0 and 12),
  -- The meaning in effect for the period when this number was saved (decision 5).
  metric_version_id uuid not null references public.metric_versions (id),
  value numeric,
  is_estimate boolean not null default false,
  note text check (note is null or length(note) <= 500),
  -- Goes up by one on every save; a save names the version it changes.
  row_version integer not null default 1,
  created_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  updated_by uuid not null references public.people (id),
  updated_at timestamptz not null default now(),
  unique (organization_id, period_id, metric_id, month)
);
create index report_values_org_period_idx on public.report_values (organization_id, period_id);

-- Every saved state of every number, newest last. Written only by save_report_value.
create table public.report_value_history (
  id uuid primary key default gen_random_uuid(),
  value_id uuid not null references public.report_values (id),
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

-- One row per organization and period once it has been submitted at least once.
create table public.report_submissions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  period_id uuid not null references public.reporting_periods (id),
  locked boolean not null,
  submitted_by uuid references public.people (id),
  submitted_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (organization_id, period_id)
);

-- Each submit and reopen, with who, when, and (for reopening) why.
create table public.report_submission_events (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.report_submissions (id),
  organization_id uuid not null references public.organizations (id),
  action text not null check (action in ('submitted', 'reopened')),
  reason text check (reason is null or length(reason) <= 1000),
  actor_person_id uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  constraint report_submission_events_reason check (
    action <> 'reopened' or length(btrim(coalesce(reason, ''))) > 0
  )
);
create index report_submission_events_sub_idx on public.report_submission_events (submission_id);

create trigger report_values_audit after insert or update or delete on public.report_values
  for each row execute function app.audit_row();
create trigger report_value_history_audit after insert or update or delete on public.report_value_history
  for each row execute function app.audit_row();
create trigger report_submissions_audit after insert or update or delete on public.report_submissions
  for each row execute function app.audit_row();
create trigger report_submission_events_audit after insert or update or delete on public.report_submission_events
  for each row execute function app.audit_row();

-- 3. Reading -----------------------------------------------------------------------------------

revoke all on public.report_values, public.report_value_history, public.report_submissions,
  public.report_submission_events from anon;
revoke insert, update, delete, truncate on public.report_values, public.report_value_history,
  public.report_submissions, public.report_submission_events from authenticated;

alter table public.report_values enable row level security;
alter table public.report_value_history enable row level security;
alter table public.report_submissions enable row level security;
alter table public.report_submission_events enable row level security;

create policy report_values_read on public.report_values for select to authenticated
  using (app.can_see_reports(organization_id));
create policy report_value_history_read on public.report_value_history for select to authenticated
  using (app.can_see_reports(organization_id));
create policy report_submissions_read on public.report_submissions for select to authenticated
  using (app.can_see_reports(organization_id));
create policy report_submission_events_read on public.report_submission_events for select to authenticated
  using (app.can_see_reports(organization_id));

-- Organizations the signed-in person may see numbers for (the Reporting page's choices).
create or replace function public.my_report_orgs()
returns table (id uuid, name text, short_name text, kind text, can_submit boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select o.id, o.name, o.short_name, o.kind, app.can_submit_reports(o.id)
  from public.organizations o
  where o.active and app.can_see_reports(o.id)
  order by o.kind desc, o.name
$$;

-- 4. Saving one number -------------------------------------------------------------------------

-- p_expected is the row version the person's screen last saw (0 when it saw no number yet).
-- Refusals (P0001): report_conflict, report_locked, period_archived, period_org, metric_not_entered,
-- metric_retired, metric_reported_by, metric_period_type, month_required, month_not_allowed,
-- value_whole_number, value_negative, value_decimals, value_percent, note_too_long. 42501: not_allowed.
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
  -- Per-event and per-rehearsal numbers come with Task 2.4.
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

-- 5. Submitting and reopening ------------------------------------------------------------------

-- Refusals: already_submitted (P0001), period_archived, period_org, not_allowed (42501).
create or replace function public.submit_report(p_org uuid, p_period uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  per public.reporting_periods;
  sub public.report_submissions;
begin
  if me is null or not app.can_submit_reports(p_org) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform 1 from public.organizations where id = p_org and active;
  if not found then raise exception 'inactive_org' using errcode = 'P0001'; end if;
  select * into per from public.reporting_periods where id = p_period;
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
  if per.archived_at is not null then raise exception 'period_archived' using errcode = 'P0001'; end if;
  if per.organization_id is not null and per.organization_id <> p_org then
    raise exception 'period_org' using errcode = 'P0001';
  end if;

  select * into sub from public.report_submissions s
  where s.organization_id = p_org and s.period_id = p_period for update;
  if found and sub.locked then raise exception 'already_submitted' using errcode = 'P0001'; end if;

  if found then
    update public.report_submissions
    set locked = true, submitted_by = me, submitted_at = now(), updated_at = now()
    where id = sub.id returning * into sub;
  else
    begin
      insert into public.report_submissions (organization_id, period_id, locked, submitted_by, submitted_at)
      values (p_org, p_period, true, me, now()) returning * into sub;
    exception when unique_violation then
      raise exception 'already_submitted' using errcode = 'P0001';
    end;
  end if;

  insert into public.report_submission_events (submission_id, organization_id, action, actor_person_id)
  values (sub.id, p_org, 'submitted', me);
  return sub.submitted_at;
end;
$$;

-- Administrators only, with a reason. Refusals: not_submitted, reason_required (P0001), not_allowed.
create or replace function public.reopen_report(p_org uuid, p_period uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  sub public.report_submissions;
begin
  if me is null or not app.is_active_person() or not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_reason, ''))) = 0 then
    raise exception 'reason_required' using errcode = 'P0001';
  end if;
  select * into sub from public.report_submissions s
  where s.organization_id = p_org and s.period_id = p_period for update;
  if not found or not sub.locked then raise exception 'not_submitted' using errcode = 'P0001'; end if;

  update public.report_submissions set locked = false, updated_at = now() where id = sub.id;
  insert into public.report_submission_events (submission_id, organization_id, action, reason, actor_person_id)
  values (sub.id, p_org, 'reopened', btrim(p_reason), me);
end;
$$;

-- 6. my_access says whether the person sees the Reporting page (menu only; the database checks again).
create or replace function public.my_access()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'person_id', p.id,
    'display_name', p.display_name,
    'email', p.email,
    'is_admin', app.is_system_admin(),
    'reads_all_orgs', app.reads_all_orgs(),
    'sees_reports', exists (select 1 from public.organizations o where o.active and app.can_see_reports(o.id)),
    'sees_onboarding', app.is_system_admin() or exists (
      select 1 from public.person_positions pp
      where pp.person_id = p.id and app.sees_onboarding_in(pp.organization_id)),
    'memberships', coalesce((
      select jsonb_agg(
        jsonb_build_object('organization', o.name, 'short_name', o.short_name, 'role', r.name)
        order by o.kind desc, o.name, r.name)
      from public.memberships m
      join public.organizations o on o.id = m.organization_id and o.active
      join public.roles r on r.id = m.role_id and r.active
      where m.person_id = p.id
        and m.starts_on <= app.today()
        and (m.ends_on is null or m.ends_on >= app.today())
        and m.suspended_at is null
    ), '[]'::jsonb)
  )
  from public.people p
  where p.id = app.current_person_id()
$$;

revoke all on function app.can_enter_reports(uuid), app.can_submit_reports(uuid), app.can_see_reports(uuid) from public, anon;
grant execute on function app.can_enter_reports(uuid), app.can_submit_reports(uuid), app.can_see_reports(uuid) to authenticated;
revoke all on function public.my_report_orgs() from public, anon;
grant execute on function public.my_report_orgs() to authenticated;
revoke all on function public.save_report_value(uuid, uuid, uuid, smallint, numeric, boolean, text, integer) from public, anon;
grant execute on function public.save_report_value(uuid, uuid, uuid, smallint, numeric, boolean, text, integer) to authenticated;
revoke all on function public.submit_report(uuid, uuid) from public, anon;
grant execute on function public.submit_report(uuid, uuid) to authenticated;
revoke all on function public.reopen_report(uuid, uuid, text) from public, anon;
grant execute on function public.reopen_report(uuid, uuid, text) to authenticated;

-- 7. Give the keys to the starting roles (fixed IDs from the dev seed). Skipped where a role is not there.
-- AO leader: enter and submit. Contributor: enter. CASWJ staff: enter (every organization, through CASWJ).
insert into public.role_permissions (role_id, permission_key)
select r.id, k.key
from (values
  ('00000000-0000-4000-8100-000000000003'::uuid, 'reports.enter'),
  ('00000000-0000-4000-8100-000000000003'::uuid, 'reports.submit'),
  ('00000000-0000-4000-8100-000000000004'::uuid, 'reports.enter'),
  ('00000000-0000-4000-8100-000000000002'::uuid, 'reports.enter')
) as k(role_id, key)
join public.roles r on r.id = k.role_id
on conflict do nothing;

-- 8. Names for "Changed by" and "Submitted by": the people who saved, submitted, or reopened numbers of an
--    organization, for anyone who may see that organization's numbers (they may not see those people
--    otherwise, for example an administrator's row seen by a contributor). Names only.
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
      or exists (select 1 from public.report_submission_events e where e.organization_id = p_org and e.actor_person_id = p.id))
$$;

revoke all on function public.report_people(uuid) from public, anon;
grant execute on function public.report_people(uuid) to authenticated;
