-- Email reminders, Part 1 (docs/tasks/task-email-reminders-criteria.md, approved by Dillon 2026-11-15).
-- Three tables: one row of portal-wide reminder settings, the role and position ticks that say who gets which
-- reminder type, and the log of every email sent, skipped or failed. The database decides who gets what and
-- stops duplicates; the app only sends the emails it is handed and reports the result back.
-- The scheduled run has no signed-in person. It reaches the database with the public key plus a long random
-- run key, checked here against a stored hash, and can only call two functions: claim the reminders due today
-- and record each result (criterion 20). No secret database key is used. No seed data; the one settings row
-- starts with reminder emails Paused and no role ticked (decision 5, criterion 1).

-- 1. Settings (criteria 1 to 4) -------------------------------------------------------------------------

create table public.reminder_settings (
  id uuid primary key default gen_random_uuid(),
  -- Exactly one row.
  singleton boolean not null default true unique check (singleton),
  emails_on boolean not null default false,
  checkin_on boolean not null default true,
  annual_on boolean not null default true,
  onboarding_on boolean not null default true,
  weekly_on boolean not null default true,
  -- Check-in timing: first email this many days before the due date (0 = none), a "due today" email, and
  -- one overdue email this many days after the due date (0 = none).
  checkin_days_before smallint not null default 7 check (checkin_days_before between 0 and 30),
  checkin_due_today boolean not null default true,
  checkin_days_after smallint not null default 3 check (checkin_days_after between 0 and 30),
  -- Weekly administrator summary: 0 Sunday to 6 Saturday (calendar weeks run Sunday to Saturday).
  weekly_day smallint not null default 1 check (weekly_day between 0 and 6),
  -- Dev only: the addresses the dev portal may email (criterion 17). Ignored on production.
  dev_test_list text[] not null default '{}' check (cardinality(dev_test_list) <= 10),
  run_key_set_at timestamptz,
  run_key_set_by uuid references public.people (id),
  row_version integer not null default 1,
  updated_by uuid references public.people (id),
  updated_at timestamptz not null default now()
);
insert into public.reminder_settings default values;

-- 2. Who gets which type (criteria 5 to 7) ----------------------------------------------------------------

-- A tick is a row; unticking deletes it. The change history keeps both (audit trigger).
create table public.reminder_ticks (
  id uuid primary key default gen_random_uuid(),
  reminder_type text not null check (reminder_type in ('checkin', 'annual', 'onboarding', 'weekly')),
  role_id uuid references public.roles (id),
  position_id uuid references public.positions (id),
  created_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  -- Roles take check-in, annual report and weekly summary ticks; positions (Chair, Vice Chair) take onboarding.
  constraint reminder_ticks_target check (
    (role_id is not null and position_id is null and reminder_type <> 'onboarding')
    or (position_id is not null and role_id is null and reminder_type = 'onboarding')),
  unique (reminder_type, role_id),
  unique (reminder_type, position_id)
);

-- 3. The log (criteria 12, 16, 21) ------------------------------------------------------------------------

create table public.reminder_log (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people (id),
  -- The address used, kept so the log shows where it went (criterion 21).
  email text not null,
  organization_id uuid references public.organizations (id),
  reminder_type text not null check (reminder_type in ('checkin', 'annual', 'onboarding', 'weekly')),
  -- Which item: checkin:<org>:<yyyy>-<mm>, annual:<org>:<year>:<section>, onboarding:<person>:<item>, weekly:<date>.
  item_key text not null check (length(item_key) <= 200),
  step text not null check (step in ('due_soon', 'due_today', 'overdue', 'admin', 'weekly')),
  -- What the email says: item name, AO, due date and the page path. No answers and no youth data.
  details jsonb not null default '{}'::jsonb,
  note text check (note is null or length(note) <= 500),
  -- Null for the scheduled run; the administrator for "Send a reminder" and retries.
  sent_by uuid references public.people (id),
  -- The Utah day it was made (one administrator send per item per person per day).
  sent_on date not null default app.today(),
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed', 'skipped')),
  reason text check (reason is null or length(reason) <= 500),
  retry_of uuid unique references public.reminder_log (id),
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  constraint reminder_log_skip_reason check (status <> 'skipped' or reason is not null)
);
create index reminder_log_person_idx on public.reminder_log (person_id, created_at desc);
create index reminder_log_created_idx on public.reminder_log (created_at desc);
-- Each automatic step goes to each person once, ever (criteria 3 and 8). Retries are separate lines.
create unique index reminder_log_auto_once on public.reminder_log (person_id, reminder_type, item_key, step)
  where sent_by is null and retry_of is null;
