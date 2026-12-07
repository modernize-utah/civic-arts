-- Task 2.6 (approved 2026-11-06, docs/task-2-6-criteria.md): financial spreadsheet inputs.
-- An administrator brings in an AO's General Operating budget from a CSV export of its Budget & Actuals
-- sheet. The file is read and checked on the administrator's device; only the matched lines, the row
-- problems, the budget notes, and a fingerprint of the file reach the database, in one all-or-nothing call.
-- Each import keeps its own figures (Proposed, Projected, Actual), so the newest import is the current
-- budget and earlier imports are its history. Approved and Amended versions are separate and never changed
-- by an import. Finance figures are read only by finance.read holders, CASWJ staff (through a CASWJ
-- membership), and a current Treasurer of the organization. No QuickBooks access of any kind.

-- 1. Who sees finance figures (decision 1) -----------------------------------------------------------

insert into public.permissions (key, description) values
  ('finance.read', 'See the organization''s budget and actual figures (CASWJ memberships: every organization)');

-- Treasurer, from the Phase 1 position list (fixed ID, so renaming the position is safe).
create table app.finance_positions (position_id uuid primary key references public.positions (id));
insert into app.finance_positions (position_id)
select id from public.positions where id = '00000000-0000-4000-8500-000000000004';
revoke all on app.finance_positions from public, anon, authenticated;

create or replace function app.can_see_finance(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.is_active_person() and org is not null and (
    app.is_system_admin()
    or app.holds('finance.read', org)
    or exists (select 1 from public.organizations s where s.kind = 'society' and s.active and app.holds('finance.read', s.id))
    or exists (
      select 1 from public.person_positions pp
      join app.finance_positions f on f.position_id = pp.position_id
      join public.organizations o on o.id = pp.organization_id and o.active
      where pp.person_id = app.current_person_id() and pp.organization_id = org
        and pp.starts_on <= app.today() and (pp.ends_on is null or pp.ends_on >= app.today())
    )
  )
$$;

-- 2. The Budget Template line list (criterion 20) ----------------------------------------------------

create table public.budget_lines (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('earned', 'public', 'private', 'expense', 'inkind')),
  grp text not null check (length(grp) between 1 and 100),
  name text not null check (length(name) between 1 and 200),
  -- Other spellings found in the sheet, matched without case or punctuation.
  match_names text[] not null default '{}',
  -- The group's "Other (please itemize)" line: rows the AO typed under it are kept as its itemized lines.
  is_other boolean not null default false,
  sort integer not null,
  active boolean not null default true,
  unique (grp, name)
);

