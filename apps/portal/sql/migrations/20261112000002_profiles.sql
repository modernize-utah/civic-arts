-- Profiles (approved 2026-11-11, docs/task-leader-import-criteria.md, Part D).
-- An optional photo and four optional answers per person. Everyone signed in sees the profiles of people
-- with portal access and a current membership; a photo shows to others only once an administrator approves it.
-- The person and administrators change a profile. Profiles of people who left are hidden at once and removed
-- 30 days after their last membership ends (public.remove_departed_profiles, run by an administrator).

-- 1. The table (read directly by the person and administrators only; everyone else uses profile_cards) --

create table public.person_profiles (
  person_id uuid primary key references public.people (id),
  bio text check (bio is null or length(btrim(bio)) between 1 and 1000),
  day_job text check (day_job is null or length(btrim(day_job)) between 1 and 120),
  why_arts text check (why_arts is null or length(btrim(why_arts)) between 1 and 1000),
  fun_fact text check (fun_fact is null or length(btrim(fun_fact)) between 1 and 300),
  -- The approved photo everyone sees (bucket profile-photos, path <person id>/<random>.<ext>).
  photo_path text check (photo_path is null or length(photo_path) <= 300),
  -- A new photo waiting for an administrator, or declined (with an optional reason the person sees).
  pending_photo_path text check (pending_photo_path is null or length(pending_photo_path) <= 300),
  pending_status text check (pending_status in ('waiting', 'declined')),
  decline_reason text check (decline_reason is null or length(decline_reason) <= 300),
  photo_reviewed_by uuid references public.people (id),
  photo_reviewed_at timestamptz,
  updated_by uuid references public.people (id),
  updated_at timestamptz not null default now(),
  constraint person_profiles_pending check ((pending_photo_path is null) = (pending_status is null))
);

create trigger person_profiles_audit after insert or update or delete on public.person_profiles
  for each row execute function app.audit_row();
create trigger zz_view_as_guard before insert or update or delete or truncate on public.person_profiles
  for each statement execute function app.view_as_guard();

alter table public.person_profiles enable row level security;
revoke all on public.person_profiles from anon;
revoke insert, update, delete, truncate on public.person_profiles from authenticated;
grant select on public.person_profiles to authenticated;
create policy person_profiles_read on public.person_profiles for select to authenticated
  using (app.is_active_person() and (person_id = app.current_person_id() or app.is_system_admin()));

-- 2. Whose profile others see: portal access (not revoked) and a current, unsuspended membership ----------

create or replace function app.profile_listed(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.allowed_emails a where a.person_id = pid and a.revoked_at is null)
     and exists (select 1 from public.memberships m
                 join public.organizations o on o.id = m.organization_id and o.active
                 where m.person_id = pid and m.suspended_at is null
                   and m.starts_on <= app.today() and (m.ends_on is null or m.ends_on >= app.today()))
     and not exists (select 1 from public.people p where p.id = pid and p.stand_in_for is not null)
$$;

