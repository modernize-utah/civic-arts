-- Tasks 4.4 to 4.6 (approved 2026-11-10, docs/task-4-4-criteria.md, task-4-5, task-4-6): staff review with
-- comments and replies, board review and scoring with the template's rubric, and finalized snapshots with a
-- PDF. Staff never change answers; board members see reports only during the board review window and only
-- reports marked ready; scores count only from complete scorecards of board reviewers (administrators, who
-- include the Executive Director, are shown separately and not counted, Task 4.5 decision 2). Finalized
-- reports are frozen snapshots; amendments add versions. Writes go through functions; nothing is deleted.

-- 1. Dates and roles -----------------------------------------------------------------------------------

-- The board review window is open today (Utah dates, both ends included).
create or replace function app.board_window_open(y integer)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.report_years ry where ry.year = y
                 and app.today() between ry.board_review_starts_on and ry.board_review_ends_on)
$$;

create or replace function app.board_window_closed(y integer)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.report_years ry where ry.year = y and app.today() > ry.board_review_ends_on)
$$;

-- CASWJ staff and administrators (they review; Task 4.4 decision 1).
create or replace function app.is_staff_reviewer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person() and (app.is_system_admin() or app.reads_all_orgs())
$$;

-- Board reviewers who score: holders of reports.board_read who are not administrators; administrators
-- (the Executive Director) score too but are counted apart.
create or replace function app.is_board_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person() and not app.is_system_admin() and exists (
    select 1 from public.organizations s where s.kind = 'society' and s.active and app.holds('reports.board_read', s.id))
$$;

create or replace function app.can_score()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_board_member() or (app.is_active_person() and app.is_system_admin())
$$;

-- 2. Review status on the report ------------------------------------------------------------------------

alter table public.annual_reports
  add column ready_for_board boolean not null default false,
  add column ready_by uuid references public.people (id),
  add column ready_at timestamptz,
  add column board_feedback text check (board_feedback is null or length(board_feedback) <= 6000),
  add column funding_percent numeric(5, 2) check (funding_percent is null or (funding_percent >= 0 and funding_percent <= 100)),
  add column results_updated_by uuid references public.people (id),
  add column results_updated_at timestamptz;

-- Board reviewers now read a report only when it is ready for the Board and the window is open (Task 4.4
-- criterion 6); everyone else as before.
create or replace function app.can_read_annual(org uuid, y integer)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.can_see_reports(org) or (
    app.can_score() and app.board_window_open(y) and exists (
      select 1 from public.annual_reports r
      where r.organization_id = org and r.year = y and r.locked and r.ready_for_board))
$$;

-- 3. Comments and replies (Task 4.4) ---------------------------------------------------------------------

create table public.report_comments (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.annual_reports (id),
  organization_id uuid not null references public.organizations (id),
  year smallint not null,
  section text not null,
  question_key text,
  reply_to uuid references public.report_comments (id),
  body text not null check (length(btrim(body)) > 0 and length(body) <= 3000),
  is_staff boolean not null,
  row_version integer not null default 1,
  author_id uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.people (id)
);
create index report_comments_report_idx on public.report_comments (report_id);

create table public.report_comment_history (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.report_comments (id),
  organization_id uuid not null references public.organizations (id),
  row_version integer not null,
  body text not null,
  changed_by uuid not null references public.people (id),
  changed_at timestamptz not null default now(),
  unique (comment_id, row_version)
);

-- 4. The rubric per year and scorecards (Task 4.5) ---------------------------------------------------------

create table public.rubric_criteria (
  id uuid primary key default gen_random_uuid(),
  year smallint not null references public.report_years (year),
  key text not null check (key ~ '^[a-z0-9_]{1,40}$'),
  score text not null check (score in ('wellness', 'impact')),
  position integer not null,
  title text not null check (length(title) between 1 and 200),
  prompt text not null check (length(prompt) between 1 and 1000),
  unique (year, key)
);

create table public.board_scorecards (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  year smallint not null references public.report_years (year),
  member_id uuid not null references public.people (id),
  -- Administrators (the Executive Director): shown apart, never counted.
  counted boolean not null,
  conflict boolean not null default false,
  full_funding boolean,
  rationale text check (rationale is null or length(rationale) <= 3000),
  conditions text check (conditions is null or length(conditions) <= 3000),
  priorities text check (priorities is null or length(priorities) <= 3000),
  row_version integer not null default 1,
  updated_at timestamptz not null default now(),
  unique (organization_id, year, member_id)
);

