-- Task 2.1 (approved 2026-11-05, docs/task-2-1-criteria.md): reporting periods.
-- Calendar and fiscal years are shared by all organizations; seasons belong to one organization;
-- grant and custom periods belong to CASWJ or one organization and may overlap.
-- Administrators change periods; everyone signed in reads them. Periods are archived, never deleted.

create table public.reporting_periods (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('calendar_year', 'fiscal_year', 'season', 'grant', 'custom')),
  organization_id uuid references public.organizations (id),
  name text not null check (length(btrim(name)) > 0 and length(name) <= 120),
  starts_on date not null,
  ends_on date not null,
  archived_at timestamptz,
  created_by uuid references public.people (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reporting_periods_order check (ends_on >= starts_on),
  -- Calendar and fiscal years belong to everyone; seasons to one organization.
  constraint reporting_periods_owner check (
    (kind in ('calendar_year', 'fiscal_year') and organization_id is null)
    or (kind = 'season' and organization_id is not null)
    or kind in ('grant', 'custom')
  ),
  constraint reporting_periods_calendar_dates check (
    kind <> 'calendar_year'
    or (extract(month from starts_on) = 1 and extract(day from starts_on) = 1
        and ends_on = (starts_on + interval '1 year' - interval '1 day')::date)
  ),
  constraint reporting_periods_fiscal_dates check (
    kind <> 'fiscal_year'
    or (extract(month from starts_on) = 7 and extract(day from starts_on) = 1
        and ends_on = (starts_on + interval '1 year' - interval '1 day')::date)
  )
);

-- One calendar year and one fiscal year per year.
create unique index reporting_periods_one_year on public.reporting_periods (kind, starts_on)
  where kind in ('calendar_year', 'fiscal_year');
create index reporting_periods_org_idx on public.reporting_periods (organization_id);

-- Seasons of one organization cannot overlap, and seasons, grant, and custom periods need an active
-- organization. Checked in a trigger (archived seasons count too: restore one instead of adding a copy).
create or replace function app.check_reporting_period()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.organization_id is not null
     and not exists (select 1 from public.organizations o where o.id = new.organization_id and o.active) then
    raise exception 'inactive_org' using errcode = 'P0001';
  end if;
  if new.kind = 'season' and exists (
    select 1 from public.reporting_periods p
    where p.kind = 'season'
      and p.organization_id = new.organization_id
      and p.id <> new.id
      and p.starts_on <= new.ends_on
      and p.ends_on >= new.starts_on
  ) then
    raise exception 'season_overlap' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger reporting_periods_check before insert or update on public.reporting_periods
  for each row execute function app.check_reporting_period();
create trigger reporting_periods_touch before update on public.reporting_periods
  for each row execute function app.touch_updated_at();
create trigger reporting_periods_audit after insert or update or delete on public.reporting_periods
  for each row execute function app.audit_row();

-- Never deleted (criterion 3); the history keeps every change.
revoke all on public.reporting_periods from anon;
revoke delete, truncate on public.reporting_periods from authenticated;

alter table public.reporting_periods enable row level security;

create policy reporting_periods_read on public.reporting_periods for select to authenticated
  using (app.is_active_person());
create policy reporting_periods_admin_insert on public.reporting_periods for insert to authenticated
  with check (app.is_system_admin() and created_by = app.current_person_id());
create policy reporting_periods_admin_update on public.reporting_periods for update to authenticated
  using (app.is_system_admin()) with check (app.is_system_admin());

revoke all on function app.check_reporting_period() from public, anon, authenticated;
