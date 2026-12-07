-- Email reminders Part 2: personal reminders (docs/tasks/task-email-reminders-criteria.md, criteria 26 to 45,
-- approved by Dillon 2026-11-16 with decisions 17 to 21).
-- Each signed-in person can set their own reminders about a portal item they can see right now: a monthly check-in,
-- an annual report section, an onboarding item, or one of their own board action items. Only the owner reads or
-- changes them. The daily run sends them through the same log and sender as Part 1. Notes are never written to the
-- log or to the change history administrators read (decision 19).
--
-- Whether a person can see an item is decided by the existing rules, evaluated as that person: app.personal_item_state
-- runs as the signed-in identity. The daily run has no signed-in person, so app.personal_state_for sets the sign-in
-- claim to the reminder's owner for one call and puts the caller's claim back straight after, inside this
-- security-definer code only. The existing rules are reused unchanged; nothing is loosened.
-- No seed data and no role changes.

-- 1. Settings: the personal reminders switch (criterion 41, decision 18) -----------------------------------

alter table public.reminder_settings add column personal_on boolean not null default true;

create or replace function app.reminder_type_on(s public.reminder_settings, p_type text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select s.emails_on and case p_type
    when 'checkin' then s.checkin_on when 'annual' then s.annual_on
    when 'onboarding' then s.onboarding_on when 'weekly' then s.weekly_on
    when 'personal' then s.personal_on else false end
$$;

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
    personal_on = coalesce((p_values ->> 'personal_on')::boolean, personal_on),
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

-- 2. The log takes personal lines (criteria 33, 35) ------------------------------------------------------

alter table public.reminder_log drop constraint reminder_log_reminder_type_check;
alter table public.reminder_log add constraint reminder_log_reminder_type_check
  check (reminder_type in ('checkin', 'annual', 'onboarding', 'weekly', 'personal'));
alter table public.reminder_log drop constraint reminder_log_step_check;
alter table public.reminder_log add constraint reminder_log_step_check
  check (step in ('due_soon', 'due_today', 'overdue', 'admin', 'weekly', 'test', 'personal'));
-- Automatic role-based steps go once ever; personal lines repeat (daily, weekly), so they are left out here.
drop index public.reminder_log_auto_once;
create unique index reminder_log_auto_once on public.reminder_log (person_id, reminder_type, item_key, step)
  where sent_by is null and retry_of is null and step <> 'personal';
-- At most one personal line per person per item per Utah day (decision 21). Retries are separate lines.
create unique index reminder_log_personal_daily on public.reminder_log (person_id, item_key, sent_on)
  where step = 'personal' and retry_of is null;

-- 3. The reminders (criteria 26 to 30, 43) ---------------------------------------------------------------

create table public.personal_reminders (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people (id),
  kind text not null check (kind in ('checkin', 'annual', 'onboarding', 'action')),
  -- Which item: {org, year, month} | {org, year, section} | {person, item, org} | {id}.
  ref jsonb not null,
  item_key text not null check (length(item_key) <= 200),
  -- What the page shows when the item cannot be read right now: name, AO, due date, page path. No answers.
  details jsonb not null default '{}'::jsonb,
  start_on date not null,
  frequency text not null check (frequency in ('once', 'daily', 'weekly')),
  note text check (note is null or length(note) <= 200),
  -- sent: a "once" reminder that went out. done: the item is done. missed: a "once" reminder more than 7 days late.
  status text not null default 'active' check (status in ('active', 'paused', 'sent', 'done', 'missed', 'removed')),
  last_sent_on date,
  row_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  ended_at timestamptz,
  constraint personal_reminders_ended check ((status in ('sent', 'done', 'missed', 'removed')) = (ended_at is not null))
);
create index personal_reminders_person_idx on public.personal_reminders (person_id, created_at);
create index personal_reminders_live_idx on public.personal_reminders (person_id, item_key) where status in ('active', 'paused');

-- Change history without the note: filed with no organization (administrators only) and with the note left out.
create or replace function app.audit_personal_reminder()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.audit_events (actor_person_id, organization_id, action, table_name, record_id, before, after)
  values (app.current_person_id(), null, lower(tg_op), tg_table_name,
          case when tg_op = 'DELETE' then old.id else new.id end::text,
          case when tg_op <> 'INSERT' then to_jsonb(old) - 'note' end,
          case when tg_op <> 'DELETE' then to_jsonb(new) - 'note' end);
  return null;
end;
$$;
revoke all on function app.audit_personal_reminder() from public, anon, authenticated;

create trigger personal_reminders_audit after insert or update or delete on public.personal_reminders
  for each row execute function app.audit_personal_reminder();
create trigger zz_view_as_guard before insert or update or delete or truncate on public.personal_reminders
  for each statement execute function app.view_as_guard();

revoke all on public.personal_reminders from anon;
revoke insert, update, delete, truncate on public.personal_reminders from authenticated;
alter table public.personal_reminders enable row level security;
-- The owner only, by their real sign-in, and not while viewing as someone (criterion 32). Administrators included.
create policy personal_reminders_owner_read on public.personal_reminders for select to authenticated
  using (person_id = (select app.real_person_id()) and (select v.id from app.active_view() v) is null);

-- 4. Can this person see the item, and is it done? (criteria 27, 37, 38) -----------------------------------

-- As the current identity. state: open (visible, not done), done (visible, done or removed), hidden (cannot see).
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
      if it.item_key is null or (p_ref ->> 'year')::integer is distinct from ry or not app.can_see_reports(it.organization_id) then
        return query select 'hidden'::text, null::text, null::uuid, null::jsonb; return;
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

-- The same, for a given person (the daily run and retries). Sets the sign-in claim to that person for this one call
-- and puts the caller's claim back afterwards, also on error. A person with no sign-in account sees nothing.
create or replace function app.personal_state_for(p_person uuid, p_kind text, p_ref jsonb)
returns table (state text, item_key text, organization_id uuid, details jsonb)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  prev text := coalesce(current_setting('request.jwt.claim.sub', true), '');
  uid uuid;
begin
  select p.auth_user_id into uid from public.people p where p.id = p_person and p.stand_in_for is null;
  if uid is null then
    return query select 'hidden'::text, null::text, null::uuid, null::jsonb;
    return;
  end if;
  perform set_config('request.jwt.claim.sub', uid::text, true);
  begin
    return query select * from app.personal_item_state(p_kind, p_ref);
  exception when others then
    perform set_config('request.jwt.claim.sub', prev, true);
    raise;
  end;
  perform set_config('request.jwt.claim.sub', prev, true);
end;
$$;

-- 5. The My reminders page (criteria 26 to 30) ------------------------------------------------------------

-- True while the real person is viewing as someone: personal reminders are then neither shown nor changed.
create or replace function app.viewing_as_someone()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from app.active_view() v where v.id is not null)
$$;

