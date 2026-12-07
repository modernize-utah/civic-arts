-- Step 15, Finance in the sidebar (docs/tasks/task-15-finance-sidebar-criteria.md), Part B.
-- The finance Google Forms leave the annual report and get their own page for every AO member, CASWJ staff and
-- administrators. Each form gets an icon picked by administrators from a fixed list. The table stays
-- administrator-only; everyone else reads the active forms through public.my_finance_forms().
-- No seed data. Only the five production forms' icons are set, by name, where those rows exist (B.5).

-- 1. The icon (B.1) --------------------------------------------------------------------------------------------

-- The fixed list of icon keys (Lucide names). One place, used by the column check and save_finance_form.
create or replace function app.finance_form_icons()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['credit-card', 'file-check', 'arrow-left-right', 'banknote', 'trending-up', 'receipt', 'file-text', 'hand-coins']
$$;

-- A constant default adds the column without rewriting the table. app.audit_row keeps the icon in the history
-- with the rest of the row.
alter table public.finance_form_links
  add column icon text not null default 'receipt'
  constraint finance_form_links_icon_check check (icon = any (app.finance_form_icons()));
comment on column public.finance_form_links.icon is
  'Step 15: the chip icon, one of app.finance_form_icons(); picked by administrators.';

-- 2. Who sees the forms (B.2; Dillon 2026-11-18: CASWJ staff, not board reviewers) --------------------------------

-- Administrators, CASWJ staff (reads every organization), anyone with a current membership or position in an
-- active AO, and finance positions (such as Treasurer) in any active organization. A board reviewer with no
-- AO role is not included. View as: the viewed identity, through app.my_memberships() and app.my_positions().
create or replace function public.sees_finance_forms()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person() and (
    app.is_system_admin()
    or app.reads_all_orgs()
    or exists (
      select 1 from app.my_memberships() m
      join public.roles r on r.id = m.role_id and r.active
      join public.organizations o on o.id = m.organization_id and o.active and o.kind = 'ao')
    or exists (
      select 1 from app.my_positions() pp
      join public.positions p on p.id = pp.position_id and p.active
      join public.organizations o on o.id = pp.organization_id and o.active
      where o.kind = 'ao' or exists (select 1 from app.finance_positions f where f.position_id = pp.position_id))
  )
$$;

-- The active forms, in order, for the Finance forms page (C.1, C.3). Everyone else gets no rows.
create or replace function public.my_finance_forms()
returns table (id uuid, name text, url text, icon text, form_position integer)
language sql
stable
security definer
set search_path = ''
as $$
  select f.id, f.name, f.url, f.icon, f.position from public.finance_form_links f
  where f.active and public.sees_finance_forms()
  order by f.position, f.name
$$;

-- 3. Saving takes the icon (B.3) -----------------------------------------------------------------------------------

-- The old six-argument version is replaced (no overloads left behind).
drop function public.save_finance_form(uuid, text, text, integer, boolean, integer);

-- Administrators add or change a form link. p_id null adds one. p_icon null keeps the current icon (receipt on a
-- new form). Refusals: bad_form, bad_icon, form_conflict (P0001); not_allowed (42501).
create or replace function public.save_finance_form(p_id uuid, p_name text, p_url text, p_position integer,
                                                    p_active boolean, p_expected integer, p_icon text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  n text := btrim(coalesce(p_name, ''));
  u text := btrim(coalesce(p_url, ''));
  cur public.finance_form_links;
  fid uuid;
begin
  if me is null or not app.is_active_person() or not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if n = '' or length(n) > 80 or u !~ '^https://docs\.google\.com/forms/[^[:space:]]+$' or length(u) > 500 then
    raise exception 'bad_form' using errcode = 'P0001';
  end if;
  if p_icon is not null and not (p_icon = any (app.finance_form_icons())) then
    raise exception 'bad_icon' using errcode = 'P0001';
  end if;
  if p_id is null then
    insert into public.finance_form_links (name, url, position, active, icon, created_by, updated_by)
    values (n, u, coalesce(p_position, 0), coalesce(p_active, true), coalesce(p_icon, 'receipt'), me, me)
    returning id into fid;
    return fid;
  end if;
  select * into cur from public.finance_form_links x where x.id = p_id for update;
  if not found then raise exception 'bad_form' using errcode = 'P0001'; end if;
  if coalesce(p_expected, 0) <> cur.row_version then raise exception 'form_conflict' using errcode = 'P0001'; end if;
  update public.finance_form_links
  set name = n, url = u, position = coalesce(p_position, cur.position), active = coalesce(p_active, cur.active),
      icon = coalesce(p_icon, cur.icon), row_version = cur.row_version + 1, updated_by = me, updated_at = now()
  where id = cur.id;
  return cur.id;
end;
$$;

-- 4. The report no longer shows forms (B.4, Part E) ------------------------------------------------------------------

drop function public.report_finance_forms(uuid);

comment on policy finance_form_links_read on public.finance_form_links is
  'Administrators only. Everyone else gets the active forms through public.my_finance_forms() (Step 15).';

-- 5. The five production forms' icons, by name, only where those rows exist (B.5) -----------------------------------

update public.finance_form_links f
set icon = v.icon
from (values ('Expense Card Tracking', 'credit-card'), ('Check Request', 'file-check'),
             ('Reimbursement Form', 'arrow-left-right'), ('General Operating Expense Tracking', 'banknote'),
             ('Income Form', 'trending-up')) as v(name, icon)
where f.name = v.name and f.icon is distinct from v.icon;

-- 6. Grants --------------------------------------------------------------------------------------------------------

revoke all on function app.finance_form_icons() from public, anon;
grant execute on function app.finance_form_icons() to authenticated;
revoke all on function public.sees_finance_forms(), public.my_finance_forms(),
  public.save_finance_form(uuid, text, text, integer, boolean, integer, text) from public, anon;
grant execute on function public.sees_finance_forms(), public.my_finance_forms(),
  public.save_finance_form(uuid, text, text, integer, boolean, integer, text) to authenticated;