create table public.board_scores (
  id uuid primary key default gen_random_uuid(),
  scorecard_id uuid not null references public.board_scorecards (id),
  criterion_key text not null,
  score smallint not null check (score between 0 and 10),
  updated_at timestamptz not null default now(),
  unique (scorecard_id, criterion_key)
);

-- Every change to a scorecard (scores and recommendation), for the record.
create table public.board_score_history (
  id uuid primary key default gen_random_uuid(),
  scorecard_id uuid not null references public.board_scorecards (id),
  field text not null,
  value text,
  changed_by uuid not null references public.people (id),
  changed_at timestamptz not null default now()
);

-- Where each member left off (Task 4.5 criterion 3).
create table public.board_places (
  member_id uuid not null references public.people (id),
  year smallint not null references public.report_years (year),
  organization_id uuid not null references public.organizations (id),
  updated_at timestamptz not null default now(),
  primary key (member_id, year)
);

-- 5. Finalized snapshots (Task 4.6) ------------------------------------------------------------------------

create table public.annual_finals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  year smallint not null references public.report_years (year),
  version integer not null check (version >= 1),
  status text not null check (status in ('final', 'not_submitted')),
  snapshot jsonb not null,
  reason text check (reason is null or length(reason) <= 1000),
  pdf_path text,
  finalized_by uuid not null references public.people (id),
  finalized_at timestamptz not null default now(),
  unique (organization_id, year, version),
  constraint annual_finals_reason check (version = 1 or length(btrim(coalesce(reason, ''))) > 0)
);

do $$
declare t text;
begin
  foreach t in array array['report_comments', 'report_comment_history', 'rubric_criteria', 'board_scorecards',
    'board_scores', 'board_score_history', 'board_places', 'annual_finals'] loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function app.audit_row()', t || '_audit', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke insert, update, delete, truncate on public.%I from authenticated', t);
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Who reads what.
create policy report_comments_read on public.report_comments for select to authenticated
  using (app.can_read_annual(organization_id, year));
create policy report_comment_history_read on public.report_comment_history for select to authenticated
  using (app.can_see_reports(organization_id));
create policy rubric_criteria_read on public.rubric_criteria for select to authenticated using (app.is_active_person());
-- A member reads their own scorecard; administrators read all.
create policy board_scorecards_read on public.board_scorecards for select to authenticated
  using (member_id = app.current_person_id() or (app.is_active_person() and app.is_system_admin()));
create policy board_scores_read on public.board_scores for select to authenticated
  using (exists (select 1 from public.board_scorecards c where c.id = scorecard_id
                 and (c.member_id = app.current_person_id() or (app.is_active_person() and app.is_system_admin()))));
create policy board_score_history_read on public.board_score_history for select to authenticated
  using (app.is_active_person() and app.is_system_admin());
create policy board_places_read on public.board_places for select to authenticated using (member_id = app.current_person_id());
-- Finals: administrators and CASWJ staff, the AO's own members, and board reviewers (decision 3).
create policy annual_finals_read on public.annual_finals for select to authenticated
  using (app.can_see_reports(organization_id) or app.can_score());

-- 6. Staff review functions --------------------------------------------------------------------------------