-- The items the signed-in person can add a reminder about right now (open items only).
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
    select 'onboarding', jsonb_build_object('person', pi.person_id, 'item', pi.item_id, 'org', g.organization_id)
    from public.person_onboarding_items pi
    join public.person_onboarding_groups g on g.person_id = pi.person_id
    join public.onboarding_groups og on og.id = g.group_id and og.chair_visible and og.active
    join public.onboarding_group_items gi on gi.group_id = g.group_id and gi.item_id = pi.item_id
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

-- The signed-in person's own reminders, with the status as it stands now (removed ones are not listed).
create or replace function public.my_personal_reminders()
returns table (id uuid, kind text, ref jsonb, item_key text, title text, ao text, due_on date, path text,
               start_on date, frequency text, note text, status text, last_sent_on date, row_version integer, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := app.real_person_id();
  r public.personal_reminders;
  st record;
  d jsonb;
begin
  if me is null or app.viewing_as_someone() then return; end if;
  for r in select * from public.personal_reminders x where x.person_id = me and x.status <> 'removed' order by x.start_on, x.created_at loop
    d := r.details;
    status := r.status;
    if r.status in ('active', 'paused') then
      select * into st from app.personal_item_state(r.kind, r.ref);
      status := case st.state when 'open' then 'active' when 'done' then 'done' else 'paused' end;
      if st.state <> 'hidden' then d := st.details; end if;
    end if;
    id := r.id; kind := r.kind; ref := r.ref; item_key := r.item_key;
    title := d ->> 'title'; ao := d ->> 'ao'; due_on := (d ->> 'due_on')::date; path := d ->> 'path';
    start_on := r.start_on; frequency := r.frequency; note := r.note; last_sent_on := r.last_sent_on;
    row_version := r.row_version; created_at := r.created_at;
    return next;
  end loop;
end;
$$;

create or replace function app.personal_check_values(p_start date, p_frequency text, p_note text, p_old_start date)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  n text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if p_frequency is null or p_frequency not in ('once', 'daily', 'weekly') then raise exception 'bad_value' using errcode = 'P0001'; end if;
  -- A new or changed date is today or later (Utah calendar).
  if p_start is null or (p_start is distinct from p_old_start and p_start < app.today()) then
    raise exception 'bad_value' using errcode = 'P0001';
  end if;
  if n is not null and length(n) > 200 then raise exception 'note_too_long' using errcode = 'P0001'; end if;
  return n;
end;
$$;

create or replace function public.add_personal_reminder(p_kind text, p_ref jsonb, p_start date, p_frequency text, p_note text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.real_person_id();
  n text;
  st record;
  new_id uuid;
begin
  if me is null or app.viewing_as_someone() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_kind is null or p_kind not in ('checkin', 'annual', 'onboarding', 'action') then raise exception 'bad_value' using errcode = 'P0001'; end if;
  n := app.personal_check_values(p_start, p_frequency, p_note, null);
  select * into st from app.personal_item_state(p_kind, coalesce(p_ref, '{}'::jsonb));
  if st.state is distinct from 'open' then raise exception 'not_visible' using errcode = 'P0001'; end if;
  -- Serialise this person's adds so two at once cannot pass the limit together.
  perform 1 from public.people p where p.id = me for update;
  if (select count(*) from public.personal_reminders x where x.person_id = me and x.status in ('active', 'paused')) >= 20 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;
  insert into public.personal_reminders (person_id, kind, ref, item_key, details, start_on, frequency, note)
  values (me, p_kind, p_ref, st.item_key, st.details, p_start, p_frequency, n)
  returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.change_personal_reminder(p_id uuid, p_expected integer, p_start date, p_frequency text, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.real_person_id();
  r public.personal_reminders;
  n text;
  restart boolean;
begin
  if me is null or app.viewing_as_someone() then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into r from public.personal_reminders x where x.id = p_id and x.person_id = me and x.status <> 'removed' for update;
  if r.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if p_expected is null or r.row_version <> p_expected then raise exception 'conflict' using errcode = 'P0001'; end if;
  n := app.personal_check_values(p_start, p_frequency, p_note, r.start_on);
  -- A sent or missed "once" reminder given a new date or frequency starts again.
  restart := r.status in ('sent', 'missed') and (p_start is distinct from r.start_on or p_frequency is distinct from r.frequency);
  if restart then
    perform 1 from public.people p where p.id = me for update;
    if (select count(*) from public.personal_reminders x where x.person_id = me and x.status in ('active', 'paused')) >= 20 then
      raise exception 'too_many' using errcode = 'P0001';
    end if;
  end if;
  update public.personal_reminders set start_on = p_start, frequency = p_frequency, note = n,
    status = case when restart then 'active' else status end,
    ended_at = case when restart then null else ended_at end,
    last_sent_on = case when restart then null else last_sent_on end,
    row_version = row_version + 1, updated_at = now()
  where id = r.id;
end;
$$;

create or replace function public.remove_personal_reminder(p_id uuid, p_expected integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.real_person_id();
  r public.personal_reminders;
begin
  if me is null or app.viewing_as_someone() then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into r from public.personal_reminders x where x.id = p_id and x.person_id = me and x.status <> 'removed' for update;
  if r.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if p_expected is null or r.row_version <> p_expected then raise exception 'conflict' using errcode = 'P0001'; end if;
  update public.personal_reminders set status = 'removed', ended_at = now(), row_version = row_version + 1, updated_at = now()
  where id = r.id;
end;
$$;

-- 6. The daily run (criteria 35 to 38) --------------------------------------------------------------------

-- Personal reminders due today for one person and item. Returns the reminders to send, and whether today is an
-- exact scheduled day (only then is a paused or switched-off day logged as skipped).
create or replace function app.personal_due(p_person uuid, p_item text, p_today date)
returns table (ids uuid[], notes text[], exact boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(r.id order by r.created_at), '{}'),
         coalesce(array_agg(r.note order by r.created_at) filter (where r.note is not null), '{}'),
         coalesce(bool_or(r.frequency = 'daily' or (r.frequency = 'once' and p_today = r.start_on)
                          or (r.frequency = 'weekly' and extract(dow from p_today) = extract(dow from r.start_on))), false)
  from public.personal_reminders r
  where r.person_id = p_person and r.item_key = p_item and r.status = 'active' and r.start_on <= p_today
    and case r.frequency
      when 'once' then r.last_sent_on is null and p_today <= r.start_on + 7
      when 'daily' then r.last_sent_on is null or r.last_sent_on < p_today
      -- The most recent scheduled weekday on or before today; one email for it, never a backlog.
      else r.last_sent_on is null
        or r.last_sent_on < p_today - ((extract(dow from p_today)::integer - extract(dow from r.start_on)::integer + 7) % 7)
    end
$$;

-- Works out today's personal reminders and returns the lines to send now. Called only from reminder_run_claim.
create or replace function app.personal_run_claim(s public.reminder_settings, p_today date)
returns setof jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  g record;
  st record;
  due record;
  who record;
  line public.reminder_log;
  stat text;
  rsn text;
begin
  -- "Once" reminders more than 7 days past their date are Missed (decision 21).
  update public.personal_reminders set status = 'missed', ended_at = now(), updated_at = now()
  where status in ('active', 'paused') and frequency = 'once' and last_sent_on is null and start_on + 7 < p_today;

  for g in
    select r.person_id, r.item_key, (array_agg(r.kind order by r.created_at))[1] as kind,
           (array_agg(r.ref order by r.created_at))[1] as ref
    from public.personal_reminders r
    where r.status in ('active', 'paused') and r.start_on <= p_today
    group by r.person_id, r.item_key
  loop
    select * into st from app.personal_state_for(g.person_id, g.kind, g.ref);
    if st.state = 'done' then
      update public.personal_reminders set status = 'done', ended_at = now(), updated_at = now()
      where person_id = g.person_id and item_key = g.item_key and status in ('active', 'paused');
      continue;
    elsif st.state is distinct from 'open' then
      -- Lost access (decision 20): paused, and restarted by a later run once access is back.
      update public.personal_reminders set status = 'paused', updated_at = now()
      where person_id = g.person_id and item_key = g.item_key and status = 'active';
      continue;
    end if;
    update public.personal_reminders set status = 'active', details = st.details, updated_at = now()
    where person_id = g.person_id and item_key = g.item_key and status = 'paused';

    select * into due from app.personal_due(g.person_id, g.item_key, p_today);
    continue when cardinality(due.ids) = 0;
    select p.display_name, a.email into who from public.people p
    join public.allowed_emails a on a.person_id = p.id and a.revoked_at is null
    where p.id = g.person_id limit 1;
    continue when who.email is null;

    if not app.reminder_type_on(s, 'personal') then
      -- Paused or switched off: logged on scheduled days; the reminder is not used up (criterion 41).
      continue when not due.exact;
      begin
        insert into public.reminder_log (person_id, email, organization_id, reminder_type, item_key, step, details, status, reason, finished_at)
        values (g.person_id, who.email, st.organization_id, 'personal', g.item_key, 'personal', st.details, 'skipped',
                case when not s.emails_on then 'paused' else 'type_off' end, now());
      exception when unique_violation then null;
      end;
      continue;
    end if;

    stat := case when app.reminder_dev_blocked(s, who.email) then 'skipped' else 'pending' end;
    rsn := case when stat = 'skipped' then 'dev' end;
    begin
      insert into public.reminder_log (person_id, email, organization_id, reminder_type, item_key, step, details, status, reason, finished_at)
      values (g.person_id, who.email, st.organization_id, 'personal', g.item_key, 'personal', st.details, stat, rsn,
              case when stat = 'skipped' then now() end)
      returning * into line;
    exception when unique_violation then
      continue;
    end;
    -- Sent (or, on dev, skipped for the test list): these reminders are done for today; a "once" one is finished.
    update public.personal_reminders set last_sent_on = p_today, updated_at = now(),
      status = case when frequency = 'once' then 'sent' else status end,
      ended_at = case when frequency = 'once' then now() else ended_at end
    where id = any (due.ids);
    if line.status = 'pending' then
      return next jsonb_build_object('log_id', line.id, 'name', who.display_name, 'email', line.email,
        'reminder_type', 'personal', 'step', 'personal', 'details', line.details, 'notes', to_jsonb(due.notes));
    end if;
  end loop;
end;
$$;

-- Part 1's claim (as in 20261116000004) plus personal reminders. The Paused check moves into each part: the
-- role-based types already check it, and personal reminders log a skipped line when Paused (criterion 37).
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

  return query select * from app.personal_run_claim(s, today);
end;
$$;

-- 7. Retry (criterion 40): a personal line re-reads the notes from the owner's reminders on that item --------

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
    select r.kind, r.ref into st from public.personal_reminders r
    where r.person_id = old.person_id and r.item_key = old.item_key and r.status = 'active' order by r.created_at limit 1;
    if st.kind is null then raise exception 'reminder_gone' using errcode = 'P0001'; end if;
    select * into st from app.personal_state_for(old.person_id, st.kind, st.ref);
    if st.state is distinct from 'open' then raise exception 'reminder_gone' using errcode = 'P0001'; end if;
    fresh := st.details;
    select coalesce(array_agg(r.note order by r.created_at) filter (where r.note is not null), '{}') into notes
    from public.personal_reminders r where r.person_id = old.person_id and r.item_key = old.item_key and r.status = 'active';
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

-- Whether personal reminder emails are going out (On and not Paused), for the My reminders page. Nothing else from
-- the settings is shown to people who are not administrators.
create or replace function public.personal_reminders_on()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.current_person_id() is not null and coalesce((select app.reminder_type_on(s, 'personal') from public.reminder_settings s), false)
$$;
revoke all on function public.personal_reminders_on() from public, anon;
grant execute on function public.personal_reminders_on() to authenticated;

-- 8. Grants -----------------------------------------------------------------------------------------------

revoke all on function app.personal_item_state(text, jsonb), app.personal_state_for(uuid, text, jsonb),
  app.viewing_as_someone(), app.personal_check_values(date, text, text, date), app.personal_due(uuid, text, date),
  app.personal_run_claim(public.reminder_settings, date) from public, anon, authenticated;
revoke all on function public.my_reminder_items(), public.my_personal_reminders(),
  public.add_personal_reminder(text, jsonb, date, text, text), public.change_personal_reminder(uuid, integer, date, text, text),
  public.remove_personal_reminder(uuid, integer) from public, anon;
grant execute on function public.my_reminder_items(), public.my_personal_reminders(),
  public.add_personal_reminder(text, jsonb, date, text, text), public.change_personal_reminder(uuid, integer, date, text, text),
  public.remove_personal_reminder(uuid, integer) to authenticated;
