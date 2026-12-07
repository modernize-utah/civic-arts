-- Administrators work outside the report dates (approved by Dillon 2026-11-11). Until a final report exists for
-- the organization and year, a system administrator may enter answers, add photos, approve or unlock sections,
-- and submit before Opens, after the Deadline, or when the dates are not set. A submitted report still needs
-- Reopen first. Everyone else follows the dates as before.
--
-- Every report action already asks app.report_window whether the report is open, so the bypass lives there.
-- The date rule itself moves, unchanged, to app.report_window_dates.

create or replace function app.report_window_dates(org uuid, y integer)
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

-- open: inside the dates (or reopened after the Deadline), or an administrator before a final report exists;
-- preview: before Opens; closed: after the Deadline; unset: dates not set yet.
create or replace function app.report_window(org uuid, y integer)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when app.is_system_admin()
      and not exists (select 1 from public.annual_finals f where f.organization_id = org and f.year = y) then 'open'
    else app.report_window_dates(org, y)
  end
$$;

revoke all on function app.report_window_dates(uuid, integer) from public, anon;
grant execute on function app.report_window_dates(uuid, integer) to authenticated;