-- Profile cards for the Profiles page and a profile page. Others get only the approved photo; the person
-- and administrators also get the waiting or declined photo and its status.
create or replace function public.profile_cards(p_person uuid default null)
returns table (person_id uuid, display_name text, is_sample boolean, organizations jsonb, photo_path text,
               bio text, day_job text, why_arts text, fun_fact text,
               pending_photo_path text, pending_status text, decline_reason text, updated_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name, p.is_sample,
    coalesce((select jsonb_agg(distinct jsonb_build_object('id', o.id, 'name', o.name, 'short_name', o.short_name,
                                                            'role', r.name))
              from public.memberships m
              join public.organizations o on o.id = m.organization_id and o.active
              join public.roles r on r.id = m.role_id
              where m.person_id = p.id and m.suspended_at is null
                and m.starts_on <= app.today() and (m.ends_on is null or m.ends_on >= app.today())), '[]'::jsonb),
    pr.photo_path, pr.bio, pr.day_job, pr.why_arts, pr.fun_fact,
    case when p.id = me.id or me.admin then pr.pending_photo_path end,
    case when p.id = me.id or me.admin then pr.pending_status end,
    case when p.id = me.id or me.admin then pr.decline_reason end,
    case when p.id = me.id or me.admin then pr.updated_at end
  from public.people p
  cross join (select app.current_person_id() as id, app.is_system_admin() as admin) me
  left join public.person_profiles pr on pr.person_id = p.id
  where app.is_active_person()
    and (p_person is null or p.id = p_person)
    and (app.profile_listed(p.id) or p.id = me.id or (me.admin and p_person is not null))
  order by p.display_name
$$;
revoke all on function public.profile_cards(uuid) from public, anon;
grant execute on function public.profile_cards(uuid) to authenticated;

-- 3. Changing the four answers: the person and administrators ---------------------------------------

create or replace function public.set_profile(
  p_person uuid, p_bio text, p_day_job text, p_why_arts text, p_fun_fact text, p_expected timestamptz default null)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  cur public.person_profiles;
  b text := nullif(btrim(coalesce(p_bio, '')), '');
  dj text := nullif(btrim(coalesce(p_day_job, '')), '');
  wa text := nullif(btrim(coalesce(p_why_arts, '')), '');
  ff text := nullif(btrim(coalesce(p_fun_fact, '')), '');
  stamp timestamptz := clock_timestamp();
begin
  if not app.is_active_person() or me is null or not (p_person = me or app.is_system_admin()) then
    raise exception 'not_allowed' using errcode = 'P0001';
  end if;
  select * into cur from public.person_profiles where person_id = p_person for update;
  if (cur.person_id is null and p_expected is not null)
     or (cur.person_id is not null and cur.updated_at is distinct from p_expected) then
    raise exception 'conflict' using errcode = 'P0001';
  end if;
  if cur.person_id is null then
    insert into public.person_profiles (person_id, bio, day_job, why_arts, fun_fact, updated_by, updated_at)
    values (p_person, b, dj, wa, ff, me, stamp);
  elsif cur.bio is distinct from b or cur.day_job is distinct from dj or cur.why_arts is distinct from wa
        or cur.fun_fact is distinct from ff then
    update public.person_profiles set bio = b, day_job = dj, why_arts = wa, fun_fact = ff, updated_by = me, updated_at = stamp
     where person_id = p_person;
  else
    stamp := cur.updated_at;
  end if;
  return stamp;
end;
$$;

-- 4. Photo files: a private bucket; each person uploads into their own folder ------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-photos', 'profile-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create or replace function app.can_change_profile_photo(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person() and (
    (string_to_array(p_name, '/'))[1] = app.current_person_id()::text or app.is_system_admin())
$$;

-- Read a file: your own folder, administrators, or someone's approved photo while they are listed.
create or replace function app.can_read_profile_photo(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person() and (
    app.can_change_profile_photo(p_name)
    or exists (select 1 from public.person_profiles pr
               where pr.photo_path = p_name and app.profile_listed(pr.person_id)))
$$;

create policy profile_photos_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-photos' and app.can_change_profile_photo(name));
create policy profile_photos_read on storage.objects for select to authenticated
  using (bucket_id = 'profile-photos' and app.can_read_profile_photo(name));
-- Removing or replacing a photo deletes the old file (profiles are not kept as records).
create policy profile_photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'profile-photos' and app.can_change_profile_photo(name));

-- 5. Recording, reviewing, and removing a photo ----------------------------------------------------
-- Returns the paths of files no longer used, for the app to delete from storage.

create or replace function public.set_profile_photo(p_person uuid, p_path text)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  admin boolean := app.is_system_admin();
  cur public.person_profiles;
  obj storage.objects;
  ctype text;
  bytes bigint;
  old text[] := '{}';
begin
  if not app.is_active_person() or me is null or not (p_person = me or admin) then
    raise exception 'not_allowed' using errcode = 'P0001';
  end if;
  if p_path is null or (string_to_array(p_path, '/'))[1] <> p_person::text then
    raise exception 'photo_missing_file' using errcode = 'P0001';
  end if;
  select * into obj from storage.objects o where o.bucket_id = 'profile-photos' and o.name = p_path;
  if not found or obj.owner_id is distinct from auth.uid()::text then
    raise exception 'photo_missing_file' using errcode = 'P0001';
  end if;
  ctype := lower(coalesce(obj.metadata ->> 'mimetype', ''));
  bytes := coalesce((obj.metadata ->> 'size')::bigint, 0);
  if ctype not in ('image/jpeg', 'image/png', 'image/webp') then raise exception 'photo_type' using errcode = 'P0001'; end if;
  if bytes <= 0 or bytes > 5242880 then raise exception 'photo_size' using errcode = 'P0001'; end if;

  select * into cur from public.person_profiles where person_id = p_person for update;
  if cur.person_id is null then
    insert into public.person_profiles (person_id, updated_by) values (p_person, me) returning * into cur;
  end if;
  if cur.pending_photo_path is not null then old := old || cur.pending_photo_path; end if;

  if admin then
    -- A photo an administrator adds is approved at once.
    if cur.photo_path is not null then old := old || cur.photo_path; end if;
    update public.person_profiles
       set photo_path = p_path, pending_photo_path = null, pending_status = null, decline_reason = null,
           photo_reviewed_by = me, photo_reviewed_at = now(), updated_by = me, updated_at = clock_timestamp()
     where person_id = p_person;
  else
    update public.person_profiles
       set pending_photo_path = p_path, pending_status = 'waiting', decline_reason = null,
           updated_by = me, updated_at = clock_timestamp()
     where person_id = p_person;
  end if;
  return old;
end;
$$;

create or replace function public.review_profile_photo(p_person uuid, p_approve boolean, p_reason text default null)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  cur public.person_profiles;
  old text[] := '{}';
begin
  if not app.is_active_person() or not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = 'P0001';
  end if;
  select * into cur from public.person_profiles where person_id = p_person for update;
  if cur.person_id is null or cur.pending_status is distinct from 'waiting' then
    raise exception 'conflict' using errcode = 'P0001';
  end if;
  if p_approve then
    if cur.photo_path is not null then old := old || cur.photo_path; end if;
    update public.person_profiles
       set photo_path = cur.pending_photo_path, pending_photo_path = null, pending_status = null, decline_reason = null,
           photo_reviewed_by = me, photo_reviewed_at = now(), updated_by = me, updated_at = clock_timestamp()
     where person_id = p_person;
  else
    update public.person_profiles
       set pending_status = 'declined', decline_reason = nullif(btrim(coalesce(p_reason, '')), ''),
           photo_reviewed_by = me, photo_reviewed_at = now(), updated_by = me, updated_at = clock_timestamp()
     where person_id = p_person;
  end if;
  return old;
end;
$$;

-- Removes the shown photo and any waiting or declined one.
create or replace function public.remove_profile_photo(p_person uuid)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  cur public.person_profiles;
begin
  if not app.is_active_person() or me is null or not (p_person = me or app.is_system_admin()) then
    raise exception 'not_allowed' using errcode = 'P0001';
  end if;
  select * into cur from public.person_profiles where person_id = p_person for update;
  if cur.person_id is null then return '{}'; end if;
  update public.person_profiles
     set photo_path = null, pending_photo_path = null, pending_status = null, decline_reason = null,
         updated_by = me, updated_at = clock_timestamp()
   where person_id = p_person;
  return array_remove(array[cur.photo_path, cur.pending_photo_path], null);
end;
$$;

-- Photos waiting for an administrator.
create or replace function public.profile_photos_waiting()
returns table (person_id uuid, display_name text, pending_photo_path text, updated_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name, pr.pending_photo_path, pr.updated_at
  from public.person_profiles pr join public.people p on p.id = pr.person_id
  where app.is_active_person() and app.is_system_admin() and pr.pending_status = 'waiting'
  order by pr.updated_at
$$;

-- Retention (criterion 20): clears the profile of everyone whose last membership ended more than 30 days
-- ago. Run by an administrator until a schedule exists. Returns the files to delete from storage.
create or replace function public.remove_departed_profiles()
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  files text[] := '{}';
  r record;
begin
  if not app.is_active_person() or not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = 'P0001';
  end if;
  for r in
    select pr.* from public.person_profiles pr
    where (pr.bio is not null or pr.day_job is not null or pr.why_arts is not null or pr.fun_fact is not null
           or pr.photo_path is not null or pr.pending_photo_path is not null)
      and not exists (select 1 from public.memberships m where m.person_id = pr.person_id
                      and (m.ends_on is null or m.ends_on >= app.today() - 30))
    for update
  loop
    files := files || array_remove(array[r.photo_path, r.pending_photo_path], null);
    update public.person_profiles
       set bio = null, day_job = null, why_arts = null, fun_fact = null, photo_path = null,
           pending_photo_path = null, pending_status = null, decline_reason = null,
           updated_by = me, updated_at = clock_timestamp()
     where person_id = r.person_id;
  end loop;
  return files;
end;
$$;

revoke all on function public.set_profile(uuid, text, text, text, text, timestamptz) from public, anon;
revoke all on function public.set_profile_photo(uuid, text) from public, anon;
revoke all on function public.review_profile_photo(uuid, boolean, text) from public, anon;
revoke all on function public.remove_profile_photo(uuid) from public, anon;
revoke all on function public.profile_photos_waiting() from public, anon;
revoke all on function public.remove_departed_profiles() from public, anon;
grant execute on function public.set_profile(uuid, text, text, text, text, timestamptz) to authenticated;
grant execute on function public.set_profile_photo(uuid, text) to authenticated;
grant execute on function public.review_profile_photo(uuid, boolean, text) to authenticated;
grant execute on function public.remove_profile_photo(uuid) to authenticated;
grant execute on function public.profile_photos_waiting() to authenticated;
grant execute on function public.remove_departed_profiles() to authenticated;
revoke all on function app.profile_listed(uuid) from public, anon;
revoke all on function app.can_change_profile_photo(text) from public, anon;
revoke all on function app.can_read_profile_photo(text) from public, anon;
grant execute on function app.profile_listed(uuid) to authenticated;
grant execute on function app.can_change_profile_photo(text) to authenticated;
grant execute on function app.can_read_profile_photo(text) to authenticated;

-- 6. The person's history includes profile changes (administrators read them: no organization) ------

create or replace function public.person_history(pid uuid)
returns table (id bigint, occurred_at timestamptz, action text, table_name text, before jsonb, after jsonb, actor_name text)
language sql
stable
security invoker
set search_path = ''
as $$
  select e.id, e.occurred_at, e.action, e.table_name, e.before, e.after, actor.display_name
  from public.audit_events e
  left join public.people actor on actor.id = e.actor_person_id
  where (e.table_name = 'people' and e.record_id = pid::text)
     or (e.table_name in ('allowed_emails', 'memberships', 'person_positions', 'person_onboarding_groups',
                          'person_onboarding_items', 'onboarding_completions', 'person_contact_details',
                          'person_profiles')
         and coalesce(e.after ->> 'person_id', e.before ->> 'person_id') = pid::text)
  order by e.id desc
  limit 200
$$;
