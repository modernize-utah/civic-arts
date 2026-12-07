-- Tasks 4.2 and 4.3 (approved 2026-11-10, docs/task-4-2-criteria.md and docs/task-4-3-criteria.md):
-- the annual report in the portal. Each report year has its own dates (Created, Opens, Deadline, board
-- review window, board meeting, finalized). Questions are a list per year kept by administrators, with
-- versions so answers stay on the wording they answered. Answers autosave with history and conflict
-- checks. The AO's Chair or Vice Chair (or an administrator) approves and locks each section, then signs
-- the acknowledgment and submits, which locks the report. At the Deadline the report closes; only an
-- administrator reopens one AO's report, with a reason. Writes go through functions; nothing is deleted.

-- 1. Report years and their dates (Task 4.2 decision 1) ------------------------------------------------

create table public.report_years (
  year smallint primary key check (year between 2020 and 2100),
  created_on date not null default app.today(),
  opens_at timestamptz,
  deadline_at timestamptz,
  board_review_starts_on date,
  board_review_ends_on date,
  board_meeting_on date,
  finalized_on date,
  -- Null for the year added by this migration.
  updated_by uuid references public.people (id),
  updated_at timestamptz not null default now(),
  constraint report_years_order check (opens_at is null or deadline_at is null or opens_at < deadline_at),
  constraint report_years_board check (board_review_starts_on is null or board_review_ends_on is null
                                       or board_review_starts_on <= board_review_ends_on)
);

-- The sections, in order. Every section but "agreement" is approved and locked by the chair (Task 4.3).
create or replace function app.report_sections()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['data_tracking', 'compliance', 'reflection', 'financial_compliance', 'financial_planning', 'photos']
$$;

-- 2. Questions with versions (Task 4.2 criterion 9, decision 5) ----------------------------------------

create table public.report_questions (
  id uuid primary key default gen_random_uuid(),
  year smallint not null references public.report_years (year),
  key text not null check (key ~ '^[a-z0-9_]{1,40}$'),
  version integer not null default 1 check (version >= 1),
  section text not null check (section in ('reflection', 'financial_compliance', 'financial_planning')),
  position integer not null,
  -- Shown before the title, for example "1" or "1, continued". Optional.
  label text check (label is null or length(label) <= 20),
  title text check (title is null or length(title) <= 200),
  -- The question itself. {year}, {next_year}, {fy_current}, and {fy_next} are filled in on screen.
  prompt text not null check (length(btrim(prompt)) > 0 and length(prompt) <= 2000),
  factors text[] not null default '{}' check (factors <@ array['wellness', 'impact']),
  answer_type text not null check (answer_type in ('text', 'number', 'venue_capacity', 'entries')),
  max_entries smallint check (max_entries is null or max_entries between 1 and 10),
  required boolean not null default true,
  -- Portal numbers shown beside it: attendance, volunteer_hours, goals, budget.
  shows text check (shows is null or shows in ('attendance', 'volunteer_hours', 'goals', 'budget')),
  retired_at timestamptz,
  -- Null for the questions added by this migration.
  created_by uuid references public.people (id),
  created_at timestamptz not null default now(),
  unique (year, key, version),
  constraint report_questions_entries check ((answer_type = 'entries') = (max_entries is not null))
);
create index report_questions_year_idx on public.report_questions (year, key);

-- The current version of each question in a year (not retired).
create or replace view app.current_report_questions as
  select distinct on (q.year, q.key) q.*
  from public.report_questions q
  order by q.year, q.key, q.version desc;

-- 3. Reports, answers, approvals, submissions ------------------------------------------------------------

-- One row per AO and year once anything happens: the lock, the acknowledgment, and the 2025 link.
create table public.annual_reports (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  year smallint not null references public.report_years (year),
  locked boolean not null default false,
  -- Set when an administrator reopens one AO's report after the Deadline (Task 4.3 decision 5).
  open_after_deadline boolean not null default false,
  submitted_by uuid references public.people (id),
  submitted_at timestamptz,
  ack_name text,
  ack_role text,
  ack_date date,
  -- The AO's earlier report (Google Doc), added by administrators (Task 4.2 decision 8).
  prior_report_url text check (prior_report_url is null or (prior_report_url ~ '^https://' and length(prior_report_url) <= 500)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, year)
);

create table public.report_answers (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.annual_reports (id),
  organization_id uuid not null references public.organizations (id),
  year smallint not null,
  question_key text not null,
  -- The version of the question this answer was last saved against.
  question_id uuid not null references public.report_questions (id),
  text_value text check (text_value is null or length(text_value) <= 3000),
  number_value integer check (number_value is null or number_value >= 0),
  -- entries: ["...", "..."]; venue_capacity: {"<venue id>": "capacity" | "near" | "below"}
  list_value jsonb,
  row_version integer not null default 1,
  created_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  updated_by uuid not null references public.people (id),
  updated_at timestamptz not null default now(),
  unique (report_id, question_key)
);

create table public.report_answer_history (
  id uuid primary key default gen_random_uuid(),
  answer_id uuid not null references public.report_answers (id),
  organization_id uuid not null references public.organizations (id),
  row_version integer not null,
  question_id uuid not null references public.report_questions (id),
  text_value text,
  number_value integer,
  list_value jsonb,
  changed_by uuid not null references public.people (id),
  changed_at timestamptz not null default now(),
  unique (answer_id, row_version)
);

create table public.report_section_approvals (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.annual_reports (id),
  organization_id uuid not null references public.organizations (id),
  section text not null,
  approved boolean not null,
  approved_by uuid references public.people (id),
  approved_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (report_id, section)
);

-- Every approve, unlock, submit, and reopen, with who, when, and (reopen) why.
create table public.annual_report_events (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.annual_reports (id),
  organization_id uuid not null references public.organizations (id),
  action text not null check (action in ('approved', 'unlocked', 'submitted', 'reopened')),
  section text,
  reason text check (reason is null or length(reason) <= 1000),
  actor_person_id uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  constraint annual_report_events_reason check (action <> 'reopened' or length(btrim(coalesce(reason, ''))) > 0)
);
create index annual_report_events_report_idx on public.annual_report_events (report_id);

create trigger report_years_audit after insert or update or delete on public.report_years
  for each row execute function app.audit_row();
create trigger report_questions_audit after insert or update or delete on public.report_questions
  for each row execute function app.audit_row();
create trigger annual_reports_audit after insert or update or delete on public.annual_reports
  for each row execute function app.audit_row();
