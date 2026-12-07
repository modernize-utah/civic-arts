-- Style batch 5, Part C (docs/tasks/task-style-batch-5-criteria.md, approved by Dillon 2026-11-16): each person's
-- saved theme choice (THM-01): Match my device (the default, also when there is no row), Light or Dark.
-- A table of its own, not a column on people: people.updated_at drives the administrator edit-conflict checks
-- (app/(portal)/people/actions.ts), and a theme change must not trip them.
-- Only the person reads their own row, by their real sign-in. Nobody writes the table directly: one function,
-- public.set_my_theme, writes the signed-in person's own row and is refused during any View as.
-- No seed data and no role changes.

create table public.person_preferences (
  person_id uuid primary key references public.people (id) on delete cascade,
  theme text not null default 'device' check (theme in ('device', 'light', 'dark')),
  updated_at timestamptz not null default now()
);

-- Change history: filed with no organization (administrators only), keyed by the person.
create or replace function app.audit_person_preference()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.audit_events (actor_person_id, organization_id, action, table_name, record_id, before, after)
  values (app.current_person_id(), null, lower(tg_op), tg_table_name,
          case when tg_op = 'DELETE' then old.person_id else new.person_id end::text,
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return null;
end;
$$;
revoke all on function app.audit_person_preference() from public, anon, authenticated;

create trigger person_preferences_audit after insert or update or delete on public.person_preferences
  for each row execute function app.audit_person_preference();
create trigger zz_view_as_guard before insert or update or delete or truncate on public.person_preferences
  for each statement execute function app.view_as_guard();

alter table public.person_preferences enable row level security;
revoke all on public.person_preferences from anon;
revoke insert, update, delete, truncate on public.person_preferences from authenticated;
grant select on public.person_preferences to authenticated;
-- The person's own row only, by their real sign-in; administrators included (they cannot read anyone else's).
create policy person_preferences_own_read on public.person_preferences for select to authenticated
  using (person_id = (select app.real_person_id()));

-- Save the signed-in person's own theme. Refused while signed out, during any View as, and for any other value.
create or replace function public.set_my_theme(p_theme text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.real_person_id();
begin
  if me is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  if (select v.id from app.active_view() v) is not null then
    raise exception 'view_as_read_only' using errcode = '42501',
      hint = 'You are viewing the portal as someone else, read only.';
  end if;
  if p_theme is null or p_theme not in ('device', 'light', 'dark') then
    raise exception 'bad_theme' using errcode = 'P0001', hint = 'Choose Match my device, Light or Dark.';
  end if;
  insert into public.person_preferences (person_id, theme, updated_at) values (me, p_theme, now())
  on conflict (person_id) do update set theme = excluded.theme, updated_at = excluded.updated_at
    where public.person_preferences.theme is distinct from excluded.theme;
  return p_theme;
end;
$$;
revoke all on function public.set_my_theme(text) from public, anon;
grant execute on function public.set_my_theme(text) to authenticated;
