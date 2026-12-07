-- Task 4.1 (approved 2026-11-10, docs/task-4-1-criteria.md): the monthly check-in.
-- Each AO files one check-in per month: the month's numbers worked out from what is already in the
-- portal (read only), five written answers that autosave with history and conflict checks, and photos.
-- Submitting locks the month; only administrators reopen, with a reason. Board reviewers read submitted
-- check-ins only (decision 8). Writes go through the functions below; the tables only allow reading.
-- Photos live in a private Storage bucket; the portal keeps their records here. Nothing is deleted.

-- 1. Who -----------------------------------------------------------------------------------------

insert into public.permissions (key, description) values
  ('reports.board_read', 'Read submitted check-ins and, during board review, annual reports (CASWJ memberships only)');

-- Board reviewers: holders of reports.board_read through an active CASWJ membership, and administrators.
create or replace function app.is_board_reader()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person() and (
    app.is_system_admin()
    or exists (select 1 from public.organizations s where s.kind = 'society' and s.active
               and app.holds('reports.board_read', s.id))
  )
$$;

-- 2. Dates ----------------------------------------------------------------------------------------

-- Due date: the second Wednesday of the month after (Dillon 2026-11-10).
create or replace function app.checkin_due_on(p_year integer, p_month integer)
returns date
language sql
immutable
set search_path = ''
as $$
  with n as (select (make_date(p_year, p_month, 1) + interval '1 month')::date as d)
  select d + ((3 - extract(dow from d)::integer + 7) % 7) + 7 from n
$$;

-- Check-ins start with the month after this ships (decision 1): December 2026. Earlier months can be
-- filled in but are never marked overdue.
create or replace function app.checkin_first_month()
returns date
language sql
immutable
set search_path = ''
as $$
  select date '2026-12-01'
$$;

-- 3. Tables ---------------------------------------------------------------------------------------

create table public.monthly_checkins (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  year smallint not null check (year between 2020 and 2100),
  month smallint not null check (month between 1 and 12),
  locked boolean not null default false,
  submitted_by uuid references public.people (id),
  submitted_at timestamptz,
  created_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, year, month)
);

-- The five questions (decision 1 of the Phase 4 plan, Dillon 2026-11-10).
create table public.checkin_answers (
  id uuid primary key default gen_random_uuid(),
  checkin_id uuid not null references public.monthly_checkins (id),
  organization_id uuid not null references public.organizations (id),
  question text not null check (question in ('story', 'went_well', 'caswj_help', 'coming_up', 'budget')),
  body text check (body is null or length(body) <= 3000),
  row_version integer not null default 1,
  created_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  updated_by uuid not null references public.people (id),
  updated_at timestamptz not null default now(),
  unique (checkin_id, question)
);

create table public.checkin_answer_history (
  id uuid primary key default gen_random_uuid(),
  answer_id uuid not null references public.checkin_answers (id),
  organization_id uuid not null references public.organizations (id),
  row_version integer not null,
  body text,
  changed_by uuid not null references public.people (id),
  changed_at timestamptz not null default now(),
  unique (answer_id, row_version)
);

create table public.checkin_events (
  id uuid primary key default gen_random_uuid(),
  checkin_id uuid not null references public.monthly_checkins (id),
  organization_id uuid not null references public.organizations (id),
  action text not null check (action in ('submitted', 'reopened')),
  reason text check (reason is null or length(reason) <= 1000),
  actor_person_id uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  constraint checkin_events_reason check (action <> 'reopened' or length(btrim(coalesce(reason, ''))) > 0)
);
create index checkin_events_checkin_idx on public.checkin_events (checkin_id);

