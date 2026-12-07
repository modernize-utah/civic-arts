-- One-time production start (docs/production-setup-guide.md, Part E). Runs once, on production only,
-- after every migration is applied and only with Dillon's approval of this exact file.
-- Never run on dev (dev uses seed.sql). Real records only: no sample people, contacts, or numbers.
-- Role IDs match dev so later migrations that grant keys by role ID work the same on both.

begin;

-- Stop if anything is already here: this script runs once.
do $$
begin
  if exists (select 1 from public.organizations) or exists (select 1 from public.people) then
    raise exception 'production_start_already_ran';
  end if;
end $$;

-- 1. CASWJ and the nine artistic organizations (Dillon 2026-11-07).
insert into public.organizations (id, name, short_name, kind) values
  ('00000000-0000-4000-8000-000000000001', 'Cultural Arts Society of West Jordan', 'CASWJ', 'society');

-- Full names only, no acronyms (Dillon 2026-11-10): the short name is the full name.
insert into public.organizations (name, short_name, kind) values
  ('Jordan River Chamber Orchestra', 'Jordan River Chamber Orchestra', 'ao'),
  ('Literary Arts Society of West Jordan', 'Literary Arts Society of West Jordan', 'ao'),
  ('Sugar Factory Playhouse', 'Sugar Factory Playhouse', 'ao'),
  ('Visual Arts Society of West Jordan', 'Visual Arts Society of West Jordan', 'ao'),
  ('West Jordan Community Band', 'West Jordan Community Band', 'ao'),
  ('West Jordan Jazz Band', 'West Jordan Jazz Band', 'ao'),
  ('West Jordan Symphony', 'West Jordan Symphony', 'ao'),
  ('West Jordan Winds', 'West Jordan Winds', 'ao'),
  ('West Jordan Youth Theatre', 'West Jordan Youth Theatre', 'ao');

-- 2. Roles, without the word "Proposed" (Dillon 2026-11-07), and their permission keys as on dev.
insert into public.roles (id, name, description, scope) values
  ('00000000-0000-4000-8100-000000000001', 'System administrator', 'Full administration.', 'society'),
  ('00000000-0000-4000-8100-000000000002', 'CASWJ staff', 'Reads every organization.', 'society'),
  ('00000000-0000-4000-8100-000000000003', 'AO leader', 'Leads one artistic organization.', 'ao'),
  ('00000000-0000-4000-8100-000000000004', 'Contributor', 'Contributes to one artistic organization.', 'ao'),
  ('00000000-0000-4000-8100-000000000005', 'Board reviewer', 'Reads and scores the annual reports.', 'society');

insert into public.role_permissions (role_id, permission_key) values
  ('00000000-0000-4000-8100-000000000001', 'system.admin'),
  ('00000000-0000-4000-8100-000000000002', 'orgs.read_all'),
  ('00000000-0000-4000-8100-000000000002', 'reports.enter'),
  ('00000000-0000-4000-8100-000000000002', 'finance.read'),
  ('00000000-0000-4000-8100-000000000002', 'volunteers.names'),
  ('00000000-0000-4000-8100-000000000003', 'people.read'),
  ('00000000-0000-4000-8100-000000000003', 'contacts.read'),
  ('00000000-0000-4000-8100-000000000003', 'audit.read'),
  ('00000000-0000-4000-8100-000000000003', 'reports.enter'),
  ('00000000-0000-4000-8100-000000000003', 'reports.submit'),
  ('00000000-0000-4000-8100-000000000003', 'finance.read'),
  ('00000000-0000-4000-8100-000000000003', 'volunteers.names'),
  ('00000000-0000-4000-8100-000000000004', 'people.read'),
  ('00000000-0000-4000-8100-000000000004', 'contacts.read'),
  ('00000000-0000-4000-8100-000000000004', 'reports.enter'),
  ('00000000-0000-4000-8100-000000000005', 'summary.combined'),
  ('00000000-0000-4000-8100-000000000005', 'reports.board_read');

-- 3. Dillon: person record (not sample), System administrator at CASWJ, and on the sign-in list.
--    No invitation email is sent; he signs in himself with an emailed code.
insert into public.people (id, display_name, email, is_sample) values
  ('00000000-0000-4000-8200-000000000001', 'Dillon Workman', 'executivedirector@wjarts.org', false);

insert into public.memberships (person_id, organization_id, role_id) values
  ('00000000-0000-4000-8200-000000000001', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8100-000000000001');

insert into public.allowed_emails (email, person_id) values
  ('executivedirector@wjarts.org', '00000000-0000-4000-8200-000000000001');

-- 4. Reporting periods (Dillon 2026-11-07): calendar 2025 and 2026; fiscal years July 1 to June 30.
insert into public.reporting_periods (kind, name, starts_on, ends_on, created_by) values
  ('calendar_year', '2025', '2025-01-01', '2025-12-31', '00000000-0000-4000-8200-000000000001'),
  ('calendar_year', '2026', '2026-01-01', '2026-12-31', '00000000-0000-4000-8200-000000000001'),
  ('fiscal_year', 'FY 2024-2025', '2024-07-01', '2025-06-30', '00000000-0000-4000-8200-000000000001'),
  ('fiscal_year', 'FY 2025-2026', '2025-07-01', '2026-06-30', '00000000-0000-4000-8200-000000000001'),
  ('fiscal_year', 'FY 2026-2027', '2026-07-01', '2027-06-30', '00000000-0000-4000-8200-000000000001');

-- 5. The 2026 report year (row, questions, and rubric come from the migrations). Dillon's dates, Utah time.
update public.report_years set
  opens_at = timestamptz '2026-11-16 00:00 America/Denver',
  deadline_at = timestamptz '2027-01-31 23:59 America/Denver',
  board_review_starts_on = '2027-02-06',
  board_review_ends_on = '2027-02-27',
  board_meeting_on = '2027-02-13',
  finalized_on = '2027-02-28',
  updated_by = '00000000-0000-4000-8200-000000000001'
where year = 2026;

do $$
begin
  if (select count(*) from public.report_years where year = 2026 and opens_at is not null) <> 1 then
    raise exception 'report_year_2026_missing';
  end if;
end $$;

commit;
