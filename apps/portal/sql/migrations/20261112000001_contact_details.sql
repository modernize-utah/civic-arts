-- AO leader contact details (approved 2026-11-11, docs/task-leader-import-criteria.md, Part A).
-- Phone, mailing address, and an other email (not for sign-in) for each person, kept in their own table so
-- that seeing a person's name (people.read) does not also show their contact details.
-- Seen by: administrators, the person, CASWJ staff, and AO leaders of an organization the person currently
-- belongs to (new key people.contact). Changed by: administrators and the person, through one function.
-- Retention follows the People rule (docs/retention-rules.md): removed with email and phone.

-- 1. Permission key, held by AO leader and CASWJ staff ------------------------------------------------

insert into public.permissions (key, description) values
  ('people.contact', 'See phone, mailing address, and other email of people in the organization (CASWJ memberships: every organization)');

insert into public.role_permissions (role_id, permission_key)
select r.id, 'people.contact' from public.roles r
where r.id in ('00000000-0000-4000-8100-000000000003', '00000000-0000-4000-8100-000000000002')
on conflict do nothing;

-- 2. The table -------------------------------------------------------------------------------------

create table public.person_contact_details (
  person_id uuid primary key references public.people (id),
  phone text check (phone is null or length(btrim(phone)) between 1 and 40),
  mailing_address text check (mailing_address is null or length(btrim(mailing_address)) between 1 and 300),
  other_email text check (other_email is null or (length(other_email) <= 254
                          and other_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  updated_by uuid references public.people (id),
  updated_at timestamptz not null default now()
);

create trigger person_contact_details_audit after insert or update or delete on public.person_contact_details
  for each row execute function app.audit_row();
create trigger zz_view_as_guard before insert or update or delete or truncate on public.person_contact_details
  for each statement execute function app.view_as_guard();

-- 3. Who sees them --------------------------------------------------------------------------------

create or replace function app.can_see_contact(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person() and pid is not null and (
    pid = app.current_person_id()
    or app.is_system_admin()
    or exists (select 1 from public.organizations s where s.kind = 'society' and s.active
               and app.holds('people.contact', s.id))
    or exists (select 1 from public.memberships m
               where m.person_id = pid and (m.ends_on is null or m.ends_on >= app.today())
                 and app.holds('people.contact', m.organization_id))
  )
$$;
revoke all on function app.can_see_contact(uuid) from public, anon;
grant execute on function app.can_see_contact(uuid) to authenticated;

alter table public.person_contact_details enable row level security;
revoke all on public.person_contact_details from anon;
revoke insert, update, delete, truncate on public.person_contact_details from authenticated;
grant select on public.person_contact_details to authenticated;

create policy person_contact_details_read on public.person_contact_details for select to authenticated
  using (app.can_see_contact(person_id));

-- 4. Changing them: administrators and the person ------------------------------------------------------
-- p_expected is the updated_at the screen showed (null when there was no row yet), so two people saving
-- at once do not overwrite each other without notice. Blank values clear a field.

create or replace function public.set_contact_details(
  p_person uuid, p_phone text, p_mailing_address text, p_other_email text, p_expected timestamptz default null)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  cur public.person_contact_details;
  ph text := nullif(btrim(coalesce(p_phone, '')), '');
  addr text := nullif(btrim(coalesce(p_mailing_address, '')), '');
  em text := nullif(lower(btrim(coalesce(p_other_email, ''))), '');
  stamp timestamptz := clock_timestamp();
begin
  if not app.is_active_person() or me is null or not (p_person = me or app.is_system_admin()) then
    raise exception 'not_allowed' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.people p where p.id = p_person) then
    raise exception 'not_found' using errcode = 'P0001';
  end if;

  select * into cur from public.person_contact_details where person_id = p_person for update;
  if (cur.person_id is null and p_expected is not null)
     or (cur.person_id is not null and cur.updated_at is distinct from p_expected) then
    raise exception 'conflict' using errcode = 'P0001';
  end if;

  if cur.person_id is null then
    insert into public.person_contact_details (person_id, phone, mailing_address, other_email, updated_by, updated_at)
    values (p_person, ph, addr, em, me, stamp);
  elsif cur.phone is distinct from ph or cur.mailing_address is distinct from addr or cur.other_email is distinct from em then
    update public.person_contact_details
       set phone = ph, mailing_address = addr, other_email = em, updated_by = me, updated_at = stamp
     where person_id = p_person;
  else
    stamp := cur.updated_at;
  end if;
  return stamp;
end;
$$;
revoke all on function public.set_contact_details(uuid, text, text, text, timestamptz) from public, anon;
grant execute on function public.set_contact_details(uuid, text, text, text, timestamptz) to authenticated;

-- 5. The person's history includes contact detail changes (administrators read them: no organization) ----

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
                          'person_onboarding_items', 'onboarding_completions', 'person_contact_details')
         and coalesce(e.after ->> 'person_id', e.before ->> 'person_id') = pid::text)
  order by e.id desc
  limit 200
$$;
