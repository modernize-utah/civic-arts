-- Task 2.4c: venue setups (docs/task-2-4c-criteria.md, approved 2026-11-11; from feedback FB-a0390574).
-- A venue can list named seating layouts, each with its own capacity. An event can name one; its capacity
-- then fills from the setup instead of the venue's Usual capacity. Seat maps stay in Phase 7 (task 7.1).
-- No existing data is copied or changed (decision 3).

-- 1. Setups ---------------------------------------------------------------------------------------------

create table public.venue_setups (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues (id),
  name text not null check (length(btrim(name)) > 0 and length(name) <= 80),
  capacity integer not null check (capacity >= 0),
  notes text check (notes is null or length(notes) <= 500),
  -- Criterion 3: at most one usual setup per venue (index below).
  is_usual boolean not null default false,
  retired_at timestamptz,
  created_by uuid references public.people (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Lets an event's (setup, venue) pair be checked by a foreign key: a setup always belongs to the event's venue.
  constraint venue_setups_id_venue unique (id, venue_id),
  -- A retired setup is not the usual one.
  constraint venue_setups_usual_active check (not (is_usual and retired_at is not null))
);
-- Criterion 1: the name is unique within a venue, ignoring case and outer spaces.
create unique index venue_setups_name_unique on public.venue_setups (venue_id, lower(btrim(name)));
create unique index venue_setups_one_usual on public.venue_setups (venue_id) where is_usual;

create trigger venue_setups_touch before update on public.venue_setups
  for each row execute function app.touch_updated_at();
create trigger venue_setups_audit after insert or update or delete on public.venue_setups
  for each row execute function app.audit_row();
-- Every public table carries the View-as guard (tests/db/view-as.test.mjs checks it).
create trigger zz_view_as_guard before insert or update or delete or truncate on public.venue_setups
  for each statement execute function app.view_as_guard();

-- Criterion 8: everyone signed in reads; administrators add and change; never deleted (criterion 2).
revoke all on public.venue_setups from anon;
revoke delete, truncate on public.venue_setups from authenticated;
alter table public.venue_setups enable row level security;
create policy venue_setups_read on public.venue_setups for select to authenticated using (app.is_active_person());
create policy venue_setups_admin_insert on public.venue_setups for insert to authenticated
  with check (app.is_system_admin() and created_by = app.current_person_id());
create policy venue_setups_admin_update on public.venue_setups for update to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());

-- 2. The setup on an event -------------------------------------------------------------------------------

alter table public.program_items
  add column setup_id uuid,
  -- Events only (decision 5).
  add constraint program_items_setup_event check (setup_id is null or kind = 'event'),
  -- The setup belongs to the event's venue. With no setup the key is not checked.
  add constraint program_items_setup_venue foreign key (setup_id, venue_id) references public.venue_setups (id, venue_id);

-- History rows record the setup with the other details.
create or replace function app.item_details(i public.program_items)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'item_date', i.item_date, 'name', i.name, 'activity_type', i.activity_type, 'rehearsal_kind', i.rehearsal_kind,
    'venue_id', i.venue_id, 'venue_other', i.venue_other, 'setup_id', i.setup_id, 'production_id', i.production_id,
    'is_free', i.is_free, 'residency_method', i.residency_method,
    'cancelled', i.cancelled_at is not null, 'removed', i.removed_at is not null)
$$;