-- Photos for check-ins and (Task 4.2) annual reports. Exactly one parent. The file is in Storage
-- (bucket report-photos, path <organization id>/<photo id>.<ext>). Removing hides it; nothing is deleted.
create table public.report_photos (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  checkin_id uuid references public.monthly_checkins (id),
  report_year smallint check (report_year is null or report_year between 2020 and 2100),
  storage_path text not null unique check (length(storage_path) <= 300),
  content_type text not null check (content_type in ('image/jpeg', 'image/png', 'image/heic')),
  byte_size integer not null check (byte_size > 0 and byte_size <= 10485760),
  photographer text check (photographer is null or (length(btrim(photographer)) > 0 and length(photographer) <= 120)),
  caption text check (caption is null or length(caption) <= 300),
  row_version integer not null default 1,
  added_by uuid not null references public.people (id),
  added_at timestamptz not null default now(),
  updated_by uuid not null references public.people (id),
  updated_at timestamptz not null default now(),
  removed_at timestamptz,
  removed_by uuid references public.people (id),
  constraint report_photos_one_parent check ((checkin_id is null) <> (report_year is null)),
  constraint report_photos_path check (storage_path like organization_id::text || '/%')
);
create index report_photos_checkin_idx on public.report_photos (checkin_id);
create index report_photos_year_idx on public.report_photos (organization_id, report_year);

create trigger monthly_checkins_audit after insert or update or delete on public.monthly_checkins
  for each row execute function app.audit_row();
create trigger checkin_answers_audit after insert or update or delete on public.checkin_answers
  for each row execute function app.audit_row();
create trigger checkin_answer_history_audit after insert or update or delete on public.checkin_answer_history
  for each row execute function app.audit_row();
create trigger checkin_events_audit after insert or update or delete on public.checkin_events
  for each row execute function app.audit_row();
create trigger report_photos_audit after insert or update or delete on public.report_photos
  for each row execute function app.audit_row();

-- 4. Reading ----------------------------------------------------------------------------------------

-- A check-in: anyone who may see the organization's reports; board reviewers once submitted.
create or replace function app.can_read_checkin(p_checkin uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.monthly_checkins c
    where c.id = p_checkin
      and (app.can_see_reports(c.organization_id) or (c.locked and app.is_board_reader()))
  )
$$;

revoke all on public.monthly_checkins, public.checkin_answers, public.checkin_answer_history,
  public.checkin_events, public.report_photos from anon;
revoke insert, update, delete, truncate on public.monthly_checkins, public.checkin_answers,
  public.checkin_answer_history, public.checkin_events, public.report_photos from authenticated;

alter table public.monthly_checkins enable row level security;
alter table public.checkin_answers enable row level security;
alter table public.checkin_answer_history enable row level security;
alter table public.checkin_events enable row level security;
alter table public.report_photos enable row level security;

create policy monthly_checkins_read on public.monthly_checkins for select to authenticated
  using (app.can_see_reports(organization_id) or (locked and app.is_board_reader()));
create policy checkin_answers_read on public.checkin_answers for select to authenticated
  using (app.can_read_checkin(checkin_id));
create policy checkin_answer_history_read on public.checkin_answer_history for select to authenticated
  using (app.can_see_reports(organization_id));
create policy checkin_events_read on public.checkin_events for select to authenticated
  using (app.can_see_reports(organization_id));
-- Annual report photos are added to this rule by Task 4.2.
create policy report_photos_read on public.report_photos for select to authenticated
  using (removed_at is null and checkin_id is not null and app.can_read_checkin(checkin_id));

-- 5. Storage: a private bucket. Uploads only into an organization the person can enter reports for;
--    reading only through a photo record the person may see (or their own fresh upload).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('report-photos', 'report-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/heic'])
on conflict (id) do nothing;

create or replace function app.can_upload_photo(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  folder text := (string_to_array(p_name, '/'))[1];
begin
  if folder is null or folder !~ '^[0-9a-f-]{36}$' then return false; end if;
  return app.can_enter_reports(folder::uuid);
end;
$$;

create or replace function app.can_read_photo_file(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.report_photos p where p.storage_path = p_name)
$$;

create policy report_photos_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'report-photos' and app.can_upload_photo(name));
-- Reading goes through the photo record's own rule (report_photos_read), checked by this subquery.
create policy report_photos_file_read on storage.objects for select to authenticated
  using (bucket_id = 'report-photos' and (
    exists (select 1 from public.report_photos p where p.storage_path = name)
    or (owner_id = auth.uid()::text and app.can_upload_photo(name))
  ));