create trigger report_answers_audit after insert or update or delete on public.report_answers
  for each row execute function app.audit_row();
create trigger report_answer_history_audit after insert or update or delete on public.report_answer_history
  for each row execute function app.audit_row();
create trigger report_section_approvals_audit after insert or update or delete on public.report_section_approvals
  for each row execute function app.audit_row();
create trigger annual_report_events_audit after insert or update or delete on public.annual_report_events
  for each row execute function app.audit_row();

-- 4. Who ---------------------------------------------------------------------------------------------------

-- The AO's current Chair or Vice Chair (Task 4.3 decision 1), who can also see the AO's reports.
create or replace function app.is_ao_chair(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person() and app.can_see_reports(org) and exists (
    select 1 from public.person_positions pp
    join public.organizations o on o.id = pp.organization_id and o.active and o.kind = 'ao'
    where pp.person_id = app.current_person_id() and pp.organization_id = org
      and pp.position_id in ('00000000-0000-4000-8500-000000000001', '00000000-0000-4000-8500-000000000002')
      and pp.starts_on <= app.today() and (pp.ends_on is null or pp.ends_on >= app.today())
  )
$$;

create or replace function app.can_approve_report(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person() and (app.is_system_admin() or app.is_ao_chair(org))
$$;

-- Reading an AO's report: AO members, CASWJ staff, administrators; board reviewers during the board
-- review window, submitted reports only (Phase 4 plan decision 8; Task 4.5 builds their screen).
create or replace function app.can_read_annual(org uuid, y integer)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.can_see_reports(org) or (
    app.is_board_reader() and exists (
      select 1 from public.report_years ry
      join public.annual_reports r on r.year = ry.year and r.organization_id = org and r.locked
      where ry.year = y and app.today() between ry.board_review_starts_on and ry.board_review_ends_on))
$$;

-- open: between Opens and the Deadline (or reopened after it by an administrator); preview: before
-- Opens; closed: after the Deadline; unset: dates not set yet.
create or replace function app.report_window(org uuid, y integer)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when ry.year is null or ry.opens_at is null or ry.deadline_at is null then 'unset'
    when now() < ry.opens_at then 'preview'
    when now() < ry.deadline_at then 'open'
    when coalesce(r.open_after_deadline, false) then 'open'
    else 'closed'
  end
  from (select 1) one
  left join public.report_years ry on ry.year = y
  left join public.annual_reports r on r.organization_id = org and r.year = y
$$;

-- 5. Reading --------------------------------------------------------------------------------------------

revoke all on public.report_years, public.report_questions, public.annual_reports, public.report_answers,
  public.report_answer_history, public.report_section_approvals, public.annual_report_events from anon;
revoke insert, update, delete, truncate on public.report_years, public.report_questions, public.annual_reports,
  public.report_answers, public.report_answer_history, public.report_section_approvals,
  public.annual_report_events from authenticated;
revoke all on app.current_report_questions from public, anon;
grant select on app.current_report_questions to authenticated;

alter table public.report_years enable row level security;
alter table public.report_questions enable row level security;
alter table public.annual_reports enable row level security;
alter table public.report_answers enable row level security;
alter table public.report_answer_history enable row level security;
alter table public.report_section_approvals enable row level security;
alter table public.annual_report_events enable row level security;

-- Anyone signed in and active can read the year dates and the questions (they are not personal data).
create policy report_years_read on public.report_years for select to authenticated using (app.is_active_person());
create policy report_questions_read on public.report_questions for select to authenticated using (app.is_active_person());
create policy annual_reports_read on public.annual_reports for select to authenticated
  using (app.can_read_annual(organization_id, year));
create policy report_answers_read on public.report_answers for select to authenticated
  using (app.can_read_annual(organization_id, year));
create policy report_answer_history_read on public.report_answer_history for select to authenticated
  using (app.can_see_reports(organization_id));
create policy report_section_approvals_read on public.report_section_approvals for select to authenticated
  using (app.can_see_reports(organization_id));
create policy annual_report_events_read on public.annual_report_events for select to authenticated
  using (app.can_see_reports(organization_id));

-- Photos: annual report photos join the Task 4.1 rule.
drop policy report_photos_read on public.report_photos;
create policy report_photos_read on public.report_photos for select to authenticated
  using (removed_at is null and (
    (checkin_id is not null and app.can_read_checkin(checkin_id))
    or (report_year is not null and app.can_read_annual(organization_id, report_year))
  ));

-- 6. Administrators: year dates, the question list, the 2025 link -----------------------------------------

-- Refusals: dates_order, board_order (P0001); not_allowed (42501).
create or replace function public.save_report_year(
  p_year integer, p_opens_at timestamptz, p_deadline_at timestamptz, p_board_starts date, p_board_ends date,
  p_meeting date, p_finalized date
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
begin
  if me is null or not app.is_active_person() or not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_opens_at is not null and p_deadline_at is not null and p_opens_at >= p_deadline_at then
    raise exception 'dates_order' using errcode = 'P0001';
  end if;
  if p_board_starts is not null and p_board_ends is not null and p_board_starts > p_board_ends then
    raise exception 'board_order' using errcode = 'P0001';
  end if;
  insert into public.report_years (year, opens_at, deadline_at, board_review_starts_on, board_review_ends_on,
                                   board_meeting_on, finalized_on, updated_by)
  values (p_year, p_opens_at, p_deadline_at, p_board_starts, p_board_ends, p_meeting, p_finalized, me)
  on conflict (year) do update set
    opens_at = excluded.opens_at, deadline_at = excluded.deadline_at,
    board_review_starts_on = excluded.board_review_starts_on, board_review_ends_on = excluded.board_review_ends_on,
    board_meeting_on = excluded.board_meeting_on, finalized_on = excluded.finalized_on,
    updated_by = me, updated_at = now();
  -- A new year starts as a copy of the previous year's questions (criterion 9).
  if not exists (select 1 from public.report_questions q where q.year = p_year) then
    insert into public.report_questions (year, key, version, section, position, label, title, prompt, factors,
                                         answer_type, max_entries, required, shows, created_by)
    select p_year, q.key, 1, q.section, q.position, q.label, q.title, q.prompt, q.factors, q.answer_type,
           q.max_entries, q.required, q.shows, me
    from app.current_report_questions q
    where q.year = (select max(x.year) from public.report_questions x where x.year < p_year)
      and q.retired_at is null;
  end if;
end;
$$;

-- Adds or changes a question. If anyone has answered the current version, a new version is made so their
-- answers keep the wording they answered; otherwise the current version is changed in place.
-- p_retire hides it from the list. Refusals: bad_question (P0001); not_allowed (42501).
create or replace function public.save_report_question(
  p_year integer, p_key text, p_section text, p_position integer, p_label text, p_title text, p_prompt text,
  p_factors text[], p_answer_type text, p_max_entries integer, p_required boolean, p_shows text, p_retire boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  cur public.report_questions;
  qid uuid;
begin
  if me is null or not app.is_active_person() or not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not exists (select 1 from public.report_years where year = p_year) then
    raise exception 'bad_question' using errcode = 'P0001';
  end if;
  select q.* into cur from public.report_questions q
  where q.year = p_year and q.key = p_key order by q.version desc limit 1;
  begin
    if found and not exists (select 1 from public.report_answers a where a.question_id = cur.id) then
      update public.report_questions set section = p_section, position = p_position, label = p_label,
        title = p_title, prompt = p_prompt, factors = coalesce(p_factors, '{}'), answer_type = p_answer_type,
        max_entries = p_max_entries, required = coalesce(p_required, true), shows = p_shows,
        retired_at = case when coalesce(p_retire, false) then now() end
      where id = cur.id returning id into qid;
    else
      insert into public.report_questions (year, key, version, section, position, label, title, prompt, factors,
        answer_type, max_entries, required, shows, retired_at, created_by)
      values (p_year, p_key, coalesce(cur.version, 0) + 1, p_section, p_position, p_label, p_title, p_prompt,
        coalesce(p_factors, '{}'), p_answer_type, p_max_entries, coalesce(p_required, true), p_shows,
        case when coalesce(p_retire, false) then now() end, me)
      returning id into qid;
    end if;
  exception when check_violation or not_null_violation then
    raise exception 'bad_question' using errcode = 'P0001';
  end;
  return qid;
end;
$$;

-- Finds or creates an AO's report row (no checks; callers check).
create or replace function app.annual_report_row(p_org uuid, p_year integer)
returns public.annual_reports
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.annual_reports;
begin
  if not exists (select 1 from public.organizations o where o.id = p_org and o.active and o.kind = 'ao') then
    raise exception 'not_ao' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.report_years y where y.year = p_year) then
    raise exception 'no_report_year' using errcode = 'P0001';
  end if;
  select * into r from public.annual_reports x where x.organization_id = p_org and x.year = p_year for update;
  if not found then
    begin
      insert into public.annual_reports (organization_id, year) values (p_org, p_year) returning * into r;
    exception when unique_violation then
      select * into r from public.annual_reports x where x.organization_id = p_org and x.year = p_year for update;
    end;
  end if;
  return r;
end;
$$;

create or replace function public.save_prior_report_url(p_org uuid, p_year integer, p_url text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.annual_reports;
  u text := nullif(btrim(coalesce(p_url, '')), '');
begin
  if not app.is_active_person() or not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if u is not null and (u !~ '^https://' or length(u) > 500) then raise exception 'bad_url' using errcode = 'P0001'; end if;
  r := app.annual_report_row(p_org, p_year);
  update public.annual_reports set prior_report_url = u, updated_at = now() where id = r.id;
end;
$$;

-- 7. Answers -----------------------------------------------------------------------------------------

-- Venues the AO used in the year (for capacity awareness, question 4): from its events.
create or replace function app.report_venues(p_org uuid, p_year integer)
returns table (id uuid, name text, capacity integer)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct v.id, v.name, v.capacity
  from public.program_items i join public.venues v on v.id = i.venue_id
  where i.organization_id = p_org and i.kind = 'event' and i.removed_at is null and i.cancelled_at is null
    and i.item_date between make_date(p_year, 1, 1) and make_date(p_year, 12, 31)
  order by v.name
$$;

create or replace function public.report_venues(p_org uuid, p_year integer)
returns table (id uuid, name text, capacity integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not app.can_read_annual(p_org, p_year) then raise exception 'not_allowed' using errcode = '42501'; end if;
  return query select * from app.report_venues(p_org, p_year);
end;
$$;

-- Whether an answer counts as given.
create or replace function app.answer_given(q app.current_report_questions, a public.report_answers, p_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case q.answer_type
    when 'text' then a.text_value is not null
    when 'number' then a.number_value is not null
    when 'entries' then coalesce(jsonb_array_length(a.list_value), 0) > 0
    when 'venue_capacity' then not exists (
      select 1 from app.report_venues(p_org, q.year) v
      where coalesce(a.list_value ->> v.id::text, '') = '')
  end
$$;

-- Saves one answer. p_expected is the version the screen last saw (0 for none). p_value is
-- {"text": "..."} or {"number": 12} or {"entries": ["..."]} or {"venues": {"<id>": "capacity"}}.
-- Refusals: report_conflict, report_preview, report_closed, report_unset, report_locked, section_locked,
-- bad_question, answer_too_long, value_whole_number, too_many_entries, bad_choice, not_ao, no_report_year
-- (P0001); not_allowed (42501).
create or replace function public.save_report_answer(p_org uuid, p_year integer, p_key text, p_value jsonb, p_expected integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  r public.annual_reports;
  q app.current_report_questions;
  cur public.report_answers;
  w text;
  t text;
  n numeric;
  l jsonb;
  e jsonb;
  k text;
begin
  if me is null or not app.can_enter_reports(p_org) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  r := app.annual_report_row(p_org, p_year);
  w := app.report_window(p_org, p_year);
  if w = 'preview' then raise exception 'report_preview' using errcode = 'P0001'; end if;
  if w = 'closed' then raise exception 'report_closed' using errcode = 'P0001'; end if;
  if w = 'unset' then raise exception 'report_unset' using errcode = 'P0001'; end if;
  if r.locked then raise exception 'report_locked' using errcode = 'P0001'; end if;

  select * into q from app.current_report_questions x where x.year = p_year and x.key = p_key and x.retired_at is null;
  if not found then raise exception 'bad_question' using errcode = 'P0001'; end if;
  if exists (select 1 from public.report_section_approvals s where s.report_id = r.id and s.section = q.section and s.approved) then
    raise exception 'section_locked' using errcode = 'P0001';
  end if;

  if q.answer_type = 'text' then
    t := nullif(btrim(coalesce(p_value ->> 'text', '')), '');
    if length(t) > 3000 then raise exception 'answer_too_long' using errcode = 'P0001'; end if;
  elsif q.answer_type = 'number' then
    if p_value ? 'number' and jsonb_typeof(p_value -> 'number') = 'number' then
      n := (p_value ->> 'number')::numeric;
      if n < 0 or n <> trunc(n) or n > 2147483647 then raise exception 'value_whole_number' using errcode = 'P0001'; end if;
    elsif p_value ? 'number' and jsonb_typeof(p_value -> 'number') <> 'null' then
      raise exception 'value_whole_number' using errcode = 'P0001';
    end if;
  elsif q.answer_type = 'entries' then
    l := '[]'::jsonb;
    if jsonb_typeof(p_value -> 'entries') = 'array' then
      for e in select * from jsonb_array_elements(p_value -> 'entries') loop
        if jsonb_typeof(e) <> 'string' then raise exception 'bad_choice' using errcode = 'P0001'; end if;
        if length(btrim(e #>> '{}')) > 3000 then raise exception 'answer_too_long' using errcode = 'P0001'; end if;
        if length(btrim(e #>> '{}')) > 0 then l := l || to_jsonb(btrim(e #>> '{}')); end if;
      end loop;
    end if;
    if jsonb_array_length(l) > q.max_entries then raise exception 'too_many_entries' using errcode = 'P0001'; end if;
    if jsonb_array_length(l) = 0 then l := null; end if;
  elsif q.answer_type = 'venue_capacity' then
    l := '{}'::jsonb;
    if jsonb_typeof(p_value -> 'venues') = 'object' then
      for k, e in select * from jsonb_each(p_value -> 'venues') loop
        if e is null or jsonb_typeof(e) = 'null' or (e #>> '{}') = '' then continue; end if;
        if (e #>> '{}') not in ('capacity', 'near', 'below') then raise exception 'bad_choice' using errcode = 'P0001'; end if;
        if not exists (select 1 from app.report_venues(p_org, p_year) v where v.id::text = k) then
          raise exception 'bad_choice' using errcode = 'P0001';
        end if;
        l := l || jsonb_build_object(k, e #>> '{}');
      end loop;
    end if;
    if l = '{}'::jsonb then l := null; end if;
  end if;

  select * into cur from public.report_answers a where a.report_id = r.id and a.question_key = p_key for update;
  if not found then
    if coalesce(p_expected, 0) <> 0 then raise exception 'report_conflict' using errcode = 'P0001'; end if;
    begin
      insert into public.report_answers (report_id, organization_id, year, question_key, question_id,
                                         text_value, number_value, list_value, created_by, updated_by)
      values (r.id, p_org, p_year, p_key, q.id, t, n::integer, l, me, me) returning * into cur;
    exception when unique_violation then
      raise exception 'report_conflict' using errcode = 'P0001';
    end;
  else
    if coalesce(p_expected, 0) <> cur.row_version then raise exception 'report_conflict' using errcode = 'P0001'; end if;
    update public.report_answers
    set question_id = q.id, text_value = t, number_value = n::integer, list_value = l,
        row_version = cur.row_version + 1, updated_by = me, updated_at = now()
    where id = cur.id returning * into cur;
  end if;

  insert into public.report_answer_history (answer_id, organization_id, row_version, question_id, text_value,
                                            number_value, list_value, changed_by, changed_at)
  values (cur.id, p_org, cur.row_version, cur.question_id, cur.text_value, cur.number_value, cur.list_value,
          me, cur.updated_at);
  update public.annual_reports set updated_at = now() where id = r.id;

  return jsonb_build_object('id', cur.id, 'row_version', cur.row_version, 'text', cur.text_value,
                            'number', cur.number_value, 'list', cur.list_value, 'updated_at', cur.updated_at,
                            'question_id', cur.question_id);
end;
$$;

-- 8. Section status, approval, unlock -------------------------------------------------------------------

-- Missing required answers per section (only the three question sections have answers).
create or replace function app.report_missing(p_org uuid, p_year integer, p_section text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from app.current_report_questions q
  left join public.annual_reports r on r.organization_id = p_org and r.year = p_year
  left join public.report_answers a on a.report_id = r.id and a.question_key = q.key
  where q.year = p_year and q.section = p_section and q.retired_at is null and q.required
    and not coalesce(app.answer_given(q, a, p_org), false)
$$;

-- Each section's state: approved, needs_attention (a required answer is empty), draft, not_started.
create or replace function public.report_sections_status(p_org uuid, p_year integer)
returns table (section text, status text, missing integer, approved_by uuid, approved_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not app.can_read_annual(p_org, p_year) then raise exception 'not_allowed' using errcode = '42501'; end if;
  return query
  select s.section,
    case
      when ap.approved then 'approved'
      when app.report_missing(p_org, p_year, s.section) > 0 and (
        exists (select 1 from public.report_answers a join app.current_report_questions q
                  on q.year = a.year and q.key = a.question_key and q.section = s.section
                where a.organization_id = p_org and a.year = p_year)) then 'needs_attention'
      when exists (select 1 from public.report_answers a join app.current_report_questions q
                     on q.year = a.year and q.key = a.question_key and q.section = s.section
                   where a.organization_id = p_org and a.year = p_year)
        or (s.section = 'photos' and exists (select 1 from public.report_photos p where p.organization_id = p_org
                                             and p.report_year = p_year and p.removed_at is null)) then 'draft'
      when app.report_missing(p_org, p_year, s.section) > 0 then 'not_started'
      else 'draft'
    end,
    app.report_missing(p_org, p_year, s.section),
    case when ap.approved then ap.approved_by end,
    case when ap.approved then ap.approved_at end
  from unnest(app.report_sections()) with ordinality as s(section, n)
  left join public.annual_reports r on r.organization_id = p_org and r.year = p_year
  left join public.report_section_approvals ap on ap.report_id = r.id and ap.section = s.section
  order by s.n;
end;
$$;

-- Approve and lock a section. Refusals: answers_missing, photographer_missing, already_approved,
-- report_locked, report_closed, report_preview, report_unset, bad_section (P0001); not_allowed (42501).
create or replace function public.approve_report_section(p_org uuid, p_year integer, p_section text)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  r public.annual_reports;
  w text;
  ap public.report_section_approvals;
begin
  if me is null or not app.can_approve_report(p_org) then raise exception 'not_allowed' using errcode = '42501'; end if;
  if not (p_section = any (app.report_sections())) then raise exception 'bad_section' using errcode = 'P0001'; end if;
  r := app.annual_report_row(p_org, p_year);
  if r.locked then raise exception 'report_locked' using errcode = 'P0001'; end if;
  w := app.report_window(p_org, p_year);
  if w <> 'open' then raise exception 'report_%', w using errcode = 'P0001'; end if;
  if app.report_missing(p_org, p_year, p_section) > 0 then raise exception 'answers_missing' using errcode = 'P0001'; end if;
  if p_section = 'photos' and exists (select 1 from public.report_photos p where p.organization_id = p_org
       and p.report_year = p_year and p.removed_at is null and p.photographer is null) then
    raise exception 'photographer_missing' using errcode = 'P0001';
  end if;
  select * into ap from public.report_section_approvals x where x.report_id = r.id and x.section = p_section for update;
  if found and ap.approved then raise exception 'already_approved' using errcode = 'P0001'; end if;
  insert into public.report_section_approvals (report_id, organization_id, section, approved, approved_by, approved_at)
  values (r.id, p_org, p_section, true, me, now())
  on conflict (report_id, section) do update set approved = true, approved_by = me, approved_at = now(), updated_at = now()
  returning * into ap;
  insert into public.annual_report_events (report_id, organization_id, action, section, actor_person_id)
  values (r.id, p_org, 'approved', p_section, me);
  return ap.approved_at;
end;
$$;

-- Unlock before submit (chair or administrator). Refusals: not_approved, report_locked, report_closed (P0001).
create or replace function public.unlock_report_section(p_org uuid, p_year integer, p_section text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  r public.annual_reports;
  ap public.report_section_approvals;
begin
  if me is null or not app.can_approve_report(p_org) then raise exception 'not_allowed' using errcode = '42501'; end if;
  r := app.annual_report_row(p_org, p_year);
  if r.locked then raise exception 'report_locked' using errcode = 'P0001'; end if;
  if app.report_window(p_org, p_year) <> 'open' then raise exception 'report_closed' using errcode = 'P0001'; end if;
  select * into ap from public.report_section_approvals x where x.report_id = r.id and x.section = p_section for update;
  if not found or not ap.approved then raise exception 'not_approved' using errcode = 'P0001'; end if;
  update public.report_section_approvals set approved = false, updated_at = now() where id = ap.id;
  insert into public.annual_report_events (report_id, organization_id, action, section, actor_person_id)
  values (r.id, p_org, 'unlocked', p_section, me);
end;
$$;

-- 9. Acknowledgment and submit -------------------------------------------------------------------------

-- Submit: every section approved, inside the window. The acknowledgment is filled from the signed-in
-- person (name; Chair, Vice Chair, or Administrator; today's Utah date). Refusals: sections_not_approved,
-- already_submitted, report_closed, report_preview, report_unset (P0001); not_allowed (42501).
create or replace function public.submit_annual_report(p_org uuid, p_year integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  r public.annual_reports;
  w text;
  who text;
  role_name text;
begin
  if me is null or not app.can_approve_report(p_org) then raise exception 'not_allowed' using errcode = '42501'; end if;
  r := app.annual_report_row(p_org, p_year);
  if r.locked then raise exception 'already_submitted' using errcode = 'P0001'; end if;
  w := app.report_window(p_org, p_year);
  if w <> 'open' then raise exception 'report_%', w using errcode = 'P0001'; end if;
  if exists (select 1 from unnest(app.report_sections()) s(section)
             where not exists (select 1 from public.report_section_approvals ap
                               where ap.report_id = r.id and ap.section = s.section and ap.approved)) then
    raise exception 'sections_not_approved' using errcode = 'P0001';
  end if;
  select p.display_name into who from public.people p where p.id = me;
  select pos.name into role_name
  from public.person_positions pp join public.positions pos on pos.id = pp.position_id
  where pp.person_id = me and pp.organization_id = p_org
    and pp.position_id in ('00000000-0000-4000-8500-000000000001', '00000000-0000-4000-8500-000000000002')
    and pp.starts_on <= app.today() and (pp.ends_on is null or pp.ends_on >= app.today())
  order by pos.name limit 1;
  if role_name is null then role_name := 'CASWJ administrator'; end if;

  update public.annual_reports
  set locked = true, open_after_deadline = false, submitted_by = me, submitted_at = now(),
      ack_name = who, ack_role = role_name, ack_date = app.today(), updated_at = now()
  where id = r.id returning * into r;
  insert into public.annual_report_events (report_id, organization_id, action, actor_person_id)
  values (r.id, p_org, 'submitted', me);
  return jsonb_build_object('submitted_at', r.submitted_at, 'name', r.ack_name, 'role', r.ack_role, 'date', r.ack_date);
end;
$$;

-- Administrators only, with a reason: a submitted report, or one AO's closed report after the Deadline
-- (which stays open for that AO until submitted). Sections keep their approvals until unlocked.
-- Refusals: nothing_to_reopen, reason_required (P0001); not_allowed (42501).
create or replace function public.reopen_annual_report(p_org uuid, p_year integer, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  r public.annual_reports;
  closed boolean;
begin
  if me is null or not app.is_active_person() or not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_reason, ''))) = 0 then raise exception 'reason_required' using errcode = 'P0001'; end if;
  r := app.annual_report_row(p_org, p_year);
  closed := exists (select 1 from public.report_years y where y.year = p_year and y.deadline_at <= now());
  if not r.locked and not (closed and not r.open_after_deadline) then
    raise exception 'nothing_to_reopen' using errcode = 'P0001';
  end if;
  update public.annual_reports set locked = false, open_after_deadline = closed, updated_at = now() where id = r.id;
  insert into public.annual_report_events (report_id, organization_id, action, reason, actor_person_id)
  values (r.id, p_org, 'reopened', btrim(p_reason), me);
end;
$$;

-- 10. Photos in the annual report ------------------------------------------------------------------------

create or replace function public.add_annual_photo(p_org uuid, p_year integer, p_path text, p_photographer text, p_caption text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  r public.annual_reports;
  obj record;
  ctype text;
  bytes integer;
  w text;
  pid uuid;
begin
  if me is null or not app.can_enter_reports(p_org) then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_path is null or p_path not like p_org::text || '/%' or p_path like '%..%' then
    raise exception 'photo_path' using errcode = 'P0001';
  end if;
  r := app.annual_report_row(p_org, p_year);
  w := app.report_window(p_org, p_year);
  if w <> 'open' then raise exception 'report_%', w using errcode = 'P0001'; end if;
  if r.locked then raise exception 'report_locked' using errcode = 'P0001'; end if;
  if exists (select 1 from public.report_section_approvals s where s.report_id = r.id and s.section = 'photos' and s.approved) then
    raise exception 'section_locked' using errcode = 'P0001';
  end if;
  select o.metadata, o.owner_id into obj from storage.objects o where o.bucket_id = 'report-photos' and o.name = p_path;
  if not found or obj.owner_id is distinct from auth.uid()::text then
    raise exception 'photo_missing_file' using errcode = 'P0001';
  end if;
  ctype := lower(coalesce(obj.metadata ->> 'mimetype', ''));
  bytes := coalesce((obj.metadata ->> 'size')::integer, 0);
  if ctype not in ('image/jpeg', 'image/png', 'image/heic') then raise exception 'photo_type' using errcode = 'P0001'; end if;
  if bytes <= 0 or bytes > 10485760 then raise exception 'photo_size' using errcode = 'P0001'; end if;
  insert into public.report_photos (organization_id, report_year, storage_path, content_type, byte_size,
                                    photographer, caption, added_by, updated_by)
  values (p_org, p_year, p_path, ctype, bytes, nullif(btrim(coalesce(p_photographer, '')), ''),
          nullif(btrim(coalesce(p_caption, '')), ''), me, me)
  returning id into pid;
  return pid;
end;
$$;

create or replace function app.can_change_photo(p public.report_photos)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p.removed_at is null and app.can_enter_reports(p.organization_id) and (
    (p.checkin_id is not null
      and exists (select 1 from public.monthly_checkins c where c.id = p.checkin_id and not c.locked))
    or (p.report_year is not null
      and app.report_window(p.organization_id, p.report_year) = 'open'
      and exists (select 1 from public.annual_reports r where r.organization_id = p.organization_id
                  and r.year = p.report_year and not r.locked
                  and not exists (select 1 from public.report_section_approvals s
                                  where s.report_id = r.id and s.section = 'photos' and s.approved)))
  )
$$;

-- 11. The data tracking checklist, compliance, and the numbers beside questions ----------------------------

-- Initial data tracking (Task 4.2 decision 2): each record's state from the portal.
create or replace function public.report_tracking(p_org uuid, p_year integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  y0 date := make_date(p_year, 1, 1);
  y1 date := make_date(p_year, 12, 31);
  vol boolean;
  ev integer;
  ev_att integer;
  ev_venue integer;
  next_ev integer;
  roles integer;
begin
  if not app.can_read_annual(p_org, p_year) then raise exception 'not_allowed' using errcode = '42501'; end if;
  select exists (select 1 from public.volunteer_current c join public.reporting_periods p on p.id = c.period_id
                 where c.organization_id = p_org and p.kind = 'calendar_year' and p.starts_on = y0) into vol;
  select count(*),
         count(*) filter (where exists (select 1 from public.item_values v join app.item_metrics m
                                          on m.metric_id = v.metric_id and m.role = 'attendance'
                                        where v.item_id = i.id and v.value is not null)),
         count(*) filter (where i.venue_id is not null or i.venue_other is not null)
  into ev, ev_att, ev_venue
  from public.program_items i
  where i.organization_id = p_org and i.kind = 'event' and i.removed_at is null and i.cancelled_at is null
    and i.activity_type <> 'audition' and i.item_date between y0 and y1;
  select count(*) into next_ev from public.program_items i
  where i.organization_id = p_org and i.kind = 'event' and i.removed_at is null and i.cancelled_at is null
    and i.item_date between make_date(p_year + 1, 1, 1) and make_date(p_year + 1, 12, 31);
  -- Committee roles as of January 31 of the next year.
  select count(*) into roles from public.person_positions pp
  where pp.organization_id = p_org and pp.starts_on <= make_date(p_year + 1, 1, 31)
    and (pp.ends_on is null or pp.ends_on >= make_date(p_year + 1, 1, 31));
  return jsonb_build_object(
    'volunteer_hours_imported', vol,
    'events', ev, 'events_with_attendance', ev_att, 'events_with_location', ev_venue,
    'next_year_events', next_ev, 'committee_roles', roles);
end;
$$;

-- Compliance (Task 4.2 decision 7), read only: the AO's committee members and key volunteers with their
-- conflict of interest, code of conduct and ethics, background check consent, and (once the item exists)
-- volunteer leader survey items, from the onboarding checklists that administrators keep.
create or replace function public.report_compliance(p_org uuid, p_year integer)
returns table (person_id uuid, display_name text, item text, state text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not app.can_read_annual(p_org, p_year) then raise exception 'not_allowed' using errcode = '42501'; end if;
  return query
  with people as (
    select distinct g.person_id from public.person_onboarding_groups g
    where g.organization_id = p_org
      and g.group_id in ('00000000-0000-4000-8700-000000000004', '00000000-0000-4000-8700-000000000005')
  ),
  items as (
    select i.id, i.name, i.every_year from public.onboarding_items i
    where i.active is not false and (i.id in ('00000000-0000-4000-8600-000000000006',
      '00000000-0000-4000-8600-000000000007', '00000000-0000-4000-8600-000000000008')
      or lower(i.name) like 'volunteer leader survey%')
  )
  select p.id, p.display_name, it.name,
    app.onboarding_state(it.every_year,
      (select max(c.done_on) from public.onboarding_completions c
       where c.person_id = p.id and c.item_id = it.id and c.undone_at is null and c.done_on <= make_date(p_year + 1, 1, 31)),
      least(app.today(), make_date(p_year + 1, 1, 31)))
  from people pe join public.people p on p.id = pe.person_id
  cross join items it
  order by p.display_name, it.name;
end;
$$;

-- Numbers beside questions: total attendance and events (questions 3 to 6), volunteer hours (question 2).
create or replace function public.report_numbers(p_org uuid, p_year integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  y0 date := make_date(p_year, 1, 1);
  y1 date := make_date(p_year, 12, 31);
  att numeric;
  att_n integer;
  ev integer;
  vh numeric;
  vp integer;
begin
  if not app.can_read_annual(p_org, p_year) then raise exception 'not_allowed' using errcode = '42501'; end if;
  select count(*) into ev from public.program_items i
  where i.organization_id = p_org and i.kind = 'event' and i.removed_at is null and i.cancelled_at is null
    and i.activity_type <> 'audition' and i.item_date between y0 and y1;
  select sum(v.value), count(v.value) into att, att_n
  from public.program_items i
  join public.item_values v on v.item_id = i.id
  join app.item_metrics r on r.metric_id = v.metric_id and r.role = 'attendance'
  where i.organization_id = p_org and i.kind = 'event' and i.removed_at is null and i.cancelled_at is null
    and i.activity_type <> 'audition' and i.item_date between y0 and y1 and v.value is not null;
  select sum(e.hours), count(distinct coalesce(e.volunteer_email, e.volunteer_name, e.youth_label)) into vh, vp
  from public.volunteer_entries e
  join public.volunteer_current c on c.import_id = e.import_id and c.organization_id = e.organization_id
    and c.period_id = e.period_id
  where e.organization_id = p_org and e.entry_date between y0 and y1;
  return jsonb_build_object('events', ev, 'attendance', case when att_n > 0 then att end, 'attendance_events', att_n,
                            'volunteer_hours', case when vp > 0 then vh end, 'volunteers', case when vp > 0 then vp end);
end;
$$;

-- Names for "Saved by", approvals, and submit, for readers of the organization's report.
create or replace function public.annual_people(p_org uuid)
returns table (id uuid, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name from public.people p
  where (app.can_see_reports(p_org) or app.is_board_reader())
    and (exists (select 1 from public.report_answer_history h where h.organization_id = p_org and h.changed_by = p.id)
      or exists (select 1 from public.annual_report_events e where e.organization_id = p_org and e.actor_person_id = p.id)
      or exists (select 1 from public.report_photos r where r.organization_id = p_org and r.added_by = p.id))
$$;

-- AOs the person can open annual reports for, with what they may do.
create or replace function public.my_annual_orgs(p_year integer)
returns table (id uuid, name text, short_name text, can_enter boolean, can_approve boolean, window_state text)
language sql
stable
security definer
set search_path = ''
as $$
  select o.id, o.name, o.short_name, app.can_enter_reports(o.id), app.can_approve_report(o.id),
         app.report_window(o.id, p_year)
  from public.organizations o
  where o.active and o.kind = 'ao' and app.can_read_annual(o.id, p_year)
  order by o.name
$$;

-- 12. my_access also says whether to show the Annual report page (menu only).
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
    'sees_checkins', app.is_board_reader() or exists (
      select 1 from public.organizations o where o.active and o.kind = 'ao' and app.can_see_reports(o.id)),
    'sees_annual', exists (
      select 1 from public.organizations o where o.active and o.kind = 'ao' and app.can_see_reports(o.id)),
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

-- 13. Grants -----------------------------------------------------------------------------------------------

revoke all on function app.report_sections(), app.is_ao_chair(uuid), app.can_approve_report(uuid),
  app.can_read_annual(uuid, integer), app.report_window(uuid, integer), app.report_venues(uuid, integer),
  app.answer_given(app.current_report_questions, public.report_answers, uuid),
  app.report_missing(uuid, integer, text) from public, anon;
grant execute on function app.report_sections(), app.is_ao_chair(uuid), app.can_approve_report(uuid),
  app.can_read_annual(uuid, integer), app.report_window(uuid, integer), app.report_venues(uuid, integer),
  app.answer_given(app.current_report_questions, public.report_answers, uuid),
  app.report_missing(uuid, integer, text) to authenticated;
revoke all on function app.annual_report_row(uuid, integer) from public, anon, authenticated;

revoke all on function public.save_report_year(integer, timestamptz, timestamptz, date, date, date, date),
  public.save_report_question(integer, text, text, integer, text, text, text, text[], text, integer, boolean, text, boolean),
  public.save_prior_report_url(uuid, integer, text), public.report_venues(uuid, integer),
  public.save_report_answer(uuid, integer, text, jsonb, integer), public.report_sections_status(uuid, integer),
  public.approve_report_section(uuid, integer, text), public.unlock_report_section(uuid, integer, text),
  public.submit_annual_report(uuid, integer), public.reopen_annual_report(uuid, integer, text),
  public.add_annual_photo(uuid, integer, text, text, text), public.report_tracking(uuid, integer),
  public.report_compliance(uuid, integer), public.report_numbers(uuid, integer), public.annual_people(uuid),
  public.my_annual_orgs(integer) from public, anon;
grant execute on function public.save_report_year(integer, timestamptz, timestamptz, date, date, date, date),
  public.save_report_question(integer, text, text, integer, text, text, text, text[], text, integer, boolean, text, boolean),
  public.save_prior_report_url(uuid, integer, text), public.report_venues(uuid, integer),
  public.save_report_answer(uuid, integer, text, jsonb, integer), public.report_sections_status(uuid, integer),
  public.approve_report_section(uuid, integer, text), public.unlock_report_section(uuid, integer, text),
  public.submit_annual_report(uuid, integer), public.reopen_annual_report(uuid, integer, text),
  public.add_annual_photo(uuid, integer, text, text, text), public.report_tracking(uuid, integer),
  public.report_compliance(uuid, integer), public.report_numbers(uuid, integer), public.annual_people(uuid),
  public.my_annual_orgs(integer) to authenticated;

-- 14. The 2026 report year and its questions, from the Master Annual Report template (Task 4.2 criterion
--     10; wording only, "30 days" changed to "45 days"). Dates are left for administrators to set.
--     Not personal data.

insert into public.report_years (year) values (2026) on conflict do nothing;

insert into public.report_questions (year, key, section, position, label, title, prompt, factors, answer_type,
                                     max_entries, required, shows, created_by)
select 2026, q.key, q.section, q.position, q.label, q.title, q.prompt, q.factors, q.answer_type, q.max_entries,
       true, q.shows, null
from public.report_years ry
cross join (values
  ('q01a', 'reflection', 10, '1', 'Data & Materials Submission',
   'Describe your organization''s process for submitting marketing materials, event details, and required documentation on time. What systems or practices are working well?',
   array['wellness'], 'text', null::smallint, null),
  ('q01b', 'reflection', 11, '1', null,
   'If inconsistency or delays have occurred, please explain why.', array['wellness'], 'text', null, null),
  ('q01c', 'reflection', 12, '1', null,
   'How many times in {year} did your organization submit marketing materials at least 45 days prior to an event?',
   array['wellness'], 'number', null, null),
  ('q02', 'reflection', 20, '2', 'Attendance & Volunteer Tracking',
   'Explain how your organization tracks event attendance and volunteer hours. How do you ensure this information is recorded accurately and consistently throughout the year?',
   array['wellness'], 'text', null, 'volunteer_hours'),
  ('q03', 'reflection', 30, '3', 'Event Attendance Overview',
   'Provide an estimated total attendance across all events in {year}, using the best available data. When exact counts are unavailable, provide reasonable, good-faith estimates.',
   array[]::text[], 'number', null, 'attendance'),
  ('q04', 'reflection', 40, '4', 'Capacity Awareness',
   'For each venue used in {year}, please indicate the typical seating or attendance capacity and whether events generally: sold out or reached capacity; approached capacity; or fell below expected attendance.',
   array['wellness'], 'venue_capacity', null, null),
  ('q05', 'reflection', 50, '5', 'High-Demand Events',
   'Were there events in {year} that sold out or exceeded expected attendance? If so, what factors contributed to strong attendance (e.g., programming, timing, promotion, partnerships)?',
   array['wellness', 'impact'], 'text', null, null),
  ('q06', 'reflection', 60, '6', 'Lower-Attendance Events',
   'Were there events in {year} that experienced lower-than-expected attendance? If so, what factors may have contributed (e.g., scheduling conflicts, venue size, promotion timing, external factors)?',
   array['wellness'], 'text', null, null),
  ('q07', 'reflection', 70, '7', 'Planning & Adjustment',
   'How is attendance data used to inform future decisions around venue selection, scheduling, capacity planning, and marketing efforts?',
   array['wellness'], 'text', null, null),
  ('q08', 'reflection', 80, '8', 'Data Collection Challenges',
   'What challenges has your organization encountered in collecting, tracking, or submitting program data and marketing materials in a timely manner?',
   array['wellness'], 'text', null, null),
  ('q09', 'reflection', 90, '9', 'Continuous Improvement',
   'How does your organization plan to address these challenges and improve accuracy, consistency, and timeliness of data submission moving forward?',
   array['wellness'], 'text', null, null),
  ('q10', 'reflection', 100, '10', 'CASWJ Guidance & Support',
   'Based on your responses above, in what ways could support from CASWJ leadership, staff, or other volunteers help strengthen your organization''s systems, improve timeliness of submissions, or support operational consistency? Please identify any areas where additional guidance, coordination, or shared resources would be helpful.',
   array['wellness'], 'text', null, null),
  ('q11', 'reflection', 110, '11', 'Access & Inclusion Efforts',
   'Has your organization made efforts to engage underrepresented communities or individuals with limited access to arts and cultural opportunities? Please describe these efforts and their impact.',
   array['impact'], 'text', null, null),
  ('q12', 'reflection', 120, '12', 'Success Stories & Testimonials',
   'Share one or more success stories, testimonials, or meaningful moments that reflect your program''s positive impact on participants, audiences, or the broader community.',
   array['impact'], 'entries', 3, null),
  ('q13', 'reflection', 130, '13', 'Organizational Growth & Evolution',
   'How has your organization grown or evolved over the past year? Describe any notable improvements, changes, or new approaches you have implemented.',
   array['impact'], 'text', null, null),
  ('q14', 'reflection', 140, '14', 'Goal Achievement',
   'In what ways did your organization accomplish the goals set at the beginning of {year}? What factors contributed to this progress?',
   array['impact'], 'text', null, 'goals'),
  ('q15', 'reflection', 150, '15', 'Goal Gaps & Learning',
   'In what ways did your organization fall short of its {year} goals, and what lessons were learned that will inform future planning?',
   array['impact'], 'text', null, 'goals'),
  ('q16', 'reflection', 160, '16', 'Partnerships',
   'Describe any collaborations with external entities such as local organizations, schools, government agencies, or community partners. How did these partnerships enhance your program''s reach or impact? If none, please list one collaboration partner your organization can work with in {next_year}.',
   array['impact'], 'entries', 3, null),
  ('q17a', 'reflection', 170, '17', 'Cross-Organization Collaboration ({year})',
   'List all collaborations your group engaged in with other CASWJ groups in {year}.',
   array['impact', 'wellness'], 'entries', 3, null),
  ('q17b', 'reflection', 171, '17', null,
   'How did these collaborations strengthen your programming or expand community engagement?',
   array['impact', 'wellness'], 'text', null, null),
  ('q18', 'reflection', 180, '18', 'Cross-Organizational Collaboration ({next_year})',
   'How do you plan to collaborate with other CASWJ groups in {next_year} to strengthen programming, share resources, or expand community engagement?',
   array['impact'], 'text', null, null),
  ('q19', 'reflection', 190, '19', 'Use of CASWJ Funding',
   'How has CASWJ funding supported your program''s success to date, and how do you plan to use future funding to support growth, sustainability, or expanded impact?',
   array['impact', 'wellness'], 'text', null, null),
  ('f01', 'financial_compliance', 10, '1', 'Budget Alignment & Financial Discipline',
   'How has your organization remained in alignment with the approved budget for the {fy_current} fiscal year? Please note any material variances and how they were identified and addressed.',
   array['wellness'], 'text', null, 'budget'),
  ('f02', 'financial_compliance', 20, '2', 'Financial Documentation & Timeliness',
   'Describe your organization''s process for submitting required financial forms, receipts, and documentation. How do you ensure these materials are submitted accurately and on time?',
   array['wellness'], 'text', null, null),
  ('f03a', 'financial_compliance', 30, '3', 'Compensation, Stipends & Role Clarity',
   'If any committee members or key volunteers receive stipends or compensation, how are potential conflicts of interest managed when determining compensation amounts and eligibility?',
   array['wellness'], 'text', null, null),
  ('f03b', 'financial_compliance', 31, '3', null,
   'Additionally, how does your organization ensure that leadership responsibilities, decision-making authority, and accountability remain clear and appropriate when stipends are paid?',
   array['wellness'], 'text', null, null),
  ('p02', 'financial_planning', 20, '2', 'Budget Alignment & Realism',
   'How does your proposed budget align with your organization''s anticipated programming, staffing, and operational capacity for the {fy_next} fiscal year? Please note any assumptions, risks, or known funding gaps.',
   array[]::text[], 'text', null, 'budget'),
  ('p03', 'financial_planning', 30, '3', 'Financial Sustainability Planning',
   'What financial or operational goals has your organization set to improve long-term sustainability and reduce reliance on CASWJ funding? Please describe any planned strategies such as revenue diversification, fundraising efforts, partnerships, earned income, cost controls, or capacity building.',
   array[]::text[], 'text', null, null)
) as q(key, section, position, label, title, prompt, factors, answer_type, max_entries, shows)
where ry.year = 2026
on conflict do nothing;