insert into public.budget_lines (category, grp, name, match_names, is_other, sort) values
  ('earned', 'Earned Income', 'Ticket Sales', '{}', false, 10),
  ('earned', 'Earned Income', 'Participant Fees/Tuition', '{"Paricipant Fees/Tuition"}', false, 20),
  ('earned', 'Earned Income', 'Merchandise/Concessions Sales', '{}', false, 30),
  ('earned', 'Earned Income', 'Cast DVD & T-Shirt Sales', '{}', false, 40),
  ('earned', 'Earned Income', 'Other', '{"Other (please itemize)"}', true, 50),
  ('public', 'Public Support', 'CASWJ Funding', '{}', false, 110),
  ('public', 'Public Support', 'City', '{}', false, 120),
  ('public', 'Public Support', 'State', '{}', false, 130),
  ('public', 'Public Support', 'County', '{}', false, 140),
  ('public', 'Public Support', 'Other', '{"Other (please itemize)"}', true, 150),
  ('private', 'Private Support', 'Business/Corporate Donations or Grants', '{"Business/Corporate Donations or Grants (Please List)"}', false, 210),
  ('private', 'Private Support', 'Event Program Advertising/Sponsorship', '{}', false, 220),
  ('private', 'Private Support', 'Business/Individual Donations', '{"Buisness/Individual Donations"}', false, 230),
  ('private', 'Private Support', 'Fundraising Events', '{}', false, 240),
  ('private', 'Private Support', 'Other', '{"Other (please itemize)"}', true, 250),
  ('expense', 'Artistic & Professional Services', 'Honorariums, artists, contracts (as paid on 1099)', '{}', false, 310),
  ('expense', 'Artistic & Professional Services', 'Other', '{}', true, 320),
  ('expense', 'Travel & Lodging', 'Travel & Lodging', '{}', false, 410),
  ('expense', 'Travel & Lodging', 'Other', '{}', true, 420),
  ('expense', 'Facility', 'Facility Rental/Mortgage', '{}', false, 510),
  ('expense', 'Facility', 'Facility Operations & Maintenance', '{}', false, 520),
  ('expense', 'Facility', 'Other', '{}', true, 530),
  ('expense', 'Storage & Moving', 'Moving Expenses (U-Haul or Trailer)', '{}', false, 610),
  ('expense', 'Storage & Moving', 'Storage Expenses', '{}', false, 620),
  ('expense', 'Storage & Moving', 'Other', '{}', true, 630),
  ('expense', 'Royalties, Licensing Fees, Scripts, Music', 'Royalties & Licensing Fees', '{}', false, 710),
  ('expense', 'Royalties, Licensing Fees, Scripts, Music', 'Scripts', '{}', false, 720),
  ('expense', 'Royalties, Licensing Fees, Scripts, Music', 'Sheet Music', '{}', false, 730),
  ('expense', 'Royalties, Licensing Fees, Scripts, Music', 'Other', '{}', true, 740),
  ('expense', 'Production/Program', 'Costumes', '{}', false, 810),
  ('expense', 'Production/Program', 'Stage Props', '{}', false, 820),
  ('expense', 'Production/Program', 'Equipment Rental', '{}', false, 830),
  ('expense', 'Production/Program', 'Set building materials/rentals', '{"Set building materials/ rentals"}', false, 840),
  ('expense', 'Production/Program', 'Set purchases', '{}', false, 850),
  ('expense', 'Production/Program', 'Printing Scripts & Music', '{}', false, 860),
  ('expense', 'Production/Program', 'Printing Programs', '{}', false, 870),
  ('expense', 'Production/Program', 'New Instruments & Instrument Repairs', '{}', false, 880),
  ('expense', 'Production/Program', 'Cast & Artist expenses: Gifts', '{"Gifts"}', false, 890),
  ('expense', 'Production/Program', 'Cast & Artist expenses: Meals, Food, Drinks', '{"Meals, Food, Drinks"}', false, 891),
  ('expense', 'Production/Program', 'Cast & Artist expenses: Appreciation Event', '{"Appreciation Event"}', false, 892),
  ('expense', 'Production/Program', 'Cast & Artist expenses: T-Shirts', '{"T-Shirts"}', false, 893),
  ('expense', 'Production/Program', 'Cast & Artist expenses: DVDs', '{"DVDs"}', false, 894),
  ('expense', 'Production/Program', 'Other', '{"Other (Please Itemize)"}', true, 899),
  ('expense', 'Marketing', 'Printing Posters & Signs for advertising', '{}', false, 910),
  ('expense', 'Marketing', 'Facebook & IG Ads', '{}', false, 920),
  ('expense', 'Marketing', 'Other Advertising', '{}', false, 930),
  ('expense', 'Marketing', 'Other', '{}', true, 940),
  ('expense', 'Concessions & Merchandise Costs', 'Food & Drinks for Concessions Sale', '{}', false, 1010),
  ('expense', 'Concessions & Merchandise Costs', 'Merchandise for Sale', '{}', false, 1020),
  ('expense', 'Concessions & Merchandise Costs', 'Other', '{}', true, 1030),
  ('expense', 'Office Expenses', 'Hot Spot/Internet', '{}', false, 1110),
  ('expense', 'Office Expenses', 'Other Office Supplies (paper, printer, ink, pens, ect)', '{"Other Office Supplies"}', false, 1120),
  ('expense', 'Office Expenses', 'Other Supplies (misc)', '{}', false, 1130),
  ('expense', 'Office Expenses', 'Postage', '{}', false, 1140),
  ('expense', 'Office Expenses', 'Books, subscriptions, references', '{}', false, 1150),
  ('expense', 'Office Expenses', 'Printing', '{}', false, 1160),
  ('expense', 'Office Expenses', 'Other', '{"Other (Please Itemize)"}', true, 1170),
  ('inkind', 'In-kind', 'In-kind services', '{"In-kind services (explain justification if needed)"}', false, 1210),
  ('inkind', 'In-kind', 'In-kind goods', '{}', false, 1220);