-- 6. The month's numbers --------------------------------------------------------------------------

-- Events held, attendance, rehearsals held, volunteer hours and volunteers, for one AO and month.
-- Null means nothing is entered (never shown as 0).
create or replace function public.checkin_numbers(p_org uuid, p_year integer, p_month integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  d0 date := make_date(p_year, p_month, 1);
  d1 date := (make_date(p_year, p_month, 1) + interval '1 month - 1 day')::date;
  ev integer;
  att numeric;
  att_n integer;
  att_est boolean;
  reh integer;
  vh numeric;
  vp integer;
begin
  if not (app.can_see_reports(p_org) or (app.is_board_reader() and exists (
      select 1 from public.monthly_checkins c where c.organization_id = p_org and c.year = p_year
        and c.month = p_month and c.locked))) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  select count(*) into ev from public.program_items i
  where i.organization_id = p_org and i.kind = 'event' and i.removed_at is null and i.cancelled_at is null
    and i.activity_type <> 'audition' and i.item_date between d0 and d1;
  select count(*) into reh from public.program_items i
  where i.organization_id = p_org and i.kind = 'rehearsal' and i.removed_at is null and i.cancelled_at is null
    and i.item_date between d0 and d1;
  select sum(v.value), count(v.value), coalesce(bool_or(v.is_estimate), false) into att, att_n, att_est
  from public.program_items i
  join public.item_values v on v.item_id = i.id
  join app.item_metrics r on r.metric_id = v.metric_id and r.role = 'attendance'
  where i.organization_id = p_org and i.kind = 'event' and i.removed_at is null and i.cancelled_at is null
    and i.activity_type <> 'audition' and i.item_date between d0 and d1 and v.value is not null;

  select sum(e.hours), count(distinct coalesce(e.volunteer_email, e.volunteer_name, e.youth_label))
  into vh, vp
  from public.volunteer_entries e
  join public.volunteer_current c on c.import_id = e.import_id and c.organization_id = e.organization_id
    and c.period_id = e.period_id
  where e.organization_id = p_org and e.entry_date between d0 and d1;

  return jsonb_build_object(
    'events', ev,
    'attendance', case when att_n > 0 then att end,
    'attendance_events', att_n,
    'attendance_estimate', att_est,
    'rehearsals', reh,
    'volunteer_hours', case when vp > 0 then vh end,
    'volunteers', case when vp > 0 then vp end
  );
end;
$$;

-- 7. The months list and one check-in --------------------------------------------------------------

-- Status: not_started, draft, submitted_on_time, submitted_late, overdue (Utah dates).
create or replace function app.checkin_status(c public.monthly_checkins, p_year integer, p_month integer)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when c.locked and app.local_date(c.submitted_at) <= app.checkin_due_on(p_year, p_month) then 'submitted_on_time'
    when c.locked then 'submitted_late'
    when make_date(p_year, p_month, 1) >= app.checkin_first_month()
         and app.today() > app.checkin_due_on(p_year, p_month) then 'overdue'
    when c.id is not null and (
      exists (select 1 from public.checkin_answers a where a.checkin_id = c.id)
      or exists (select 1 from public.report_photos p where p.checkin_id = c.id and p.removed_at is null)) then 'draft'
    else 'not_started'
  end
$$;

-- An AO's months, newest first: from the first check-in month (or the earliest one filed, or this month
-- if earlier) to this month.
create or replace function public.checkin_months(p_org uuid)
returns table (year integer, month integer, due_on date, status text, submitted_at timestamptz,
               checkin_id uuid)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  board_only boolean;
  first_m date;