-- One administrator reminder per item per person per Utah day (criterion 12). Sends refused because emails
-- were paused or the type was off do not count.
create unique index reminder_log_admin_daily on public.reminder_log (person_id, reminder_type, item_key, sent_on)
  where step = 'admin' and retry_of is null and status <> 'skipped';

-- 4. Security ---------------------------------------------------------------------------------------------

create trigger reminder_settings_audit after insert or update or delete on public.reminder_settings
  for each row execute function app.audit_row();
create trigger reminder_ticks_audit after insert or update or delete on public.reminder_ticks
  for each row execute function app.audit_row();
-- Every table keeps a change history (Phase 1 criterion 6), the log included.
create trigger reminder_log_audit after insert or update or delete on public.reminder_log
  for each row execute function app.audit_row();
create trigger zz_view_as_guard before insert or update or delete or truncate on public.reminder_settings
  for each statement execute function app.view_as_guard();
create trigger zz_view_as_guard before insert or update or delete or truncate on public.reminder_ticks
  for each statement execute function app.view_as_guard();
create trigger zz_view_as_guard before insert or update or delete or truncate on public.reminder_log
  for each statement execute function app.view_as_guard();

revoke all on public.reminder_settings, public.reminder_ticks, public.reminder_log from anon;
revoke insert, update, delete, truncate on public.reminder_settings, public.reminder_ticks, public.reminder_log
  from authenticated;
alter table public.reminder_settings enable row level security;
alter table public.reminder_ticks enable row level security;
alter table public.reminder_log enable row level security;
create policy reminder_settings_admin_read on public.reminder_settings for select to authenticated
  using ((select app.is_system_admin()));
create policy reminder_ticks_admin_read on public.reminder_ticks for select to authenticated
  using ((select app.is_system_admin()));
-- Administrators read the whole log; each person reads their own lines.
create policy reminder_log_read on public.reminder_log for select to authenticated
  using ((select app.is_system_admin()) or person_id = (select app.current_person_id()));

-- 5. Shared rules ------------------------------------------------------------------------------------------

-- The people who get a reminder type for an AO (criterion 6): a ticked role held there through an active
-- membership (for onboarding, a ticked Chair or Vice Chair position held there now), an active sign-in email,
-- and not a View-as stand-in. The type and portal-wide switches are checked by the callers.
-- For the weekly summary, p_org is ignored: ticked roles in any organization, administrators only.
create or replace function app.reminder_recipients(p_type text, p_org uuid)
returns table (person_id uuid, display_name text, email text)
language sql
stable
security definer
set search_path = ''
as $$
  with today as (select app.today() as d),
  holders as (
    select m.person_id from public.memberships m
    join public.roles r on r.id = m.role_id and r.active
    join public.organizations o on o.id = m.organization_id and o.active
    join public.reminder_ticks t on t.role_id = r.id and t.reminder_type = p_type
    cross join today
    where p_type in ('checkin', 'annual', 'weekly')
      and (p_type = 'weekly' or m.organization_id = p_org)
      and m.starts_on <= today.d and (m.ends_on is null or m.ends_on >= today.d) and m.suspended_at is null
    union
    select pp.person_id from public.person_positions pp
    join public.positions ps on ps.id = pp.position_id and ps.active and ps.sees_onboarding
    join public.organizations o on o.id = pp.organization_id and o.active and o.kind = 'ao'
    join public.reminder_ticks t on t.position_id = ps.id and t.reminder_type = 'onboarding'
    cross join today
    where p_type = 'onboarding' and pp.organization_id = p_org
      and pp.starts_on <= today.d and (pp.ends_on is null or pp.ends_on >= today.d)
      -- A position grants nothing on its own: the person also needs a current membership somewhere.
      and exists (select 1 from public.memberships m where m.person_id = pp.person_id
                  and m.starts_on <= today.d and (m.ends_on is null or m.ends_on >= today.d) and m.suspended_at is null)
  )
  select distinct p.id, p.display_name, a.email
  from holders h
  join public.people p on p.id = h.person_id and p.stand_in_for is null
  join public.allowed_emails a on a.person_id = p.id and a.revoked_at is null
  where p_type <> 'weekly' or app.person_is_admin(p.id)