create trigger budget_lines_audit after insert or update or delete on public.budget_lines
  for each row execute function app.audit_row();

-- 3. Imports and their figures --------------------------------------------------------------------

create table public.budget_imports (
  id uuid primary key default gen_random_uuid(),
  -- Order of arrival: the highest is the current budget (two imports can share a timestamp).
  seq bigint generated always as identity unique,
  organization_id uuid not null references public.organizations (id),
  period_id uuid not null references public.reporting_periods (id),
  fingerprint text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  file_name text not null check (length(file_name) between 1 and 255),
  rows_ready integer not null check (rows_ready >= 0),
  rows_problem integer not null check (rows_problem >= 0),
  -- Row problems: [{"row": 12, "reason": "..."}], row numbers and reasons only.
  problems jsonb not null default '[]' check (jsonb_typeof(problems) = 'array'),
  -- Sheet subtotals that differ from the sum of their lines: [{"row": 12, "label": "...", "column": "...", "difference": 10}].
  total_warnings jsonb not null default '[]' check (jsonb_typeof(total_warnings) = 'array'),
  -- The sheet's BUDGET NOTES block (decision 11).
  notes text check (notes is null or length(notes) <= 2000),
  created_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  unique (organization_id, period_id, fingerprint)
);
create index budget_imports_org_period_idx on public.budget_imports (organization_id, period_id, seq desc);

create table public.budget_import_lines (
  id uuid primary key default gen_random_uuid(),
  import_id uuid not null references public.budget_imports (id),
  organization_id uuid not null references public.organizations (id),
  line_id uuid not null references public.budget_lines (id),
  -- The name the AO typed for an itemized "Other" line; '' for a template line.
  item_name text not null default '' check (length(item_name) <= 200),
  proposed numeric(14, 2) check (proposed is null or proposed >= 0),
  projected numeric(14, 2) check (projected is null or projected >= 0),
  actual numeric(14, 2) check (actual is null or actual >= 0),
  row_number integer not null check (row_number > 0),
  unique (import_id, line_id, item_name)
);

-- 4. Approved and Amended versions (decision 4: the CASWJ Board approves each year) ----------------

create table public.budget_approvals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  period_id uuid not null references public.reporting_periods (id),
  -- 1 is the approved budget; 2 and up are amendments.
  number integer not null check (number >= 1),
  kind text not null check (kind in ('approved', 'amended')),
  decided_on date not null,
  note text check (note is null or length(note) <= 1000),
  reason text check (reason is null or length(reason) <= 1000),
  from_import_id uuid references public.budget_imports (id),
  created_by uuid not null references public.people (id),
  created_at timestamptz not null default now(),
  unique (organization_id, period_id, number),
  check ((kind = 'approved') = (number = 1)),
  check (kind = 'approved' or reason is not null)
);

create table public.budget_approval_lines (
  id uuid primary key default gen_random_uuid(),
  approval_id uuid not null references public.budget_approvals (id),
  organization_id uuid not null references public.organizations (id),
  line_id uuid not null references public.budget_lines (id),
  item_name text not null default '' check (length(item_name) <= 200),
  amount numeric(14, 2) check (amount is null or amount >= 0),
  unique (approval_id, line_id, item_name)
);

create trigger budget_imports_audit after insert or update or delete on public.budget_imports
  for each row execute function app.audit_row();
create trigger budget_approvals_audit after insert or update or delete on public.budget_approvals
  for each row execute function app.audit_row();
create trigger budget_import_lines_audit after insert or update or delete on public.budget_import_lines
  for each row execute function app.audit_row();