-- Adds a comment (staff, on a submitted report) or a reply (staff or anyone who can see the AO's reports).
-- Refusals: not_submitted, bad_section, comment_empty, comment_too_long, resolved (P0001); not_allowed (42501).
create or replace function public.add_report_comment(p_org uuid, p_year integer, p_section text, p_question text,
                                                     p_reply_to uuid, p_body text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  r public.annual_reports;
  par public.report_comments;
  b text := btrim(coalesce(p_body, ''));
  c public.report_comments;
begin
  if me is null or not app.can_see_reports(p_org) then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into r from public.annual_reports x where x.organization_id = p_org and x.year = p_year;
  if not found or not r.locked then raise exception 'not_submitted' using errcode = 'P0001'; end if;
  if b = '' then raise exception 'comment_empty' using errcode = 'P0001'; end if;
  if length(b) > 3000 then raise exception 'comment_too_long' using errcode = 'P0001'; end if;
  if p_reply_to is null then
    if not app.is_staff_reviewer() then raise exception 'not_allowed' using errcode = '42501'; end if;
    if not (p_section = any (app.report_sections() || array['agreement'])) then raise exception 'bad_section' using errcode = 'P0001'; end if;
    insert into public.report_comments (report_id, organization_id, year, section, question_key, body, is_staff, author_id)
    values (r.id, p_org, p_year, p_section, nullif(p_question, ''), b, true, me) returning * into c;
  else
    select * into par from public.report_comments x where x.id = p_reply_to and x.report_id = r.id and x.reply_to is null;
    if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
    if par.resolved_at is not null then raise exception 'resolved' using errcode = 'P0001'; end if;
    insert into public.report_comments (report_id, organization_id, year, section, question_key, reply_to, body, is_staff, author_id)
    values (r.id, p_org, p_year, par.section, par.question_key, par.id, b, app.is_staff_reviewer(), me) returning * into c;
  end if;
  insert into public.report_comment_history (comment_id, organization_id, row_version, body, changed_by)
  values (c.id, p_org, 1, c.body, me);
  return jsonb_build_object('id', c.id, 'row_version', c.row_version, 'updated_at', c.updated_at);
end;
$$;

-- Edits one's own comment or reply until a reply follows it. Refusals: comment_conflict, has_replies,
-- comment_empty, comment_too_long, resolved (P0001); not_allowed (42501).
create or replace function public.edit_report_comment(p_id uuid, p_body text, p_expected integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  c public.report_comments;
  b text := btrim(coalesce(p_body, ''));
begin
  select * into c from public.report_comments x where x.id = p_id for update;
  if me is null or not found or c.author_id <> me or not app.can_see_reports(c.organization_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if c.resolved_at is not null then raise exception 'resolved' using errcode = 'P0001'; end if;
  if exists (select 1 from public.report_comments x where x.reply_to = c.id) then raise exception 'has_replies' using errcode = 'P0001'; end if;
  if b = '' then raise exception 'comment_empty' using errcode = 'P0001'; end if;
  if length(b) > 3000 then raise exception 'comment_too_long' using errcode = 'P0001'; end if;
  if c.row_version <> coalesce(p_expected, 0) then raise exception 'comment_conflict' using errcode = 'P0001'; end if;
  update public.report_comments set body = b, row_version = c.row_version + 1, updated_at = now() where id = c.id returning * into c;
  insert into public.report_comment_history (comment_id, organization_id, row_version, body, changed_by)
  values (c.id, c.organization_id, c.row_version, c.body, me);
  return jsonb_build_object('id', c.id, 'row_version', c.row_version, 'updated_at', c.updated_at);
end;
$$;

-- Staff mark a comment resolved (or open again). Refusals: not_allowed (42501).
create or replace function public.resolve_report_comment(p_id uuid, p_resolved boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  c public.report_comments;
begin
  select * into c from public.report_comments x where x.id = p_id and x.reply_to is null for update;
  if me is null or not found or not app.is_staff_reviewer() or not app.can_see_reports(c.organization_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  update public.report_comments
  set resolved_at = case when p_resolved then now() end, resolved_by = case when p_resolved then me end, updated_at = now()
  where id = c.id;
end;
$$;

-- Ready for the Board, or undo before the window opens. Refusals: not_submitted, window_open (P0001).
create or replace function public.set_ready_for_board(p_org uuid, p_year integer, p_ready boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  r public.annual_reports;
begin
  if me is null or not app.is_staff_reviewer() or not app.can_see_reports(p_org) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select * into r from public.annual_reports x where x.organization_id = p_org and x.year = p_year for update;
  if not found or not r.locked then raise exception 'not_submitted' using errcode = 'P0001'; end if;
  if not p_ready and (app.board_window_open(p_year) or app.board_window_closed(p_year)) then
    raise exception 'window_open' using errcode = 'P0001';
  end if;
  update public.annual_reports
  set ready_for_board = p_ready, ready_by = case when p_ready then me end, ready_at = case when p_ready then now() end,
      updated_at = now()
  where id = r.id;
end;
$$;

-- The staff review list: every AO's report for a year with its status and open comments.
create or replace function public.staff_review_list(p_year integer)
returns table (organization_id uuid, name text, short_name text, status text, open_comments integer, submitted_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not app.is_staff_reviewer() then raise exception 'not_allowed' using errcode = '42501'; end if;
  return query
  select o.id, o.name, o.short_name,
    case
      when r.id is null or not r.locked then 'not_submitted'
      when r.ready_for_board then 'ready'
      when exists (select 1 from public.report_comments c where c.report_id = r.id) then 'in_review'
      else 'submitted'
    end,
    (select count(*)::integer from public.report_comments c where c.report_id = r.id and c.reply_to is null and c.resolved_at is null),
    r.submitted_at
  from public.organizations o
  left join public.annual_reports r on r.organization_id = o.id and r.year = p_year
  where o.active and o.kind = 'ao'
  order by o.name;
end;
$$;

-- 7. Board scoring functions --------------------------------------------------------------------------------

create or replace function app.scorecard_for(p_org uuid, p_year integer, me uuid)
returns public.board_scorecards
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.board_scorecards;
begin
  if not app.can_score() or not app.board_window_open(p_year) then
    if app.can_score() and app.board_window_closed(p_year) then raise exception 'window_closed' using errcode = 'P0001'; end if;
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not exists (select 1 from public.annual_reports r where r.organization_id = p_org and r.year = p_year
                 and r.locked and r.ready_for_board) then
    raise exception 'not_ready' using errcode = 'P0001';
  end if;
  select * into c from public.board_scorecards x where x.organization_id = p_org and x.year = p_year and x.member_id = me for update;
  if not found then
    insert into public.board_scorecards (organization_id, year, member_id, counted)
    values (p_org, p_year, me, not app.is_system_admin()) returning * into c;
  end if;
  return c;
end;
$$;

-- One score, 0 to 10, or null to clear. Refusals: window_closed, not_ready, bad_criterion, bad_score,
-- conflict_marked (P0001); not_allowed (42501).
create or replace function public.save_board_score(p_org uuid, p_year integer, p_criterion text, p_score integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  c public.board_scorecards;
begin
  if me is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  c := app.scorecard_for(p_org, p_year, me);
  if c.conflict then raise exception 'conflict_marked' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.rubric_criteria k where k.year = p_year and k.key = p_criterion) then
    raise exception 'bad_criterion' using errcode = 'P0001';
  end if;
  if p_score is not null and (p_score < 0 or p_score > 10) then raise exception 'bad_score' using errcode = 'P0001'; end if;
  if p_score is null then
    delete from public.board_scores s where s.scorecard_id = c.id and s.criterion_key = p_criterion;
  else
    insert into public.board_scores (scorecard_id, criterion_key, score) values (c.id, p_criterion, p_score)
    on conflict (scorecard_id, criterion_key) do update set score = excluded.score, updated_at = now();
  end if;
  insert into public.board_score_history (scorecard_id, field, value, changed_by) values (c.id, p_criterion, p_score::text, me);
  update public.board_scorecards set updated_at = now() where id = c.id;
  return jsonb_build_object('scored', (select count(*) from public.board_scores s where s.scorecard_id = c.id), 'updated_at', now());
end;
$$;

-- Conflict of interest (decision 5) and the recommendation fields (full_funding, rationale, conditions,
-- priorities). Refusals as above, plus recommendation_conflict, too_long (P0001).
create or replace function public.save_board_card(p_org uuid, p_year integer, p_field text, p_value text, p_expected integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  c public.board_scorecards;
  v text := nullif(btrim(coalesce(p_value, '')), '');
begin
  if me is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  c := app.scorecard_for(p_org, p_year, me);
  if p_expected is not null and c.row_version <> p_expected then raise exception 'recommendation_conflict' using errcode = 'P0001'; end if;
  if length(v) > 3000 then raise exception 'too_long' using errcode = 'P0001'; end if;
  if p_field = 'conflict' then
    update public.board_scorecards set conflict = coalesce(v = 'true', false) where id = c.id;
  elsif p_field = 'full_funding' then
    if v is not null and v not in ('true', 'false') then raise exception 'bad_value' using errcode = 'P0001'; end if;
    update public.board_scorecards set full_funding = v::boolean where id = c.id;
  elsif p_field = 'rationale' then update public.board_scorecards set rationale = v where id = c.id;
  elsif p_field = 'conditions' then update public.board_scorecards set conditions = v where id = c.id;
  elsif p_field = 'priorities' then update public.board_scorecards set priorities = v where id = c.id;
  else raise exception 'bad_value' using errcode = 'P0001';
  end if;
  update public.board_scorecards set row_version = row_version + 1, updated_at = now() where id = c.id returning * into c;
  insert into public.board_score_history (scorecard_id, field, value, changed_by) values (c.id, p_field, v, me);
  return jsonb_build_object('row_version', c.row_version, 'updated_at', c.updated_at);
end;
$$;

create or replace function public.save_board_place(p_year integer, p_org uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
begin
  if me is null or not app.can_score() then raise exception 'not_allowed' using errcode = '42501'; end if;
  insert into public.board_places (member_id, year, organization_id) values (me, p_year, p_org)
  on conflict (member_id, year) do update set organization_id = excluded.organization_id, updated_at = now();
end;
$$;

-- Reports ready for the Board this year, for the board screen (window open) or the results (administrators).
create or replace function public.board_review_list(p_year integer)
returns table (organization_id uuid, name text, short_name text, my_scored integer, my_conflict boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
begin
  if not (app.can_score() and (app.board_window_open(p_year) or app.board_window_closed(p_year) or app.is_system_admin())) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  return query
  select o.id, o.name, o.short_name,
    coalesce((select count(*)::integer from public.board_scorecards c join public.board_scores s on s.scorecard_id = c.id
              where c.organization_id = o.id and c.year = p_year and c.member_id = me), 0),
    coalesce((select c.conflict from public.board_scorecards c where c.organization_id = o.id and c.year = p_year and c.member_id = me), false)
  from public.organizations o
  join public.annual_reports r on r.organization_id = o.id and r.year = p_year and r.locked and r.ready_for_board
  where o.active and o.kind = 'ao'
  order by o.name;
end;
$$;

-- Averages for one AO (Task 4.5 criterion 5 and 9). Complete, counted, non-conflict scorecards only.
-- Administrators always; board reviewers once the window has closed (decision 3). Individual scores are in
-- board_scorecards and board_scores, readable by administrators only.
create or replace function public.board_results(p_org uuid, p_year integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  n_crit integer;
  result jsonb;
begin
  if not ((app.is_active_person() and app.is_system_admin()) or (app.can_score() and app.board_window_closed(p_year))) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select count(*) into n_crit from public.rubric_criteria k where k.year = p_year;
  with complete as (
    select c.* from public.board_scorecards c
    where c.organization_id = p_org and c.year = p_year and c.counted and not c.conflict
      and (select count(*) from public.board_scores s where s.scorecard_id = c.id) = n_crit and n_crit > 0
  ),
  per_card as (
    select c.id,
      avg(s.score) filter (where k.score = 'wellness') as wellness,
      avg(s.score) filter (where k.score = 'impact') as impact
    from complete c join public.board_scores s on s.scorecard_id = c.id
    join public.rubric_criteria k on k.year = p_year and k.key = s.criterion_key
    group by c.id
  )
  select jsonb_build_object(
    'members_counted', (select count(*) from complete),
    'criteria', coalesce((select jsonb_object_agg(x.key, x.avg_score) from (
                          select k.key, round(avg(s.score)::numeric, 1) as avg_score
                          from complete c join public.board_scores s on s.scorecard_id = c.id
                          join public.rubric_criteria k on k.year = p_year and k.key = s.criterion_key
                          group by k.key) x), '{}'::jsonb),
    'wellness', (select round(avg(wellness)::numeric, 1) from per_card),
    'impact', (select round(avg(impact)::numeric, 1) from per_card),
    'overall', (select round((0.4 * avg(wellness) + 0.6 * avg(impact))::numeric, 1) from per_card)
  ) into result;
  return result;
end;
$$;

-- Administrators record the Board's summarized feedback and funding percentage after the meeting.
create or replace function public.save_board_results(p_org uuid, p_year integer, p_feedback text, p_percent numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
begin
  if me is null or not app.is_active_person() or not app.is_system_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_percent is not null and (p_percent < 0 or p_percent > 100) then raise exception 'bad_percent' using errcode = 'P0001'; end if;
  if length(coalesce(p_feedback, '')) > 6000 then raise exception 'too_long' using errcode = 'P0001'; end if;
  update public.annual_reports
  set board_feedback = nullif(btrim(coalesce(p_feedback, '')), ''), funding_percent = p_percent,
      results_updated_by = me, results_updated_at = now(), updated_at = now()
  where organization_id = p_org and year = p_year;
  if not found then raise exception 'not_submitted' using errcode = 'P0001'; end if;
end;
$$;

-- Names for comments and the results screen.
create or replace function public.review_people(p_org uuid)
returns table (id uuid, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name from public.people p
  where (app.can_see_reports(p_org) or app.can_score())
    and (exists (select 1 from public.report_comments c where c.organization_id = p_org and (c.author_id = p.id or c.resolved_by = p.id))
      or (app.is_active_person() and app.is_system_admin()
          and exists (select 1 from public.board_scorecards s where s.organization_id = p_org and s.member_id = p.id)))
$$;

-- 8. Finalizing (Task 4.6) ---------------------------------------------------------------------------------

-- Builds the snapshot from what the report shows now. Board results are the averages, feedback, and funding
-- percentage only (decision 2), never individual scores.
create or replace function app.build_snapshot(p_org uuid, p_year integer)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'organization', (select jsonb_build_object('id', o.id, 'name', o.name, 'short_name', o.short_name) from public.organizations o where o.id = p_org),
    'year', p_year,
    'dates', (select to_jsonb(ry) - 'updated_by' from public.report_years ry where ry.year = p_year),
    'report', (select jsonb_build_object('locked', r.locked, 'submitted_at', r.submitted_at, 'ack_name', r.ack_name,
                 'ack_role', r.ack_role, 'ack_date', r.ack_date, 'prior_report_url', r.prior_report_url)
               from public.annual_reports r where r.organization_id = p_org and r.year = p_year),
    'questions', coalesce((select jsonb_agg(jsonb_build_object('key', q.key, 'version', q.version, 'section', q.section,
                   'position', q.position, 'label', q.label, 'title', q.title, 'prompt', q.prompt, 'factors', q.factors,
                   'answer_type', q.answer_type, 'max_entries', q.max_entries, 'required', q.required) order by q.section, q.position)
                 from app.current_report_questions q where q.year = p_year and q.retired_at is null), '[]'::jsonb),
    'answers', coalesce((select jsonb_object_agg(a.question_key, jsonb_build_object('text', a.text_value, 'number', a.number_value,
                 'list', a.list_value, 'question_id', a.question_id, 'updated_at', a.updated_at))
               from public.report_answers a where a.organization_id = p_org and a.year = p_year), '{}'::jsonb),
    'venues', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'name', v.name, 'capacity', v.capacity)) from app.report_venues(p_org, p_year) v), '[]'::jsonb),
    'sections', coalesce((select jsonb_object_agg(s.section, jsonb_build_object('approved', s.approved, 'approved_at', s.approved_at,
                   'approved_by', (select p.display_name from public.people p where p.id = s.approved_by)))
                 from public.report_section_approvals s join public.annual_reports r on r.id = s.report_id
                 where r.organization_id = p_org and r.year = p_year), '{}'::jsonb),
    'photos', coalesce((select jsonb_agg(jsonb_build_object('path', ph.storage_path, 'type', ph.content_type,
                 'photographer', ph.photographer, 'caption', ph.caption) order by ph.added_at)
               from public.report_photos ph where ph.organization_id = p_org and ph.report_year = p_year and ph.removed_at is null), '[]'::jsonb),
    'tracking', public.report_tracking(p_org, p_year),
    'numbers', public.report_numbers(p_org, p_year),
    'compliance', coalesce((select jsonb_agg(jsonb_build_object('name', c.display_name, 'item', c.item, 'state', c.state))
                  from public.report_compliance(p_org, p_year) c), '[]'::jsonb),
    'rubric', coalesce((select jsonb_agg(jsonb_build_object('key', k.key, 'score', k.score, 'title', k.title, 'prompt', k.prompt) order by k.score desc, k.position)
                from public.rubric_criteria k where k.year = p_year), '[]'::jsonb),
    'board', jsonb_build_object('results', public.board_results(p_org, p_year),
               'feedback', (select r.board_feedback from public.annual_reports r where r.organization_id = p_org and r.year = p_year),
               'funding_percent', (select r.funding_percent from public.annual_reports r where r.organization_id = p_org and r.year = p_year))
  )
$$;

-- Finalize (version 1) or amend (a new version with a reason). On or after the finalized date.
-- Refusals: too_early, reason_required, already_final (P0001); not_allowed (42501).
create or replace function public.finalize_annual_report(p_org uuid, p_year integer, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  ry public.report_years;
  r public.annual_reports;
  v integer;
  f public.annual_finals;
begin
  if me is null or not app.is_active_person() or not app.is_system_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into ry from public.report_years where year = p_year;
  if not found or ry.finalized_on is null or app.today() < ry.finalized_on then raise exception 'too_early' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.organizations o where o.id = p_org and o.kind = 'ao') then raise exception 'not_allowed' using errcode = '42501'; end if;
  select coalesce(max(x.version), 0) + 1 into v from public.annual_finals x where x.organization_id = p_org and x.year = p_year;
  if v > 1 and length(btrim(coalesce(p_reason, ''))) = 0 then raise exception 'reason_required' using errcode = 'P0001'; end if;
  select * into r from public.annual_reports x where x.organization_id = p_org and x.year = p_year;
  insert into public.annual_finals (organization_id, year, version, status, snapshot, reason, finalized_by)
  values (p_org, p_year, v, case when r.locked then 'final' else 'not_submitted' end,
          app.build_snapshot(p_org, p_year), nullif(btrim(coalesce(p_reason, '')), ''), me)
  returning * into f;
  return jsonb_build_object('id', f.id, 'version', f.version, 'status', f.status, 'finalized_at', f.finalized_at);
end;
$$;

-- Records the PDF made from a snapshot (administrators). The file is in the private bucket final-reports.
create or replace function public.set_final_pdf(p_final uuid, p_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not app.is_active_person() or not app.is_system_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'final-reports' and o.name = p_path) then
    raise exception 'pdf_missing' using errcode = 'P0001';
  end if;
  update public.annual_finals set pdf_path = p_path where id = p_final and pdf_path is null;
  if not found then raise exception 'pdf_set' using errcode = 'P0001'; end if;
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('final-reports', 'final-reports', false, 52428800, array['application/pdf'])
on conflict (id) do nothing;

create policy final_reports_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'final-reports' and app.is_active_person() and app.is_system_admin());
create policy final_reports_read on storage.objects for select to authenticated
  using (bucket_id = 'final-reports' and exists (select 1 from public.annual_finals f where f.pdf_path = name));

-- Finalized report photos stay readable to everyone who can read the final.
drop policy report_photos_read on public.report_photos;
create policy report_photos_read on public.report_photos for select to authenticated
  using (removed_at is null and (
    (checkin_id is not null and app.can_read_checkin(checkin_id))
    or (report_year is not null and (app.can_read_annual(organization_id, report_year)
        or exists (select 1 from public.annual_finals f where f.organization_id = report_photos.organization_id
                   and f.year = report_photos.report_year and (app.can_see_reports(f.organization_id) or app.can_score()))))
  ));

-- 9. my_access: the Staff review, Board review, and results pages (menu only). ---------------------------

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
    'sees_staff_review', app.is_staff_reviewer(),
    'sees_board', app.can_score(),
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

-- 10. Grants -----------------------------------------------------------------------------------------------

revoke all on function app.board_window_open(integer), app.board_window_closed(integer), app.is_staff_reviewer(),
  app.is_board_member(), app.can_score() from public, anon;
grant execute on function app.board_window_open(integer), app.board_window_closed(integer), app.is_staff_reviewer(),
  app.is_board_member(), app.can_score() to authenticated;
revoke all on function app.scorecard_for(uuid, integer, uuid), app.build_snapshot(uuid, integer) from public, anon, authenticated;

revoke all on function public.add_report_comment(uuid, integer, text, text, uuid, text),
  public.edit_report_comment(uuid, text, integer), public.resolve_report_comment(uuid, boolean),
  public.set_ready_for_board(uuid, integer, boolean), public.staff_review_list(integer),
  public.save_board_score(uuid, integer, text, integer), public.save_board_card(uuid, integer, text, text, integer),
  public.save_board_place(integer, uuid), public.board_review_list(integer), public.board_results(uuid, integer),
  public.save_board_results(uuid, integer, text, numeric), public.review_people(uuid),
  public.finalize_annual_report(uuid, integer, text), public.set_final_pdf(uuid, text) from public, anon;
grant execute on function public.add_report_comment(uuid, integer, text, text, uuid, text),
  public.edit_report_comment(uuid, text, integer), public.resolve_report_comment(uuid, boolean),
  public.set_ready_for_board(uuid, integer, boolean), public.staff_review_list(integer),
  public.save_board_score(uuid, integer, text, integer), public.save_board_card(uuid, integer, text, text, integer),
  public.save_board_place(integer, uuid), public.board_review_list(integer), public.board_results(uuid, integer),
  public.save_board_results(uuid, integer, text, numeric), public.review_people(uuid),
  public.finalize_annual_report(uuid, integer, text), public.set_final_pdf(uuid, text) to authenticated;

-- 11. The 2026 rubric, from the template's Board Member Rubric (read 2026-11-10). Not personal data.
insert into public.rubric_criteria (year, key, score, position, title, prompt)
select 2026, k.key, k.score, k.position, k.title, k.prompt from (values
  ('w_timeliness', 'wellness', 1, 'Timeliness of Submissions & Compliance', 'How consistently did the organization submit required materials (marketing assets, event details, reports, compliance items) on time and in accordance with CASWJ standards?'),
  ('w_data', 'wellness', 2, 'Program Data & Metrics Reliability', 'How accurate, complete, and consistent was the organization''s reporting of volunteer hours, attendance, event locations, and required tracking data?'),
  ('w_financial', 'wellness', 3, 'Financial Discipline & Stewardship', 'How well did the organization operate within its approved budget, submit financial documentation on time, and demonstrate responsible financial oversight?'),
  ('w_attendance', 'wellness', 4, 'Attendance Awareness & Capacity Planning', 'How effectively did the organization track attendance, understand venue capacity, and demonstrate awareness of sold-out versus under-attended events?'),
  ('w_improvement', 'wellness', 5, 'Responsiveness & Improvement Efforts', 'How effectively did the organization identify challenges and demonstrate realistic plans to improve systems, timeliness, and data quality?'),
  ('w_governance', 'wellness', 6, 'Governance, Ethics & Role Clarity', 'How clearly did the organization demonstrate ethical leadership, conflict-of-interest management, and appropriate role boundaries, especially where stipends or compensation are involved?'),
  ('w_communication', 'wellness', 7, 'Communication Responsiveness & Follow-Through', 'How responsive and reliable was the organization in communicating with CASWJ leadership throughout the year, including follow-up on requests, corrections, and required actions?'),
  ('w_planning', 'wellness', 8, 'Planning Readiness & Forward Alignment', 'How well did the organization demonstrate readiness and planning alignment for upcoming programming, including accurate event listings, calendars, and advance preparation?'),
  ('w_burden', 'wellness', 9, 'Administrative Burden & Support Load', 'To what extent did the organization operate independently within CASWJ systems without requiring repeated intervention, correction, or administrative support?'),
  ('i_engagement', 'impact', 1, 'Community Engagement & Reach', 'How strong was the organization''s overall attendance, visibility, and community participation relative to its scale and capacity?'),
  ('i_artistic', 'impact', 2, 'Artistic Contribution & Program Quality', 'How effectively did the organization contribute to the artistic, cultural, and creative life of West Jordan?'),
  ('i_access', 'impact', 3, 'Access, Inclusion & Equity Efforts', 'How meaningfully did the organization work to engage underrepresented communities or individuals with limited access to the arts?'),
  ('i_growth', 'impact', 4, 'Organizational Growth & Learning', 'How clearly did the organization demonstrate growth, adaptation, and learning over the past year?'),
  ('i_partnerships', 'impact', 5, 'Partnerships & Collaboration', 'How effectively did the organization collaborate with external partners and other CASWJ groups to expand reach or impact?'),
  ('i_funding', 'impact', 6, 'Use of CASWJ Funding Toward Impact', 'How well did the organization use CASWJ funding to advance mission-aligned outcomes, sustainability, and community impact?'),
  ('i_volunteers', 'impact', 7, 'Volunteer Engagement & Participation', 'How effectively did the organization recruit, retain, and meaningfully engage volunteers in support of its programs and mission?'),
  ('i_west_jordan', 'impact', 8, 'West Jordan Community Participation', 'To what extent did the organization engage West Jordan residents as participants, artists, volunteers, or audience members?'),
  ('i_donors', 'impact', 9, 'Donor & Sponsor Engagement', 'How effectively did the organization cultivate donors, sponsors, or individual supporters to strengthen program sustainability?')
) as k(key, score, position, title, prompt)
where exists (select 1 from public.report_years y where y.year = 2026)
on conflict do nothing;

-- A new report year copies the previous year's rubric (decision 7). Extends save_report_year.
create or replace function app.copy_rubric()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.rubric_criteria (year, key, score, position, title, prompt)
  select new.year, k.key, k.score, k.position, k.title, k.prompt from public.rubric_criteria k
  where k.year = (select max(x.year) from public.rubric_criteria x where x.year < new.year)
  on conflict do nothing;
  return new;
end;
$$;
create trigger report_years_copy_rubric after insert on public.report_years for each row execute function app.copy_rubric();
revoke all on function app.copy_rubric() from public, anon, authenticated;
