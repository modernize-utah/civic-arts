-- Task 4: invitation-only email code sign-in.

-- 1. Before User Created hook: the auth service calls this before creating any sign-in account.
--    Only an email registered in allowed_emails and not revoked may get an account.
create or replace function app.before_user_created(event jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  candidate text := lower(btrim(coalesce(event -> 'user' ->> 'email', event ->> 'email', '')));
begin
  if candidate <> '' and exists (
    select 1 from public.allowed_emails a
    where a.email = candidate and a.revoked_at is null
  ) then
    return '{}'::jsonb;
  end if;
  -- The app shows the same message for every email, so this text never reaches the screen.
  return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'not_registered'));
end;
$$;

revoke all on function app.before_user_created(jsonb) from public, anon, authenticated;
grant usage on schema app to auth_admin;
grant execute on function app.before_user_created(jsonb) to auth_admin;

-- 2. Link a new sign-in account to its person record by email. The people audit trigger records the link.
create or replace function app.link_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.people
  set auth_user_id = new.id
  where email = lower(btrim(new.email)) and auth_user_id is null;
  return new;
end;
$$;

revoke all on function app.link_new_auth_user() from public, anon, authenticated;

create trigger caswj_link_person after insert on auth.users
  for each row execute function app.link_new_auth_user();

-- 3. Revoking a registered email also blocks that sign-in account from getting new codes;
--    restoring it unblocks. Data access is already refused by row-level security either way.
create or replace function app.sync_auth_ban()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.revoked_at is distinct from old.revoked_at then
    update auth.users u
    set banned_until = case when new.revoked_at is null then null else 'infinity'::timestamptz end
    from public.people p
    where p.id = new.person_id and u.id = p.auth_user_id;
  end if;
  return new;
end;
$$;

revoke all on function app.sync_auth_ban() from public, anon, authenticated;

create trigger allowed_emails_sync_ban after update of revoked_at on public.allowed_emails
  for each row execute function app.sync_auth_ban();

-- 4. What the signed-in person may currently do: their name and active memberships.
--    Null means no access (not registered, revoked, or not linked). An empty list means
--    every membership has ended or is suspended. Active means the same as in app.holds().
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
    'memberships', coalesce((
      select jsonb_agg(
        jsonb_build_object('organization', o.name, 'short_name', o.short_name, 'role', r.name)
        order by o.kind desc, o.name, r.name)
      from public.memberships m
      join public.organizations o on o.id = m.organization_id and o.active
      join public.roles r on r.id = m.role_id and r.active
      where m.person_id = p.id
        and m.starts_on <= current_date
        and (m.ends_on is null or m.ends_on >= current_date)
        and m.suspended_at is null
    ), '[]'::jsonb)
  )
  from public.people p
  where p.id = app.current_person_id()
$$;

revoke all on function public.my_access() from public, anon;
grant execute on function public.my_access() to authenticated;
