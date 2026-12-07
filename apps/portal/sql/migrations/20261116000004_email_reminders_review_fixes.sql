-- Email reminders Part 1, code review fixes (Dillon chose "fix now", 2026-11-16).
-- 1. Saving settings without the page's version is refused as a conflict (it was silently allowed).
-- 2. A failed test email can be retried while Paused, back to the administrator who sent it.
-- 3. The weekly summary is keyed by its calendar week (Sunday to Saturday), so changing the day mid-week cannot
--    send a second one that week.
-- 4. An onboarding reminder finds the AO where the person is on a Chair-visible checklist, instead of trusting
--    the page to pick it.

create or replace function public.save_reminder_settings(p_values jsonb, p_expected integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  s public.reminder_settings;
  list text[];
begin
  if me is null or not app.is_system_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into s from public.reminder_settings for update;
  if p_expected is null or s.row_version <> p_expected then raise exception 'conflict' using errcode = 'P0001'; end if;
  select coalesce(array_agg(distinct lower(btrim(e))) filter (where btrim(e) <> ''), '{}') into list
  from jsonb_array_elements_text(coalesce(p_values -> 'dev_test_list', '[]'::jsonb)) e;
  if exists (select 1 from unnest(list) e where e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then
    raise exception 'bad_email' using errcode = 'P0001';
  end if;
  update public.reminder_settings set
    emails_on = coalesce((p_values ->> 'emails_on')::boolean, emails_on),
    checkin_on = coalesce((p_values ->> 'checkin_on')::boolean, checkin_on),
    annual_on = coalesce((p_values ->> 'annual_on')::boolean, annual_on),
    onboarding_on = coalesce((p_values ->> 'onboarding_on')::boolean, onboarding_on),
    weekly_on = coalesce((p_values ->> 'weekly_on')::boolean, weekly_on),
    checkin_days_before = coalesce((p_values ->> 'checkin_days_before')::smallint, checkin_days_before),
    checkin_due_today = coalesce((p_values ->> 'checkin_due_today')::boolean, checkin_due_today),
    checkin_days_after = coalesce((p_values ->> 'checkin_days_after')::smallint, checkin_days_after),
    weekly_day = coalesce((p_values ->> 'weekly_day')::smallint, weekly_day),
    dev_test_list = case when p_values ? 'dev_test_list' then list else dev_test_list end,
    row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = s.id
  returning row_version into s.row_version;
  return s.row_version;
exception
  when check_violation or invalid_text_representation or numeric_value_out_of_range then
    raise exception 'bad_value' using errcode = 'P0001';
end;
$$;


create or replace function public.retry_reminder(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  s public.reminder_settings;
  old public.reminder_log;
  line public.reminder_log;
begin
  if me is null or not app.is_system_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into old from public.reminder_log l where l.id = p_id for update;
  if old.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if not (old.status = 'failed' or (old.status = 'pending' and old.created_at < now() - interval '15 minutes')) then
    raise exception 'not_failed' using errcode = 'P0001';
  end if;
  if old.retry_of is not null or exists (select 1 from public.reminder_log l where l.retry_of = old.id) then
    raise exception 'already_retried' using errcode = 'P0001';
  end if;
  select * into s from public.reminder_settings;
  -- A test email goes back to the administrator who sent it, while Paused too; every other line needs its type on
  -- and the person still to qualify (criterion 15).
  if old.step = 'test' then
    if not app.person_is_admin(old.person_id) then raise exception 'not_recipient' using errcode = 'P0001'; end if;
  else
    if not app.reminder_type_on(s, old.reminder_type) then raise exception 'paused' using errcode = 'P0001'; end if;
    if not exists (select 1 from app.reminder_recipients(old.reminder_type, old.organization_id) x where x.person_id = old.person_id) then
      raise exception 'not_recipient' using errcode = 'P0001';
    end if;
  end if;
  if old.status = 'pending' then
    update public.reminder_log set status = 'failed', reason = 'No result was recorded', finished_at = now() where id = old.id;
  end if;
  insert into public.reminder_log (person_id, email, organization_id, reminder_type, item_key, step, details, note,
                                   sent_by, sent_on, status, reason, retry_of, finished_at)
  select old.person_id, a.email, old.organization_id, old.reminder_type, old.item_key, old.step, old.details, old.note, me, app.today(),
         case when app.reminder_dev_blocked(s, a.email) then 'skipped' else 'pending' end,
         case when app.reminder_dev_blocked(s, a.email) then 'dev' end, old.id,
         case when app.reminder_dev_blocked(s, a.email) then now() end
  from public.allowed_emails a where a.person_id = old.person_id and a.revoked_at is null
  returning * into line;
  return jsonb_build_object('log_id', line.id, 'status', line.status, 'email', line.email,
    'name', (select p.display_name from public.people p where p.id = line.person_id),
    'details', line.details, 'note', line.note, 'step', line.step, 'reminder_type', line.reminder_type,
    'sender', (select p.display_name from public.people p where p.id = old.sent_by));
end;
$$;


create or replace function public.reminder_run_claim(p_key text)
returns setof jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.reminder_settings;
  today date := app.today();
  r record;
  rc record;
  step text;
  line public.reminder_log;
  summary jsonb;
begin
  if not app.reminder_run_key_ok(p_key) then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into s from public.reminder_settings;
  if not s.emails_on then return; end if;

  if app.reminder_type_on(s, 'checkin') then
    for r in
      select o.id as org, o.short_name, extract(year from g.m)::integer as y, extract(month from g.m)::integer as mo,
             app.checkin_due_on(extract(year from g.m)::integer, extract(month from g.m)::integer) as due
      from public.organizations o
      cross join generate_series(app.checkin_first_month(), date_trunc('month', today)::date - interval '1 month',
                                 interval '1 month') g(m)
      left join public.monthly_checkins c on c.organization_id = o.id
        and c.year = extract(year from g.m) and c.month = extract(month from g.m)
      where o.active and o.kind = 'ao' and coalesce(c.locked, false) = false
    loop
      step := case
        when s.checkin_days_after > 0 and today between r.due + s.checkin_days_after and r.due + s.checkin_days_after + 6 then 'overdue'
        when s.checkin_due_today and today = r.due then 'due_today'
        when s.checkin_days_before > 0 and today between r.due - s.checkin_days_before and r.due - 1 then 'due_soon'
        else null end;
      continue when step is null;
      for rc in select * from app.reminder_recipients('checkin', r.org) loop
        begin
          insert into public.reminder_log (person_id, email, organization_id, reminder_type, item_key, step, details,
                                           status, reason, finished_at)
          select rc.person_id, rc.email, r.org, 'checkin', format('checkin:%s:%s-%s', r.org, r.y, lpad(r.mo::text, 2, '0')), step,
                 jsonb_build_object('title', 'Monthly check-in for ' || trim(to_char(make_date(r.y, r.mo, 1), 'FMMonth')) || ' ' || r.y,
                   'ao', r.short_name, 'due_on', r.due,
                   'path', format('/checkins?org=%s&month=%s-%s', r.org, r.y, lpad(r.mo::text, 2, '0'))),
                 case when app.reminder_dev_blocked(s, rc.email) then 'skipped' else 'pending' end,
                 case when app.reminder_dev_blocked(s, rc.email) then 'dev' end,
                 case when app.reminder_dev_blocked(s, rc.email) then now() end
          returning * into line;
          if line.status = 'pending' then
            return next jsonb_build_object('log_id', line.id, 'name', (select p.display_name from public.people p where p.id = line.person_id),
              'email', line.email, 'reminder_type', line.reminder_type, 'step', line.step, 'details', line.details);
          end if;
        exception when unique_violation then null;
        end;
      end loop;
    end loop;
  end if;

  if app.reminder_type_on(s, 'weekly') and extract(dow from today) = s.weekly_day then
    summary := app.reminder_weekly_summary();
    for rc in select * from app.reminder_recipients('weekly', null) loop
      begin
        insert into public.reminder_log (person_id, email, reminder_type, item_key, step, details, status, reason, finished_at)
        -- One summary per calendar week (Sunday to Saturday), even if the day is changed mid-week.
        values (rc.person_id, rc.email, 'weekly', 'weekly:' || (today - extract(dow from today)::integer), 'weekly',
                summary || jsonb_build_object('title', 'Weekly reminders summary', 'week_of', today),
                case when app.reminder_dev_blocked(s, rc.email) then 'skipped' else 'pending' end,
                case when app.reminder_dev_blocked(s, rc.email) then 'dev' end,
                case when app.reminder_dev_blocked(s, rc.email) then now() end)
        returning * into line;
        if line.status = 'pending' then
          return next jsonb_build_object('log_id', line.id, 'name', rc.display_name, 'email', line.email,
            'reminder_type', 'weekly', 'step', 'weekly', 'details', line.details);
        end if;
      exception when unique_violation then null;
      end;
    end loop;
  end if;
end;
$$;


create or replace function app.reminder_item(p_type text, p_ref jsonb)
returns table (item_key text, organization_id uuid, details jsonb)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  org public.organizations;
  y integer;
  mo integer;
  sec text;
  ry public.report_years;
  pid uuid;
  item public.onboarding_items;
  who text;
begin
  if p_type = 'checkin' then
    select * into org from public.organizations o
    where o.id = (p_ref ->> 'org')::uuid and o.active and o.kind = 'ao';
    y := (p_ref ->> 'year')::integer; mo := (p_ref ->> 'month')::integer;
    if org.id is null or y is null or mo is null or mo not between 1 and 12 or y not between 2020 and 2100 then return; end if;
    return query select format('checkin:%s:%s-%s', org.id, y, lpad(mo::text, 2, '0')), org.id,
      jsonb_build_object('title', 'Monthly check-in for ' || trim(to_char(make_date(y, mo, 1), 'FMMonth')) || ' ' || y,
        'ao', org.short_name, 'due_on', app.checkin_due_on(y, mo),
        'path', format('/checkins?org=%s&month=%s-%s', org.id, y, lpad(mo::text, 2, '0')));
  elsif p_type = 'annual' then
    select * into org from public.organizations o
    where o.id = (p_ref ->> 'org')::uuid and o.active and o.kind = 'ao';
    y := (p_ref ->> 'year')::integer; sec := p_ref ->> 'section';
    select * into ry from public.report_years r where r.year = y;
    if org.id is null or ry.year is null or not (sec = any (app.report_sections())) then return; end if;
    return query select format('annual:%s:%s:%s', org.id, y, sec), org.id,
      jsonb_build_object('title', y || ' annual report: ' || case sec
        when 'data_tracking' then 'Initial data tracking' when 'compliance' then 'Volunteer leadership compliance'
        when 'reflection' then 'Organizational reflection' when 'financial_compliance' then 'Financial compliance and stewardship'
        when 'financial_planning' then 'Financial planning and budget' else 'Photos' end || ' section',
        'ao', org.short_name, 'due_on', app.local_date(ry.deadline_at),
        'path', format('/annual?org=%s&year=%s', org.id, y));
  elsif p_type = 'onboarding' then
    pid := (p_ref ->> 'person')::uuid;
    -- The AO is the one given, if the person is on a Chair-visible checklist there; otherwise the first such AO.
    select o.* into org from public.person_onboarding_groups g
    join public.onboarding_groups og on og.id = g.group_id and og.chair_visible and og.active
    join public.organizations o on o.id = g.organization_id and o.active and o.kind = 'ao'
    where g.person_id = pid
    order by (o.id::text = coalesce(p_ref ->> 'org', '')) desc, o.short_name
    limit 1;
    select * into item from public.onboarding_items i where i.id = (p_ref ->> 'item')::uuid and i.active;
    select p.display_name into who from public.people p where p.id = pid;
    -- The person must be on a Chair-visible checklist for that AO and have the item.
    if org.id is null or item.id is null or who is null
       or not exists (select 1 from public.person_onboarding_groups g join public.onboarding_groups og
                      on og.id = g.group_id and og.chair_visible and og.active
                      where g.person_id = pid and g.organization_id = org.id)
       or not exists (select 1 from public.person_onboarding_items pi where pi.person_id = pid and pi.item_id = item.id) then
      return;
    end if;
    return query select format('onboarding:%s:%s', pid, item.id), org.id,
      jsonb_build_object('title', 'Onboarding: ' || item.name || ' for ' || who,
        'ao', org.short_name, 'due_on', null, 'path', format('/onboarding?org=%s', org.id));
  end if;
end;
$$;

