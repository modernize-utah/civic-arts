-- Budget sheet links (approved by Dillon 2026-11-11). Each organization's Budget & Actuals Google Sheet for a
-- fiscal year, shown on Budgets as a link that opens in a new tab, like the earlier-report link on the annual
-- report. One link per organization per fiscal year. Only people who can see that organization's finance
-- figures see it; only administrators add, change, or clear it.

create table public.budget_sheet_links (
  organization_id uuid not null references public.organizations (id),
  period_id uuid not null references public.reporting_periods (id),
  url text not null check (url ~ '^https://' and length(url) <= 500),
  updated_by uuid not null references public.people (id),
  updated_at timestamptz not null default now(),
  primary key (organization_id, period_id)
);

create trigger budget_sheet_links_audit after insert or update or delete on public.budget_sheet_links
  for each row execute function app.audit_row();
create trigger zz_view_as_guard before insert or update or delete or truncate on public.budget_sheet_links
  for each statement execute function app.view_as_guard();

alter table public.budget_sheet_links enable row level security;
revoke all on public.budget_sheet_links from anon;
revoke insert, update, delete, truncate on public.budget_sheet_links from authenticated;
grant select on public.budget_sheet_links to authenticated;
create policy budget_sheet_links_read on public.budget_sheet_links for select to authenticated
  using (app.can_see_finance(organization_id));

-- Administrators: save or clear (empty link) the sheet link for an organization's fiscal year.
-- Unlike imports, a submitted fiscal-year report does not lock the link.
create or replace function public.save_budget_sheet_url(p_org uuid, p_period uuid, p_url text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  per public.reporting_periods;
  u text := nullif(btrim(coalesce(p_url, '')), '');
begin
  if app.current_person_id() is null or not app.is_active_person() or not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform 1 from public.organizations where id = p_org and active;
  if not found then raise exception 'inactive_org' using errcode = 'P0001'; end if;
  select * into per from public.reporting_periods where id = p_period;
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
  if per.kind <> 'fiscal_year' then raise exception 'budget_fiscal_year' using errcode = 'P0001'; end if;
  if per.organization_id is not null and per.organization_id <> p_org then
    raise exception 'period_org' using errcode = 'P0001';
  end if;
  if u is not null and (u !~ '^https://' or length(u) > 500) then raise exception 'bad_url' using errcode = 'P0001'; end if;
  if u is null then
    delete from public.budget_sheet_links where organization_id = p_org and period_id = p_period;
  else
    insert into public.budget_sheet_links (organization_id, period_id, url, updated_by)
    values (p_org, p_period, u, app.current_person_id())
    on conflict (organization_id, period_id)
      do update set url = excluded.url, updated_by = excluded.updated_by, updated_at = now();
  end if;
end;
$$;

revoke all on function public.save_budget_sheet_url(uuid, uuid, text) from public, anon;
grant execute on function public.save_budget_sheet_url(uuid, uuid, text) to authenticated;
