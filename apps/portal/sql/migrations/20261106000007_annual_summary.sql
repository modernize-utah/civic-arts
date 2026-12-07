-- Task 2.8 (approved 2026-11-06, docs/task-2-8-criteria.md): draft annual summary.
-- The single-organization summary reads existing data through the existing rules. The combined CASWJ
-- view adds the organizations together for administrators, CASWJ staff, and the Board of Directors
-- (decision 4): the first thing board reviewers can see. They read it only through combined_summary
-- below, which returns organization figures, never names or single records; they still see no
-- organization's own report.

-- 1. Who sees the combined view ----------------------------------------------------------------------

insert into public.permissions (key, description) values
  ('summary.combined', 'See the combined CASWJ annual summary, read only (CASWJ memberships only)');

create or replace function app.can_see_combined()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person() and (
    app.is_system_admin()
    or app.reads_all_orgs()
    or exists (select 1 from public.organizations s where s.kind = 'society' and s.active and app.holds('summary.combined', s.id))
  )
$$;

-- 2. Event totals without the access check, for combined_summary only. public.item_totals keeps its
--    check and now calls this (the Task 2.5 calculation, unchanged).
create or replace function app.item_totals_raw(p_org uuid, p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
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

create or replace function public.item_totals(p_org uuid, p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not app.can_see_reports(p_org) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_from is null or p_to is null or p_to < p_from then
    raise exception 'bad_dates' using errcode = 'P0001';
  end if;
  return app.item_totals_raw(p_org, p_from, p_to);
end;
$$;

-- 3. One organization's finance figures for a fiscal year, by category (Task 2.6): the newest import's
--    Proposed, Projected, and Actual, and the budget in force (newest Approved or Amended version, else
--    Proposed). CASWJ Funding is also given on its own (decision 6: shown once in the combined view).
create or replace function app.budget_summary(p_org uuid, p_period uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  imp public.budget_imports;
  appr public.budget_approvals;
  cats text[] := array['earned', 'public', 'private', 'expense', 'inkind'];
  c text;
  proposed jsonb := '{}';
  projected jsonb := '{}';
  actual jsonb := '{}';
  missing jsonb := '{}';
  budget jsonb := '{}';
begin
  select * into imp from public.budget_imports i
  where i.organization_id = p_org and i.period_id = p_period
  order by i.seq desc limit 1;
  if not found then return jsonb_build_object('imported', false); end if;
  select * into appr from public.budget_approvals a
  where a.organization_id = p_org and a.period_id = p_period
  order by a.number desc limit 1;

  foreach c in array cats loop
    proposed := proposed || jsonb_build_object(c, (select sum(il.proposed) from public.budget_import_lines il
      join public.budget_lines b on b.id = il.line_id where il.import_id = imp.id and b.category = c));
    projected := projected || jsonb_build_object(c, (select sum(il.projected) from public.budget_import_lines il
      join public.budget_lines b on b.id = il.line_id where il.import_id = imp.id and b.category = c));
    actual := actual || jsonb_build_object(c, (select sum(il.actual) from public.budget_import_lines il
      join public.budget_lines b on b.id = il.line_id where il.import_id = imp.id and b.category = c));
    missing := missing || jsonb_build_object(c, (select count(*) from public.budget_import_lines il
      join public.budget_lines b on b.id = il.line_id where il.import_id = imp.id and b.category = c and il.actual is null));
    if appr.id is not null then
      budget := budget || jsonb_build_object(c, (select sum(al.amount) from public.budget_approval_lines al
        join public.budget_lines b on b.id = al.line_id where al.approval_id = appr.id and b.category = c));
    end if;
  end loop;
  if appr.id is null then budget := proposed; end if;

  return jsonb_build_object(
    'imported', true,
    'imported_at', imp.created_at,
    'budget_kind', coalesce(appr.kind, 'proposed'),
    'budget_number', appr.number,
    'proposed', proposed, 'projected', projected, 'actual', actual, 'actual_missing', missing, 'budget', budget,
    'caswj_funding', jsonb_build_object(
      'budget', case when appr.id is not null
        then (select sum(al.amount) from public.budget_approval_lines al join public.budget_lines b on b.id = al.line_id
              where al.approval_id = appr.id and b.category = 'public' and b.name = 'CASWJ Funding')
        else (select sum(il.proposed) from public.budget_import_lines il join public.budget_lines b on b.id = il.line_id
              where il.import_id = imp.id and b.category = 'public' and b.name = 'CASWJ Funding') end,
      'actual', (select sum(il.actual) from public.budget_import_lines il join public.budget_lines b on b.id = il.line_id
                 where il.import_id = imp.id and b.category = 'public' and b.name = 'CASWJ Funding'))
  );
end;
$$;

-- 4. The combined view (criterion 9) ------------------------------------------------------------------

-- For a calendar year: each active organization's figures. Program numbers use the calendar year; finance
-- uses the fiscal year ending in that year (decision 3); next_proposed says whether the next fiscal year's
-- proposed budget is in. The app adds organizations together by the rules in criterion 9.
create or replace function public.combined_summary(p_year uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  yr public.reporting_periods;
  fy public.reporting_periods;
  nfy public.reporting_periods;
  wj uuid;
  other uuid;
  total_enrolled uuid;
  result jsonb;
begin
  if not app.can_see_combined() then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into yr from public.reporting_periods where id = p_year and kind = 'calendar_year' and archived_at is null;
  if not found then raise exception 'summary_calendar_year' using errcode = 'P0001'; end if;
  select * into fy from public.reporting_periods
  where kind = 'fiscal_year' and organization_id is null and archived_at is null and ends_on between yr.starts_on and yr.ends_on
  order by ends_on desc limit 1;
  select * into nfy from public.reporting_periods
  where kind = 'fiscal_year' and organization_id is null and archived_at is null and starts_on between yr.starts_on and yr.ends_on
  order by starts_on limit 1;
  select id into wj from public.metrics where name = 'Participants who live in West Jordan';
  select id into other from public.metrics where name = 'Participants from other communities';
  select metric_id into total_enrolled from app.enrollment_metrics where role = 'total';

  select jsonb_build_object(
    'year', jsonb_build_object('id', yr.id, 'name', yr.name, 'starts_on', yr.starts_on, 'ends_on', yr.ends_on),
    'fiscal_year', case when fy.id is null then null
                   else jsonb_build_object('id', fy.id, 'name', fy.name, 'starts_on', fy.starts_on, 'ends_on', fy.ends_on) end,
    'next_fiscal_year', case when nfy.id is null then null else jsonb_build_object('id', nfy.id, 'name', nfy.name) end,
    'orgs', coalesce(jsonb_agg(jsonb_build_object(
      'id', o.id, 'name', o.name, 'short_name', o.short_name, 'kind', o.kind,
      'items', case when o.kind = 'ao' then app.item_totals_raw(o.id, yr.starts_on, yr.ends_on) end,
      'participants', jsonb_build_object(
        'west_jordan', (select v.value from public.report_values v
                        where v.organization_id = o.id and v.period_id = yr.id and v.metric_id = wj and v.month = 0),
        'other', (select v.value from public.report_values v
                  where v.organization_id = o.id and v.period_id = yr.id and v.metric_id = other and v.month = 0)),
      'enrolled', (select c.value from public.enrollment_counts c where c.organization_id = o.id and c.period_id = yr.id
                   and c.metric_id = total_enrolled and c.category = 'all'),
      'volunteers', (
        select jsonb_build_object(
          'imported', exists (select 1 from public.volunteer_current c2 where c2.organization_id = o.id and c2.period_id = yr.id),
          'hours', sum(e.hours), 'entries', count(e.id),
          'unique_volunteers', count(distinct coalesce(e.volunteer_email, 'n:' || lower(e.volunteer_name), 'y:' || e.youth_label)))
        from public.volunteer_current c
        join public.volunteer_entries e on e.import_id = c.import_id and e.organization_id = c.organization_id
        where c.organization_id = o.id and c.period_id = yr.id),
      'finance', case when fy.id is null then null else app.budget_summary(o.id, fy.id) end,
      'next_proposed', case when nfy.id is null then null
                       else exists (select 1 from public.budget_imports i where i.organization_id = o.id and i.period_id = nfy.id) end
    ) order by o.kind desc, o.name), '[]'::jsonb)
  ) into result
  from public.organizations o
  where o.active;
  return result;
end;
$$;

-- 5. One organization's finance figures for its own draft summary (finance readers only).
create or replace function public.org_budget_summary(p_org uuid, p_period uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not app.can_see_finance(p_org) then raise exception 'not_allowed' using errcode = '42501'; end if;
  return app.budget_summary(p_org, p_period);
end;
$$;

-- 6. my_access also says whether the person sees finance figures and the combined view (menu only).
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
    'sees_finance', exists (select 1 from public.organizations o where o.active and app.can_see_finance(o.id)),
    'sees_combined', app.can_see_combined(),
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

revoke all on function app.can_see_combined() from public, anon;
grant execute on function app.can_see_combined() to authenticated;
revoke all on function app.item_totals_raw(uuid, date, date), app.budget_summary(uuid, uuid) from public, anon, authenticated;
revoke all on function public.item_totals(uuid, date, date) from public, anon;
grant execute on function public.item_totals(uuid, date, date) to authenticated;
revoke all on function public.combined_summary(uuid) from public, anon;
grant execute on function public.combined_summary(uuid) to authenticated;
revoke all on function public.org_budget_summary(uuid, uuid) from public, anon;
grant execute on function public.org_budget_summary(uuid, uuid) to authenticated;

-- 7. Give summary.combined to the Board reviewer role (fixed ID from the dev seed; skipped if not there).
insert into public.role_permissions (role_id, permission_key)
select r.id, 'summary.combined' from public.roles r where r.id = '00000000-0000-4000-8100-000000000005'
on conflict do nothing;
