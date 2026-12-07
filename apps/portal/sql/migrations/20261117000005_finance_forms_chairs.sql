-- Step 13 role check fix (Dillon, 2026-11-17, question window): the AO's current Chair and Vice Chair always see
-- the finance forms, even without the AO leader role. Only public.report_finance_forms changes; no table, row,
-- policy or grant changes. As in 20261117000004, plus app.is_ao_chair.
create or replace function public.report_finance_forms(p_org uuid)
returns table (id uuid, name text, url text, form_position integer)
language sql
stable
security definer
set search_path = ''
as $$
  select f.id, f.name, f.url, f.position from public.finance_form_links f
  where f.active and (app.can_submit_reports(p_org) or app.is_ao_chair(p_org))
    and exists (select 1 from public.organizations o where o.id = p_org and o.active and o.kind = 'ao')
  order by f.position, f.name
$$;