create trigger budget_approval_lines_audit after insert or update or delete on public.budget_approval_lines
  for each row execute function app.audit_row();

revoke all on public.budget_lines, public.budget_imports, public.budget_import_lines, public.budget_approvals,
  public.budget_approval_lines from anon;
revoke insert, update, delete, truncate on public.budget_lines, public.budget_imports, public.budget_import_lines,
  public.budget_approvals, public.budget_approval_lines from authenticated;

alter table public.budget_lines enable row level security;
alter table public.budget_imports enable row level security;
alter table public.budget_import_lines enable row level security;
alter table public.budget_approvals enable row level security;
alter table public.budget_approval_lines enable row level security;

create policy budget_lines_read on public.budget_lines for select to authenticated using (app.is_active_person());
create policy budget_imports_read on public.budget_imports for select to authenticated
  using (app.can_see_finance(organization_id));
create policy budget_import_lines_read on public.budget_import_lines for select to authenticated
  using (app.can_see_finance(organization_id));
create policy budget_approvals_read on public.budget_approvals for select to authenticated
  using (app.can_see_finance(organization_id));
create policy budget_approval_lines_read on public.budget_approval_lines for select to authenticated
  using (app.can_see_finance(organization_id));

-- 5. Checks shared by import, approve, and amend ----------------------------------------------------

