-- Email reminders Part 1, follow-up (docs/tasks/task-email-reminders-criteria.md, found while building 2026-11-16).
-- 1. The email log's change history is for administrators only. The shared history trigger files a row under its
--    organization, and AO leaders read their organization's history (audit.read), which would show them other
--    people's reminder lines. This trigger files the log's history with no organization, so only administrators
--    read it, matching criterion 16 (a person sees only their own lines).
-- 2. Annual report reminders use the section names people see on the Annual report page.

create or replace function app.audit_reminder_log()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  rec jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  insert into public.audit_events (actor_person_id, organization_id, action, table_name, record_id, before, after)
  values (app.current_person_id(), null, lower(tg_op), tg_table_name, rec ->> 'id',
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return null;
end;
$$;
revoke all on function app.audit_reminder_log() from public, anon, authenticated;

drop trigger reminder_log_audit on public.reminder_log;
create trigger reminder_log_audit after insert or update or delete on public.reminder_log
  for each row execute function app.audit_reminder_log();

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
    select * into org from public.organizations o
    where o.id = (p_ref ->> 'org')::uuid and o.active and o.kind = 'ao';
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

revoke all on function app.reminder_item(text, jsonb) from public, anon, authenticated;