begin
  if app.can_see_reports(p_org) then
    board_only := false;
  elsif app.is_board_reader() then
    board_only := true;
  else
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not exists (select 1 from public.organizations o where o.id = p_org and o.active and o.kind = 'ao') then
    raise exception 'not_ao' using errcode = 'P0001';
  end if;
  select least(app.checkin_first_month(), date_trunc('month', app.today())::date,
               coalesce(min(make_date(c.year, c.month, 1)), app.checkin_first_month()))
  into first_m from public.monthly_checkins c where c.organization_id = p_org;

  return query
  select extract(year from m)::integer, extract(month from m)::integer,
         app.checkin_due_on(extract(year from m)::integer, extract(month from m)::integer),
         app.checkin_status(c, extract(year from m)::integer, extract(month from m)::integer),
         c.submitted_at, c.id
  from generate_series(first_m, date_trunc('month', app.today())::date, interval '1 month') as g(m)
  left join public.monthly_checkins c on c.organization_id = p_org
    and c.year = extract(year from m) and c.month = extract(month from m)
  where not board_only or c.locked
  order by m desc;
end;
$$;

-- Home page reminders (decision 7): check-ins due within 7 days or overdue, for the AOs the person
-- belongs to; administrators see every AO's overdue months.
create or replace function public.my_checkin_reminders()
returns table (organization_id uuid, short_name text, year integer, month integer, due_on date, status text)
language sql
stable
security definer
set search_path = ''
as $$
  with orgs as (
    select o.id, o.short_name from public.organizations o
    where o.active and o.kind = 'ao' and (
      app.is_system_admin()
      or exists (select 1 from public.memberships m
                 where m.person_id = app.current_person_id() and m.organization_id = o.id
                   and m.starts_on <= app.today() and (m.ends_on is null or m.ends_on >= app.today())
                   and m.suspended_at is null))
      and app.can_see_reports(o.id)
  ),
  months as (
    select g.m::date as m from generate_series(app.checkin_first_month(),
      date_trunc('month', app.today())::date - interval '1 month', interval '1 month') as g(m)
  ),
  rows as (
    select o.id, o.short_name, extract(year from mo.m)::integer as y, extract(month from mo.m)::integer as mm,
           app.checkin_due_on(extract(year from mo.m)::integer, extract(month from mo.m)::integer) as due,
           app.checkin_status(c, extract(year from mo.m)::integer, extract(month from mo.m)::integer) as st
    from orgs o cross join months mo
    left join public.monthly_checkins c on c.organization_id = o.id
      and c.year = extract(year from mo.m) and c.month = extract(month from mo.m)
  )
  select id, short_name, y, mm, due, st from rows
  where st = 'overdue' or (st in ('not_started', 'draft') and due - app.today() between 0 and 7)
  order by due, short_name
$$;

-- 8. Writing --------------------------------------------------------------------------------------------

-- Finds or creates the check-in for an AO and month. Refusals: not_ao, future_month, checkin_locked (P0001).
create or replace function app.open_checkin(p_org uuid, p_year integer, p_month integer, me uuid)
returns public.monthly_checkins
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.monthly_checkins;
begin
  if not exists (select 1 from public.organizations o where o.id = p_org and o.active and o.kind = 'ao') then
    raise exception 'not_ao' using errcode = 'P0001';
  end if;
  if p_month not between 1 and 12 or p_year not between 2020 and 2100
     or make_date(p_year, p_month, 1) > date_trunc('month', app.today())::date then
    raise exception 'future_month' using errcode = 'P0001';
  end if;
  select * into c from public.monthly_checkins x
  where x.organization_id = p_org and x.year = p_year and x.month = p_month for update;
  if not found then
    begin
      insert into public.monthly_checkins (organization_id, year, month, created_by)
      values (p_org, p_year, p_month, me) returning * into c;
    exception when unique_violation then
      select * into c from public.monthly_checkins x
      where x.organization_id = p_org and x.year = p_year and x.month = p_month for update;
    end;
  end if;
  if c.locked then raise exception 'checkin_locked' using errcode = 'P0001'; end if;
  return c;
end;
$$;