-- Administrator, active organization, a fiscal-year period that is not archived, not another
-- organization's period, and not locked by a submitted fiscal-year report (criterion 28).
create or replace function app.budget_period_check(p_org uuid, p_period uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  per public.reporting_periods;
begin
  if app.current_person_id() is null or not app.is_active_person() or not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform 1 from public.organizations where id = p_org and active;
  if not found then raise exception 'inactive_org' using errcode = 'P0001'; end if;
  select * into per from public.reporting_periods where id = p_period;
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
  if per.kind <> 'fiscal_year' then raise exception 'budget_fiscal_year' using errcode = 'P0001'; end if;
  if per.archived_at is not null then raise exception 'period_archived' using errcode = 'P0001'; end if;
  if per.organization_id is not null and per.organization_id <> p_org then
    raise exception 'period_org' using errcode = 'P0001';
  end if;
  perform 1 from public.report_submissions s where s.organization_id = p_org and s.period_id = p_period and s.locked;
  if found then raise exception 'report_locked' using errcode = 'P0001'; end if;
end;
$$;

-- An amount: null (not entered) or 0 or more with at most 2 decimal places (criterion 6, decision 9).
create or replace function app.budget_amount_ok(v numeric)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select v is null or (v >= 0 and v = round(v, 2) and v < 1000000000000)
$$;

-- 6. Functions people call --------------------------------------------------------------------------

-- Criteria 1 to 11: saves one checked file. p_lines: [{"line_id", "item_name", "proposed", "projected",
-- "actual", "row"}]. p_problems: [{"row", "reason"}]. All or nothing. Refusals (P0001): budget_file_used,
-- budget_lines_bad, budget_fiscal_year, report_locked, period_archived, period_org, inactive_org.
-- 42501: not_allowed. Returns the import id.
create or replace function public.import_budget(
  p_org uuid, p_period uuid, p_fingerprint text, p_file_name text,
  p_lines jsonb, p_problems jsonb, p_total_warnings jsonb, p_notes text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  imp uuid;
  r record;
  n integer := 0;
  notes text := nullif(btrim(coalesce(p_notes, '')), '');
begin
  perform app.budget_period_check(p_org, p_period);
  if p_fingerprint is null or p_fingerprint !~ '^[0-9a-f]{64}$'
     or p_file_name is null or length(btrim(p_file_name)) = 0 or length(p_file_name) > 255
     or p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0
     or jsonb_array_length(p_lines) > 2000
     or p_problems is null or jsonb_typeof(p_problems) <> 'array' or jsonb_array_length(p_problems) > 2000
     or p_total_warnings is null or jsonb_typeof(p_total_warnings) <> 'array' or jsonb_array_length(p_total_warnings) > 500
     or length(notes) > 2000 then
    raise exception 'budget_lines_bad' using errcode = 'P0001';
  end if;

  begin
    insert into public.budget_imports (organization_id, period_id, fingerprint, file_name, rows_ready, rows_problem,
                                       problems, total_warnings, notes, created_by)
    values (p_org, p_period, p_fingerprint, btrim(p_file_name), jsonb_array_length(p_lines), jsonb_array_length(p_problems),
            p_problems, p_total_warnings, notes, me)
    returning id into imp;
  exception when unique_violation then
    raise exception 'budget_file_used' using errcode = 'P0001';
  end;

  for r in
    select x.line_id, coalesce(btrim(x.item_name), '') as item_name, x.proposed, x.projected, x.actual, x.row, l.id as found,
           l.is_other, l.category
    from jsonb_to_recordset(p_lines) as x(line_id uuid, item_name text, proposed numeric, projected numeric, actual numeric, row integer)
    left join public.budget_lines l on l.id = x.line_id and l.active
  loop
    if r.found is null or r.row is null or r.row < 1 or length(r.item_name) > 200
       or (r.item_name <> '' and not r.is_other)
       or not app.budget_amount_ok(r.proposed) or not app.budget_amount_ok(r.projected) or not app.budget_amount_ok(r.actual) then
      raise exception 'budget_lines_bad' using errcode = 'P0001';
    end if;
    begin
      insert into public.budget_import_lines (import_id, organization_id, line_id, item_name, proposed, projected, actual, row_number)
      values (imp, p_org, r.line_id, r.item_name, r.proposed, r.projected, r.actual, r.row);
    exception when unique_violation then
      raise exception 'budget_lines_bad' using errcode = 'P0001';
    end;
    n := n + 1;
  end loop;
  return imp;
end;
$$;

-- Criterion 13: an administrator marks the newest import's Proposed figures Approved, with the date of
-- the Board meeting that approved it. Refusals: budget_already_approved, budget_no_import, budget_date,
-- note_too_long, and the period checks.
create or replace function public.approve_budget(p_org uuid, p_period uuid, p_decided_on date, p_note text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  imp uuid;
  appr uuid;
  n text := nullif(btrim(coalesce(p_note, '')), '');
begin
  perform app.budget_period_check(p_org, p_period);
  if p_decided_on is null or p_decided_on > app.today() then raise exception 'budget_date' using errcode = 'P0001'; end if;
  if length(n) > 1000 then raise exception 'note_too_long' using errcode = 'P0001'; end if;
  perform 1 from public.budget_approvals where organization_id = p_org and period_id = p_period;
  if found then raise exception 'budget_already_approved' using errcode = 'P0001'; end if;
  select id into imp from public.budget_imports where organization_id = p_org and period_id = p_period
  order by seq desc limit 1;
  if imp is null then raise exception 'budget_no_import' using errcode = 'P0001'; end if;

  begin
    insert into public.budget_approvals (organization_id, period_id, number, kind, decided_on, note, from_import_id, created_by)
    values (p_org, p_period, 1, 'approved', p_decided_on, n, imp, me)
    returning id into appr;
  exception when unique_violation then
    raise exception 'budget_already_approved' using errcode = 'P0001';
  end;
  insert into public.budget_approval_lines (approval_id, organization_id, line_id, item_name, amount)
  select appr, p_org, l.line_id, l.item_name, l.proposed from public.budget_import_lines l where l.import_id = imp;
  return appr;
end;
$$;

-- Criterion 13: an amendment is a new numbered version with a date and a required reason. p_lines lists
-- every line of the amended budget: [{"line_id", "item_name", "amount"}]. Refusals: budget_not_approved,
-- budget_reason, budget_date, budget_lines_bad, and the period checks.
create or replace function public.amend_budget(p_org uuid, p_period uuid, p_decided_on date, p_reason text, p_lines jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  last integer;
  appr uuid;
  why text := nullif(btrim(coalesce(p_reason, '')), '');
  r record;
begin
  perform app.budget_period_check(p_org, p_period);
  if p_decided_on is null or p_decided_on > app.today() then raise exception 'budget_date' using errcode = 'P0001'; end if;
  if why is null or length(why) > 1000 then raise exception 'budget_reason' using errcode = 'P0001'; end if;
  select max(number) into last from public.budget_approvals where organization_id = p_org and period_id = p_period;
  if last is null then raise exception 'budget_not_approved' using errcode = 'P0001'; end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 or jsonb_array_length(p_lines) > 2000 then
    raise exception 'budget_lines_bad' using errcode = 'P0001';
  end if;

  begin
    insert into public.budget_approvals (organization_id, period_id, number, kind, decided_on, reason, created_by)
    values (p_org, p_period, last + 1, 'amended', p_decided_on, why, me)
    returning id into appr;
  exception when unique_violation then
    raise exception 'report_conflict' using errcode = 'P0001';
  end;
  for r in
    select x.line_id, coalesce(btrim(x.item_name), '') as item_name, x.amount, l.id as found, l.is_other
    from jsonb_to_recordset(p_lines) as x(line_id uuid, item_name text, amount numeric)
    left join public.budget_lines l on l.id = x.line_id
  loop
    if r.found is null or length(r.item_name) > 200 or (r.item_name <> '' and not r.is_other)
       or not app.budget_amount_ok(r.amount) then
      raise exception 'budget_lines_bad' using errcode = 'P0001';
    end if;
    begin
      insert into public.budget_approval_lines (approval_id, organization_id, line_id, item_name, amount)
      values (appr, p_org, r.line_id, r.item_name, r.amount);
    exception when unique_violation then
      raise exception 'budget_lines_bad' using errcode = 'P0001';
    end;
  end loop;
  return appr;
end;
$$;

-- Organizations whose finance figures the signed-in person may see (the Budgets page list).
create or replace function public.my_finance_orgs()
returns table (id uuid, name text, short_name text, kind text)
language sql
stable
security definer
set search_path = ''
as $$
  select o.id, o.name, o.short_name, o.kind
  from public.organizations o
  where o.active and app.can_see_finance(o.id)
  order by o.kind desc, o.name
$$;

-- Names for "Imported by" and "Approved by" on the Budgets page, for finance readers only.
create or replace function public.finance_people(p_org uuid)
returns table (id uuid, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name
  from public.people p
  where app.can_see_finance(p_org)
    and (exists (select 1 from public.budget_imports i where i.organization_id = p_org and i.created_by = p.id)
      or exists (select 1 from public.budget_approvals a where a.organization_id = p_org and a.created_by = p.id))
$$;

revoke all on function app.can_see_finance(uuid), app.budget_period_check(uuid, uuid), app.budget_amount_ok(numeric)
  from public, anon;
grant execute on function app.can_see_finance(uuid) to authenticated;
revoke all on function app.budget_period_check(uuid, uuid), app.budget_amount_ok(numeric) from authenticated;
revoke all on function public.import_budget(uuid, uuid, text, text, jsonb, jsonb, jsonb, text) from public, anon;
grant execute on function public.import_budget(uuid, uuid, text, text, jsonb, jsonb, jsonb, text) to authenticated;
revoke all on function public.approve_budget(uuid, uuid, date, text) from public, anon;
grant execute on function public.approve_budget(uuid, uuid, date, text) to authenticated;
revoke all on function public.amend_budget(uuid, uuid, date, text, jsonb) from public, anon;
grant execute on function public.amend_budget(uuid, uuid, date, text, jsonb) to authenticated;
revoke all on function public.my_finance_orgs() from public, anon;
grant execute on function public.my_finance_orgs() to authenticated;
revoke all on function public.finance_people(uuid) from public, anon;
grant execute on function public.finance_people(uuid) to authenticated;

-- 7. Give finance.read to the starting roles (fixed IDs from the dev seed; skipped where a role is not
--    there). AO leader: own AO. CASWJ staff: every organization, through CASWJ. Contributors: no.
insert into public.role_permissions (role_id, permission_key)
select r.id, 'finance.read'
from public.roles r
where r.id in ('00000000-0000-4000-8100-000000000003', '00000000-0000-4000-8100-000000000002')
on conflict do nothing;
