-- Step 13 code review fix (Dillon, 2026-11-17, question window): the Organization profile is locked only while the
-- report whose Organization section is approved is still open. Before, a report that passed its deadline
-- unsubmitted kept the profile locked for every later year, because a closed report cannot be unlocked.
-- Only app.org_profile_locked changes; no table, row, policy or grant changes.
create or replace function app.org_profile_locked(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.annual_reports r
    join public.report_section_approvals s on s.report_id = r.id and s.section = 'organization' and s.approved
    where r.organization_id = org and not r.locked and app.report_window(org, r.year) = 'open')
$$;