-- A setup can be chosen when it belongs to the venue, is on an event, and is not retired (a retired setup
-- already on the event may stay, criterion 2). Refusal: setup_invalid.
create or replace function app.check_item_setup(p_kind text, p_venue uuid, p_setup uuid, p_old_setup uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_setup is null then return; end if;
  if p_kind <> 'event' or p_venue is null then raise exception 'setup_invalid' using errcode = 'P0001'; end if;
  perform 1 from public.venue_setups s
  where s.id = p_setup and s.venue_id = p_venue and (s.retired_at is null or p_setup is not distinct from p_old_setup);
  if not found then raise exception 'setup_invalid' using errcode = 'P0001'; end if;
end;
$$;

-- Fills the event's capacity from a number, as the person would (history, row version, count rules).
create or replace function app.fill_item_capacity(it public.program_items, p_capacity integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  cap_metric uuid;
  cur_version integer;
begin
  if p_capacity is null then return; end if;
  select m.metric_id into cap_metric from app.item_metrics m where m.role = 'capacity';
  if cap_metric is null then return; end if;
  select r.row_version into cur_version from public.item_values r where r.item_id = it.id and r.metric_id = cap_metric;
  perform app.put_item_value(it, cap_metric, p_capacity, false, null, coalesce(cur_version, 0));
end;
$$;
revoke all on function app.check_item_setup(text, uuid, uuid, uuid) from public, anon, authenticated;
revoke all on function app.fill_item_capacity(public.program_items, integer) from public, anon, authenticated;

-- 3. Adding and changing events, now with a setup --------------------------------------------------------

drop function public.add_program_item(uuid, text, date, text, text, uuid, text, uuid);
drop function public.update_program_item(uuid, integer, date, text, text, uuid, text, uuid, boolean, text);

-- As in Task 2.4, plus criterion 4: with a setup, the capacity fills from the setup instead of the venue.
create function public.add_program_item(
  p_org uuid, p_kind text, p_date date, p_name text, p_type text,
  p_venue uuid, p_venue_other text, p_production uuid, p_setup uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  org public.organizations;
  it public.program_items;
  nm text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
  other text := nullif(btrim(coalesce(p_venue_other, '')), '');
  cap integer;
begin
  if me is null or not app.can_enter_reports(p_org) then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into org from public.organizations where id = p_org and active;
  if not found then raise exception 'inactive_org' using errcode = 'P0001'; end if;
  if org.kind <> 'ao' then raise exception 'items_ao_only' using errcode = 'P0001'; end if;
  if nm = '' then raise exception 'name_required' using errcode = 'P0001'; end if;
  if p_kind not in ('event', 'rehearsal') or p_type is null then raise exception 'item_kind' using errcode = 'P0001'; end if;
  if p_date is null or app.calendar_year_of(p_date) is null then raise exception 'no_calendar_year' using errcode = 'P0001'; end if;
  if app.item_locked(p_org, p_date) then raise exception 'report_locked' using errcode = 'P0001'; end if;
  if p_venue is not null and other is not null then other := null; end if;
  perform app.check_item_links(p_org, p_venue, p_production, null, null);
  perform app.check_item_setup(p_kind, p_venue, p_setup, null);

  begin
    insert into public.program_items (organization_id, kind, item_date, name, activity_type, rehearsal_kind,
                                      venue_id, venue_other, setup_id, production_id, created_by, updated_by)
    values (p_org, p_kind, p_date, nm,
            case when p_kind = 'event' then p_type end, case when p_kind = 'rehearsal' then p_type end,
            p_venue, other, p_setup, p_production, me, me)
    returning * into it;
  exception
    when unique_violation then raise exception 'item_duplicate' using errcode = 'P0001';
    when check_violation then raise exception 'item_kind' using errcode = 'P0001';
  end;

  insert into public.program_item_history (item_id, organization_id, row_version, action, details, changed_by, changed_at)
  values (it.id, it.organization_id, it.row_version, 'added', app.item_details(it), me, it.updated_at);

  -- An event's capacity starts from the chosen setup, else the venue's usual capacity; it can be changed on the event.
  if p_kind = 'event' and p_venue is not null then
    if p_setup is not null then
      select s.capacity into cap from public.venue_setups s where s.id = p_setup;
    else
      select v.capacity into cap from public.venues v where v.id = p_venue;
    end if;
    perform app.fill_item_capacity(it, cap);
  end if;
  return it.id;
end;
$$;

-- As in Task 2.4, plus decision 7: choosing a different setup refills the capacity from it. Changing the venue
-- alone still does not refill it. The setup must belong to the (new) venue.
create function public.update_program_item(
  p_item uuid, p_expected integer, p_date date, p_name text, p_type text,
  p_venue uuid, p_venue_other text, p_production uuid, p_is_free boolean, p_residency_method text,
  p_setup uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  it public.program_items := app.item_for_change(p_item, coalesce(p_expected, -1));
  old_setup uuid := it.setup_id;
  nm text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
  other text := nullif(btrim(coalesce(p_venue_other, '')), '');
  cap integer;
begin
  if nm = '' then raise exception 'name_required' using errcode = 'P0001'; end if;
  if p_type is null then raise exception 'item_kind' using errcode = 'P0001'; end if;
  if p_date is null or app.calendar_year_of(p_date) is null then raise exception 'no_calendar_year' using errcode = 'P0001'; end if;
  if app.item_locked(it.organization_id, p_date) then raise exception 'report_locked' using errcode = 'P0001'; end if;
  if it.kind = 'rehearsal' and (p_is_free is not null or p_residency_method is not null) then
    raise exception 'event_only' using errcode = 'P0001';
  end if;
  if p_venue is not null and other is not null then other := null; end if;
  perform app.check_item_links(it.organization_id, p_venue, p_production, it.venue_id, it.production_id);
  perform app.check_item_setup(it.kind, p_venue, p_setup, old_setup);

  begin
    update public.program_items
    set item_date = p_date, name = nm,
        activity_type = case when kind = 'event' then p_type end,
        rehearsal_kind = case when kind = 'rehearsal' then p_type end,
        venue_id = p_venue, venue_other = other, setup_id = p_setup, production_id = p_production,
        is_free = p_is_free, residency_method = p_residency_method,
        row_version = row_version + 1, updated_by = me, updated_at = now()
    where id = it.id
    returning * into it;
  exception
    when unique_violation then raise exception 'item_duplicate' using errcode = 'P0001';
    when check_violation then raise exception 'item_kind' using errcode = 'P0001';
  end;

  insert into public.program_item_history (item_id, organization_id, row_version, action, details, changed_by, changed_at)
  values (it.id, it.organization_id, it.row_version, 'changed', app.item_details(it), me, it.updated_at);

  if p_setup is not null and p_setup is distinct from old_setup then
    select s.capacity into cap from public.venue_setups s where s.id = p_setup;
    perform app.fill_item_capacity(it, cap);
  end if;
  return jsonb_build_object('row_version', it.row_version, 'updated_at', it.updated_at);
end;
$$;

revoke all on function public.add_program_item(uuid, text, date, text, text, uuid, text, uuid, uuid) from public, anon;
grant execute on function public.add_program_item(uuid, text, date, text, text, uuid, text, uuid, uuid) to authenticated;
revoke all on function public.update_program_item(uuid, integer, date, text, text, uuid, text, uuid, boolean, text, uuid) from public, anon;
grant execute on function public.update_program_item(uuid, integer, date, text, text, uuid, text, uuid, boolean, text, uuid) to authenticated;