-- Saves one answer. p_expected is the version the screen last saw (0 for none).
-- Refusals: checkin_conflict, checkin_locked, future_month, not_ao, answer_too_long, bad_question (P0001);
-- not_allowed (42501).
create or replace function public.save_checkin_answer(
  p_org uuid, p_year integer, p_month integer, p_question text, p_body text, p_expected integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  c public.monthly_checkins;
  cur public.checkin_answers;
  b text := nullif(btrim(coalesce(p_body, '')), '');
begin
  if me is null or not app.can_enter_reports(p_org) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_question not in ('story', 'went_well', 'caswj_help', 'coming_up', 'budget') then
    raise exception 'bad_question' using errcode = 'P0001';
  end if;
  if length(b) > 3000 then raise exception 'answer_too_long' using errcode = 'P0001'; end if;
  c := app.open_checkin(p_org, p_year, p_month, me);

  select * into cur from public.checkin_answers a where a.checkin_id = c.id and a.question = p_question for update;
  if not found then
    if coalesce(p_expected, 0) <> 0 then raise exception 'checkin_conflict' using errcode = 'P0001'; end if;
    begin
      insert into public.checkin_answers (checkin_id, organization_id, question, body, created_by, updated_by)
      values (c.id, p_org, p_question, b, me, me) returning * into cur;
    exception when unique_violation then
      raise exception 'checkin_conflict' using errcode = 'P0001';
    end;
  else
    if coalesce(p_expected, 0) <> cur.row_version then
      raise exception 'checkin_conflict' using errcode = 'P0001';
    end if;
    update public.checkin_answers
    set body = b, row_version = cur.row_version + 1, updated_by = me, updated_at = now()
    where id = cur.id returning * into cur;
  end if;

  insert into public.checkin_answer_history (answer_id, organization_id, row_version, body, changed_by, changed_at)
  values (cur.id, p_org, cur.row_version, cur.body, me, cur.updated_at);
  update public.monthly_checkins set updated_at = now() where id = c.id;

  return jsonb_build_object('id', cur.id, 'row_version', cur.row_version, 'body', cur.body,
                            'updated_at', cur.updated_at);
end;
$$;

-- Records a photo already uploaded to Storage by this person. Refusals: photo_missing_file,
-- photo_type, photo_size, photo_path, checkin_locked, future_month, not_ao (P0001); not_allowed (42501).
create or replace function public.add_checkin_photo(
  p_org uuid, p_year integer, p_month integer, p_path text, p_photographer text, p_caption text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  c public.monthly_checkins;
  obj record;
  ctype text;
  bytes integer;
  pid uuid;
begin
  if me is null or not app.can_enter_reports(p_org) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_path is null or p_path not like p_org::text || '/%' or p_path like '%..%' then
    raise exception 'photo_path' using errcode = 'P0001';
  end if;
  select o.metadata, o.owner_id into obj from storage.objects o
  where o.bucket_id = 'report-photos' and o.name = p_path;
  if not found or obj.owner_id is distinct from auth.uid()::text then
    raise exception 'photo_missing_file' using errcode = 'P0001';
  end if;
  ctype := lower(coalesce(obj.metadata ->> 'mimetype', ''));
  bytes := coalesce((obj.metadata ->> 'size')::integer, 0);
  if ctype not in ('image/jpeg', 'image/png', 'image/heic') then raise exception 'photo_type' using errcode = 'P0001'; end if;
  if bytes <= 0 or bytes > 10485760 then raise exception 'photo_size' using errcode = 'P0001'; end if;
  c := app.open_checkin(p_org, p_year, p_month, me);

  insert into public.report_photos (organization_id, checkin_id, storage_path, content_type, byte_size,
                                    photographer, caption, added_by, updated_by)
  values (p_org, c.id, p_path, ctype, bytes, nullif(btrim(coalesce(p_photographer, '')), ''),
          nullif(btrim(coalesce(p_caption, '')), ''), me, me)
  returning id into pid;
  update public.monthly_checkins set updated_at = now() where id = c.id;
  return pid;
end;
$$;

-- Whether the signed-in person may change a photo now (Task 4.2 extends this for annual reports).
create or replace function app.can_change_photo(p public.report_photos)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p.removed_at is null and app.can_enter_reports(p.organization_id) and p.checkin_id is not null
    and exists (select 1 from public.monthly_checkins c where c.id = p.checkin_id and not c.locked)
$$;

-- Photographer and caption. Refusals: photo_conflict, photo_locked (P0001); not_allowed (42501).
create or replace function public.save_photo_details(p_photo uuid, p_photographer text, p_caption text, p_expected integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  p public.report_photos;
begin
  select * into p from public.report_photos where id = p_photo for update;
  if me is null or not found or not app.can_enter_reports(p.organization_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not app.can_change_photo(p) then raise exception 'photo_locked' using errcode = 'P0001'; end if;
  if p.row_version <> coalesce(p_expected, 0) then raise exception 'photo_conflict' using errcode = 'P0001'; end if;
  if length(btrim(coalesce(p_photographer, ''))) > 120 then raise exception 'photographer_too_long' using errcode = 'P0001'; end if;
  if length(btrim(coalesce(p_caption, ''))) > 300 then raise exception 'caption_too_long' using errcode = 'P0001'; end if;
  update public.report_photos
  set photographer = nullif(btrim(coalesce(p_photographer, '')), ''),
      caption = nullif(btrim(coalesce(p_caption, '')), ''),
      row_version = p.row_version + 1, updated_by = me, updated_at = now()
  where id = p.id;
  return p.row_version + 1;
end;
$$;

-- Remove (hide) a photo. The file stays in Storage. Refusals: photo_locked (P0001); not_allowed (42501).
create or replace function public.remove_photo(p_photo uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  p public.report_photos;
begin
  select * into p from public.report_photos where id = p_photo for update;
  if me is null or not found or not app.can_enter_reports(p.organization_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not app.can_change_photo(p) then raise exception 'photo_locked' using errcode = 'P0001'; end if;
  update public.report_photos set removed_at = now(), removed_by = me, updated_by = me, updated_at = now()
  where id = p.id;
end;
$$;

-- Submit. Empty answers need p_confirm_empty (decision 5). Refusals: already_submitted,
-- photographer_missing, empty_answers, future_month, not_ao (P0001); not_allowed (42501).
create or replace function public.submit_checkin(p_org uuid, p_year integer, p_month integer, p_confirm_empty boolean)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  c public.monthly_checkins;
  empty integer;
begin
  if me is null or not app.can_submit_reports(p_org) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  begin
    c := app.open_checkin(p_org, p_year, p_month, me);
  exception when sqlstate 'P0001' then
    if sqlerrm = 'checkin_locked' then raise exception 'already_submitted' using errcode = 'P0001'; end if;
    raise;
  end;
  if exists (select 1 from public.report_photos p where p.checkin_id = c.id and p.removed_at is null
             and p.photographer is null) then
    raise exception 'photographer_missing' using errcode = 'P0001';
  end if;
  select 5 - count(*) into empty from public.checkin_answers a where a.checkin_id = c.id and a.body is not null;
  if empty > 0 and not coalesce(p_confirm_empty, false) then
    raise exception 'empty_answers' using errcode = 'P0001';
  end if;

  update public.monthly_checkins
  set locked = true, submitted_by = me, submitted_at = now(), updated_at = now()
  where id = c.id returning * into c;
  insert into public.checkin_events (checkin_id, organization_id, action, actor_person_id)
  values (c.id, p_org, 'submitted', me);
  return c.submitted_at;
end;
$$;

-- Administrators only, with a reason. Refusals: not_submitted, reason_required (P0001); not_allowed.
create or replace function public.reopen_checkin(p_org uuid, p_year integer, p_month integer, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  c public.monthly_checkins;
begin
  if me is null or not app.is_active_person() or not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_reason, ''))) = 0 then raise exception 'reason_required' using errcode = 'P0001'; end if;
  select * into c from public.monthly_checkins x
  where x.organization_id = p_org and x.year = p_year and x.month = p_month for update;
  if not found or not c.locked then raise exception 'not_submitted' using errcode = 'P0001'; end if;
  update public.monthly_checkins set locked = false, updated_at = now() where id = c.id;
  insert into public.checkin_events (checkin_id, organization_id, action, reason, actor_person_id)
  values (c.id, p_org, 'reopened', btrim(p_reason), me);
end;
$$;

-- Names for "Saved by", "Submitted by", and photo credits' "Added by", for readers of the organization.
create or replace function public.checkin_people(p_org uuid)
returns table (id uuid, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name
  from public.people p
  where (app.can_see_reports(p_org) or app.is_board_reader())
    and (exists (select 1 from public.checkin_answer_history h where h.organization_id = p_org and h.changed_by = p.id)
      or exists (select 1 from public.checkin_events e where e.organization_id = p_org and e.actor_person_id = p.id)
      or exists (select 1 from public.monthly_checkins c where c.organization_id = p_org and c.submitted_by = p.id)
      or exists (select 1 from public.report_photos r where r.organization_id = p_org and r.added_by = p.id))
$$;

-- AOs the signed-in person can open check-ins for (the page's choices).
create or replace function public.my_checkin_orgs()
returns table (id uuid, name text, short_name text, can_enter boolean, can_submit boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select o.id, o.name, o.short_name, app.can_enter_reports(o.id), app.can_submit_reports(o.id)
  from public.organizations o
  where o.active and o.kind = 'ao' and (app.can_see_reports(o.id) or app.is_board_reader())
  order by o.name
$$;

-- 9. my_access also says whether the person sees the Monthly check-in page (menu only).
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

-- 10. Grants ---------------------------------------------------------------------------------------------

revoke all on function app.is_board_reader(), app.can_read_checkin(uuid), app.can_upload_photo(text),
  app.can_read_photo_file(text), app.can_change_photo(public.report_photos) from public, anon;
grant execute on function app.is_board_reader(), app.can_read_checkin(uuid), app.can_upload_photo(text),
  app.can_read_photo_file(text), app.can_change_photo(public.report_photos) to authenticated;
revoke all on function app.checkin_due_on(integer, integer), app.checkin_first_month(),
  app.checkin_status(public.monthly_checkins, integer, integer) from public, anon;
grant execute on function app.checkin_due_on(integer, integer), app.checkin_first_month(),
  app.checkin_status(public.monthly_checkins, integer, integer) to authenticated;
revoke all on function app.open_checkin(uuid, integer, integer, uuid) from public, anon, authenticated;

revoke all on function public.checkin_numbers(uuid, integer, integer), public.checkin_months(uuid),
  public.my_checkin_reminders(), public.save_checkin_answer(uuid, integer, integer, text, text, integer),
  public.add_checkin_photo(uuid, integer, integer, text, text, text),
  public.save_photo_details(uuid, text, text, integer), public.remove_photo(uuid),
  public.submit_checkin(uuid, integer, integer, boolean), public.reopen_checkin(uuid, integer, integer, text),
  public.checkin_people(uuid), public.my_checkin_orgs() from public, anon;
grant execute on function public.checkin_numbers(uuid, integer, integer), public.checkin_months(uuid),
  public.my_checkin_reminders(), public.save_checkin_answer(uuid, integer, integer, text, text, integer),
  public.add_checkin_photo(uuid, integer, integer, text, text, text),
  public.save_photo_details(uuid, text, text, integer), public.remove_photo(uuid),
  public.submit_checkin(uuid, integer, integer, boolean), public.reopen_checkin(uuid, integer, integer, text),
  public.checkin_people(uuid), public.my_checkin_orgs() to authenticated;

-- 11. Give reports.board_read to the Board reviewer role (fixed ID from the dev seed; skipped if not there).
insert into public.role_permissions (role_id, permission_key)
select r.id, 'reports.board_read' from public.roles r where r.id = '00000000-0000-4000-8100-000000000005'
on conflict do nothing;