$$;

-- Whether a type is switched on (criterion 1). Paused means nothing goes out.
create or replace function app.reminder_type_on(s public.reminder_settings, p_type text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select s.emails_on and case p_type
    when 'checkin' then s.checkin_on when 'annual' then s.annual_on
    when 'onboarding' then s.onboarding_on when 'weekly' then s.weekly_on else false end
$$;

-- On dev, only addresses on the test list are emailed (criterion 17). The app checks the same rule again.
create or replace function app.reminder_dev_blocked(s public.reminder_settings, p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.environment() <> 'production' and not (lower(p_email) = any (s.dev_test_list))
$$;

-- What an administrator's reminder is about, for the three item kinds (criterion 11). Returns null when the
-- item does not exist. details holds only the item's name, AO, due date and page path (criterion 14).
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
      jsonb_build_object('title', y || ' annual report, ' || initcap(replace(sec, '_', ' ')) || ' section',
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

-- 6. Settings and ticks (administrators) ------------------------------------------------------------------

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
  if s.row_version <> p_expected then raise exception 'conflict' using errcode = 'P0001'; end if;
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

create or replace function public.set_reminder_tick(p_type text, p_role uuid, p_position uuid, p_on boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
begin
  if me is null or not app.is_system_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_on then
    if p_position is not null and not exists (select 1 from public.positions p where p.id = p_position and p.sees_onboarding) then
      raise exception 'bad_value' using errcode = 'P0001';
    end if;
    insert into public.reminder_ticks (reminder_type, role_id, position_id, created_by)
    values (p_type, p_role, p_position, me)
    on conflict do nothing;
  else
    delete from public.reminder_ticks t
    where t.reminder_type = p_type and t.role_id is not distinct from p_role and t.position_id is not distinct from p_position;
  end if;
exception
  when check_violation or foreign_key_violation then raise exception 'bad_value' using errcode = 'P0001';
end;
$$;

-- A new run key: returned once to paste into Vercel as CRON_SECRET; only its hash is kept (criterion 19).
create or replace function public.new_reminder_run_key()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  k text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if me is null or not app.is_system_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  insert into app.settings (key, value) values ('reminder_run_key_sha256', encode(sha256(convert_to(k, 'UTF8')), 'hex'))
  on conflict (key) do update set value = excluded.value;
  update public.reminder_settings set run_key_set_at = now(), run_key_set_by = me;
  return k;
end;
$$;

-- 7. Administrator sends (criteria 11 and 12) -------------------------------------------------------------

-- Preview (p_send false) or send (p_send true). Returns the item, every recipient, and for each one either the
-- new log line to send, a skip, or who already sent one today.
create or replace function public.admin_reminder(p_type text, p_ref jsonb, p_note text, p_send boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  s public.reminder_settings;
  it record;
  r record;
  why text := nullif(btrim(coalesce(p_note, '')), '');
  line public.reminder_log;
  prior record;
  out jsonb := '[]'::jsonb;
  stat text;
  rsn text;
begin
  if me is null or not app.is_system_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_type not in ('checkin', 'annual', 'onboarding') then raise exception 'bad_value' using errcode = 'P0001'; end if;
  if why is not null and length(why) > 500 then raise exception 'note_too_long' using errcode = 'P0001'; end if;
  select * into it from app.reminder_item(p_type, p_ref);
  if it.item_key is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  select * into s from public.reminder_settings;

  for r in select * from app.reminder_recipients(p_type, it.organization_id) order by display_name loop
    select l.created_at, p.display_name as by_name into prior
    from public.reminder_log l join public.people p on p.id = l.sent_by
    where l.person_id = r.person_id and l.reminder_type = p_type and l.item_key = it.item_key
      and l.step = 'admin' and l.sent_on = app.today() and l.retry_of is null and l.status <> 'skipped'
    limit 1;
    stat := case when prior.created_at is not null then 'already'
                 when not app.reminder_type_on(s, p_type) then 'skipped'
                 when app.reminder_dev_blocked(s, r.email) then 'skipped'
                 else 'pending' end;
    rsn := case when stat <> 'skipped' then null
                when not s.emails_on then 'paused'
                when not app.reminder_type_on(s, p_type) then 'type_off'
                else 'dev' end;
    line := null;
    if p_send and stat <> 'already' then
      begin
        insert into public.reminder_log (person_id, email, organization_id, reminder_type, item_key, step, details, note,
                                         sent_by, status, reason, finished_at)
        values (r.person_id, r.email, it.organization_id, p_type, it.item_key, 'admin', it.details, why, me, stat, rsn,
                case when stat = 'skipped' then now() end)
        returning * into line;
      exception when unique_violation then
        -- Another administrator sent the same reminder at the same moment.
        select l.created_at, p.display_name as by_name into prior
        from public.reminder_log l join public.people p on p.id = l.sent_by
        where l.person_id = r.person_id and l.reminder_type = p_type and l.item_key = it.item_key
          and l.step = 'admin' and l.sent_on = app.today() and l.retry_of is null and l.status <> 'skipped'
        limit 1;
        stat := 'already'; rsn := null;
      end;
    end if;
    out := out || jsonb_build_object('person_id', r.person_id, 'name', r.display_name, 'email', r.email,
      'status', stat, 'reason', rsn, 'log_id', line.id,
      'already_by', prior.by_name, 'already_at', prior.created_at);
    prior := null;
  end loop;

  return jsonb_build_object('item_key', it.item_key, 'details', it.details, 'note', why,
    'sender', (select p.display_name from public.people p where p.id = me), 'recipients', out);
end;
$$;

-- Record the result of one send made by the app for an administrator (send or retry).
create or replace function public.finish_reminder(p_id uuid, p_ok boolean, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if app.current_person_id() is null or not app.is_system_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  update public.reminder_log set status = case when p_ok then 'sent' else 'failed' end,
    reason = case when p_ok then null else left(coalesce(nullif(btrim(p_reason), ''), 'Unknown problem'), 500) end,
    finished_at = now()
  where id = p_id and status = 'pending' and sent_by is not null;
  if not found then raise exception 'not_found' using errcode = 'P0001'; end if;
end;
$$;

-- Retry a failed line once (criterion 16). A line left pending for 15 minutes (the send never reported back)
-- counts as failed. Returns the new line to send.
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
  if not app.reminder_type_on(s, old.reminder_type) then raise exception 'paused' using errcode = 'P0001'; end if;
  -- The person must still qualify (criterion 15).
  if not exists (select 1 from app.reminder_recipients(old.reminder_type, old.organization_id) x where x.person_id = old.person_id) then
    raise exception 'not_recipient' using errcode = 'P0001';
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

-- 8. The scheduled run (criteria 8 to 10, 13, 20) --------------------------------------------------------

create or replace function app.reminder_run_key_ok(p_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_key is not null and length(p_key) >= 32 and exists (
    select 1 from app.settings s
    where s.key = 'reminder_run_key_sha256' and s.value = encode(sha256(convert_to(p_key, 'UTF8')), 'hex'))
$$;

-- The weekly summary's counts (criterion 13): overdue items by AO, and emails sent and failed in the last 7 days.
create or replace function app.reminder_weekly_summary()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with today as (select app.today() as d),
  aos as (select o.id, o.short_name from public.organizations o where o.active and o.kind = 'ao'),
  checkins as (
    select a.id, count(*) as n
    from aos a cross join today
    cross join lateral generate_series(app.checkin_first_month(), date_trunc('month', today.d)::date - interval '1 month',
                                       interval '1 month') g(m)
    left join public.monthly_checkins c on c.organization_id = a.id
      and c.year = extract(year from g.m) and c.month = extract(month from g.m)
    where app.checkin_status(c, extract(year from g.m)::integer, extract(month from g.m)::integer) = 'overdue'
    group by a.id
  ),
  annual as (
    select a.id, count(*) as n
    from aos a cross join today
    join public.report_years y on y.deadline_at is not null and app.local_date(y.deadline_at) < today.d
      and y.year = (select max(y2.year) from public.report_years y2)
    cross join unnest(app.report_sections()) sec
    left join public.annual_reports r on r.organization_id = a.id and r.year = y.year
    left join public.report_section_approvals ap on ap.report_id = r.id and ap.section = sec and ap.approved
    where coalesce(r.locked, false) = false and ap.id is null
    group by a.id
  ),
  onboarding as (
    select g.organization_id as id, count(distinct (pi.person_id, pi.item_id)) as n
    from public.person_onboarding_groups g
    join public.onboarding_groups og on og.id = g.group_id and og.active
    join public.person_onboarding_items pi on pi.person_id = g.person_id
    join public.onboarding_items i on i.id = pi.item_id and i.active and i.every_year
    cross join today
    where app.onboarding_state(true, (select max(c.done_on) from public.onboarding_completions c
                                     where c.person_id = pi.person_id and c.item_id = pi.item_id and c.undone_at is null),
                               today.d) = 'late'
    group by g.organization_id
  )
  select jsonb_build_object(
    'aos', coalesce((select jsonb_agg(jsonb_build_object('ao', a.short_name,
        'checkins', coalesce(c.n, 0), 'annual', coalesce(an.n, 0), 'onboarding', coalesce(ob.n, 0)) order by a.short_name)
      from aos a left join checkins c on c.id = a.id left join annual an on an.id = a.id left join onboarding ob on ob.id = a.id), '[]'::jsonb),
    'sent', (select count(*) from public.reminder_log l where l.status = 'sent' and l.created_at > now() - interval '7 days'),
    'failed', (select count(*) from public.reminder_log l where l.status = 'failed' and l.created_at > now() - interval '7 days'),
    'path', '/reminders')
$$;

-- Claim today's automatic reminders. Inserts one log line per person, item and step (the unique index makes a
-- second run that day, or a later run, add nothing), and returns the lines the app should send now.
-- Check-in steps (criteria 8 to 10): only the step that applies today is sent, never older ones; a missed
-- run is caught up within a week of the step's date.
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
        values (rc.person_id, rc.email, 'weekly', 'weekly:' || today, 'weekly',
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

-- Record the result of one scheduled send. Only lines the scheduled run made, and only while pending.
create or replace function public.reminder_run_finish(p_key text, p_id uuid, p_ok boolean, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not app.reminder_run_key_ok(p_key) then raise exception 'not_allowed' using errcode = '42501'; end if;
  update public.reminder_log set status = case when p_ok then 'sent' else 'failed' end,
    reason = case when p_ok then null else left(coalesce(nullif(btrim(p_reason), ''), 'Unknown problem'), 500) end,
    finished_at = now()
  where id = p_id and status = 'pending' and sent_by is null;
end;
$$;

-- 9. Grants -----------------------------------------------------------------------------------------------

revoke all on function app.reminder_recipients(text, uuid), app.reminder_type_on(public.reminder_settings, text),
  app.reminder_dev_blocked(public.reminder_settings, text), app.reminder_item(text, jsonb),
  app.reminder_run_key_ok(text), app.reminder_weekly_summary() from public, anon, authenticated;
revoke all on function public.save_reminder_settings(jsonb, integer), public.set_reminder_tick(text, uuid, uuid, boolean),
  public.new_reminder_run_key(), public.admin_reminder(text, jsonb, text, boolean),
  public.finish_reminder(uuid, boolean, text), public.retry_reminder(uuid) from public, anon;
grant execute on function public.save_reminder_settings(jsonb, integer), public.set_reminder_tick(text, uuid, uuid, boolean),
  public.new_reminder_run_key(), public.admin_reminder(text, jsonb, text, boolean),
  public.finish_reminder(uuid, boolean, text), public.retry_reminder(uuid) to authenticated;
-- The scheduled run signs in as nobody: the public key plus the run key, checked inside each function.
revoke all on function public.reminder_run_claim(text), public.reminder_run_finish(text, uuid, boolean, text) from public;
grant execute on function public.reminder_run_claim(text), public.reminder_run_finish(text, uuid, boolean, text) to anon, authenticated;
