-- Email reminders Part 2: code review fixes (Dillon 2026-11-16, before Checkpoint 3).
-- 1. A one-time reminder whose email failed can be retried: the run marks it Sent when it claims the line, so retry
--    also accepts a Sent once reminder that went out on the failed line's day.
-- 2. The My reminders picker lists each onboarding item once, even when the person is on two Chair-visible checklists.
-- 3. A reminder about an annual report section of a year that is no longer the current report year ends as Done
--    (Dillon's choice), instead of staying Paused and using one of the 20 places.
-- No seed data and no role changes. Grants on the replaced functions are kept.

create or replace function app.personal_item_state(p_kind text, p_ref jsonb)
returns table (state text, item_key text, organization_id uuid, details jsonb)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  today date := app.today();
  it record;
  y integer;
  mo integer;
  ry integer;
  a public.board_action_items;
  item public.onboarding_items;
  last_done date;
begin
  if p_kind not in ('checkin', 'annual', 'onboarding', 'action') then raise exception 'bad_value' using errcode = 'P0001'; end if;
  -- No sign-in, revoked email, or no current membership: nothing is visible.
  if me is null or not app.person_has_access(me) then return query select 'hidden'::text, null::text, null::uuid, null::jsonb; return; end if;
  begin
    if p_kind = 'checkin' then
      select * into it from app.reminder_item('checkin', p_ref);
      y := (p_ref ->> 'year')::integer; mo := (p_ref ->> 'month')::integer;
      -- The months Home lists: from the first check-in month to last month.
      if it.item_key is null or make_date(y, mo, 1) < app.checkin_first_month()
         or make_date(y, mo, 1) >= date_trunc('month', today)::date
         or not ((app.is_system_admin() or exists (select 1 from app.my_memberships() m where m.organization_id = it.organization_id))
                 and app.can_see_reports(it.organization_id)) then
        return query select 'hidden'::text, null::text, null::uuid, null::jsonb; return;
      end if;
      return query select case when exists (select 1 from public.monthly_checkins c where c.organization_id = it.organization_id
                                             and c.year = y and c.month = mo and c.locked) then 'done' else 'open' end,
        it.item_key, it.organization_id, it.details;
    elsif p_kind = 'annual' then
      select * into it from app.reminder_item('annual', p_ref);
      select max(r.year) into ry from public.report_years r;
      if it.item_key is null or not app.can_see_reports(it.organization_id) then
        return query select 'hidden'::text, null::text, null::uuid, null::jsonb; return;
      end if;
      -- A year that is no longer the current report year is finished for reminders (Dillon 2026-11-16).
      if (p_ref ->> 'year')::integer is distinct from ry then
        return query select 'done'::text, it.item_key, it.organization_id, it.details; return;
      end if;
      -- Done as the weekly summary counts it: the report is locked or the section approved.
      return query select case when exists (
          select 1 from public.annual_reports r where r.organization_id = it.organization_id and r.year = ry
            and (r.locked or exists (select 1 from public.report_section_approvals ap
                                     where ap.report_id = r.id and ap.section = p_ref ->> 'section' and ap.approved)))
        then 'done' else 'open' end, it.item_key, it.organization_id, it.details;
    elsif p_kind = 'onboarding' then
      select * into it from app.reminder_item('onboarding', p_ref);
      if it.item_key is null or not app.can_read_onboarding((p_ref ->> 'person')::uuid) then
        return query select 'hidden'::text, null::text, null::uuid, null::jsonb; return;
      end if;
      select * into item from public.onboarding_items i where i.id = (p_ref ->> 'item')::uuid;
      select max(c.done_on) into last_done from public.onboarding_completions c
      where c.person_id = (p_ref ->> 'person')::uuid and c.item_id = item.id and c.undone_at is null;
      return query select case when app.onboarding_state(item.every_year, last_done, today) = 'done' then 'done' else 'open' end,
        it.item_key, it.organization_id, it.details;
    else
      select * into a from public.board_action_items x where x.id = (p_ref ->> 'id')::uuid;
      if a.id is null or a.owner_id is distinct from me then
        return query select 'hidden'::text, null::text, null::uuid, null::jsonb; return;
      end if;
      return query select case when a.done_at is not null or a.removed_at is not null then 'done' else 'open' end,
        'action:' || a.id, null::uuid,
        jsonb_build_object('title', 'Board action item: ' || a.title, 'ao', 'CASWJ', 'due_on', a.due_on, 'path', '/meetings#my-actions');
    end if;
  exception when invalid_text_representation or datetime_field_overflow or numeric_value_out_of_range then
    -- A malformed reference is an item nobody can see.
    return query select 'hidden'::text, null::text, null::uuid, null::jsonb;
  end;
end;
$$;

create or replace function public.my_reminder_items()
returns table (kind text, ref jsonb, item_key text, title text, ao text, due_on date, path text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  today date := app.today();
  ry integer;
  c record;
  st record;
begin
  if me is null or app.viewing_as_someone() then return; end if;
  select max(r.year) into ry from public.report_years r;
  for c in
    select 'checkin' as k, jsonb_build_object('org', o.id, 'year', extract(year from g.m)::integer, 'month', extract(month from g.m)::integer) as r
    from public.organizations o
    cross join generate_series(app.checkin_first_month(), date_trunc('month', today)::date - interval '1 month', interval '1 month') g(m)
    where o.active and o.kind = 'ao'
    union all
    select 'annual', jsonb_build_object('org', o.id, 'year', ry, 'section', sec)
    from public.organizations o cross join unnest(app.report_sections()) sec
    where o.active and o.kind = 'ao' and ry is not null
    union all
    -- One row per person and item (the item key has no AO), even on two Chair-visible checklists.
    select 'onboarding', jsonb_build_object('person', x.person_id, 'item', x.item_id, 'org', x.organization_id)
    from (
      select distinct on (pi.person_id, pi.item_id) pi.person_id, pi.item_id, g.organization_id
      from public.person_onboarding_items pi
      join public.person_onboarding_groups g on g.person_id = pi.person_id
      join public.onboarding_groups og on og.id = g.group_id and og.chair_visible and og.active
      join public.onboarding_group_items gi on gi.group_id = g.group_id and gi.item_id = pi.item_id
      join public.organizations o on o.id = g.organization_id
      order by pi.person_id, pi.item_id, o.short_name
    ) x
    union all
    select 'action', jsonb_build_object('id', a.id)
    from public.board_action_items a where a.owner_id = me and a.removed_at is null and a.done_at is null
  loop
    select * into st from app.personal_item_state(c.k, c.r);
    if st.state = 'open' then
      kind := c.k; ref := c.r; item_key := st.item_key;
      title := st.details ->> 'title'; ao := st.details ->> 'ao';
      due_on := (st.details ->> 'due_on')::date; path := st.details ->> 'path';
      return next;
    end if;
  end loop;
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
  st record;
  notes text[];
  fresh jsonb;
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
  fresh := old.details;
  -- A test email goes back to the administrator who sent it, while Paused too; every other line needs its type on
  -- and the person still to qualify (criterion 15). A personal line needs a live reminder on an item the owner can
  -- still see that is not done; the notes are read now and handed only to the sender, never stored.
  if old.step = 'test' then
    if not app.person_is_admin(old.person_id) then raise exception 'not_recipient' using errcode = 'P0001'; end if;
  elsif old.step = 'personal' then
    if not app.reminder_type_on(s, 'personal') then raise exception 'paused' using errcode = 'P0001'; end if;
    -- Live reminders: Active ones, and a one-time reminder marked Sent when this failed line was claimed.
    select r.kind, r.ref into st from public.personal_reminders r
    where r.person_id = old.person_id and r.item_key = old.item_key
      and (r.status = 'active' or (r.status = 'sent' and r.frequency = 'once' and r.last_sent_on = old.sent_on))
    order by r.created_at limit 1;
    if st.kind is null then raise exception 'reminder_gone' using errcode = 'P0001'; end if;
    select * into st from app.personal_state_for(old.person_id, st.kind, st.ref);
    if st.state is distinct from 'open' then raise exception 'reminder_gone' using errcode = 'P0001'; end if;
    fresh := st.details;
    select coalesce(array_agg(r.note order by r.created_at) filter (where r.note is not null), '{}') into notes
    from public.personal_reminders r where r.person_id = old.person_id and r.item_key = old.item_key
      and (r.status = 'active' or (r.status = 'sent' and r.frequency = 'once' and r.last_sent_on = old.sent_on));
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
  select old.person_id, a.email, old.organization_id, old.reminder_type, old.item_key, old.step, fresh, old.note, me, app.today(),
         case when app.reminder_dev_blocked(s, a.email) then 'skipped' else 'pending' end,
         case when app.reminder_dev_blocked(s, a.email) then 'dev' end, old.id,
         case when app.reminder_dev_blocked(s, a.email) then now() end
  from public.allowed_emails a where a.person_id = old.person_id and a.revoked_at is null
  limit 1
  returning * into line;
  if line.id is null then raise exception 'not_recipient' using errcode = 'P0001'; end if;
  return jsonb_build_object('log_id', line.id, 'status', line.status, 'email', line.email,
    'name', (select p.display_name from public.people p where p.id = line.person_id),
    'details', line.details, 'note', line.note, 'step', line.step, 'reminder_type', line.reminder_type,
    'notes', case when old.step = 'personal' then to_jsonb(notes) end,
    'sender', (select p.display_name from public.people p where p.id = old.sent_by));
end;
$$;
