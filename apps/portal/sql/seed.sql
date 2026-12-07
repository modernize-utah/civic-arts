-- Development seed. Every person and contact here is fictional. Emails use the reserved example.com domain.
-- No youth records of any kind. Fixed IDs so tests can refer to them.
-- Starting roles are the proposed concepts from the handoff (§4), not an approved hierarchy.

insert into public.organizations (id, name, short_name, kind) values
  ('00000000-0000-4000-8000-000000000001', 'Cultural Arts Society of West Jordan', 'CASWJ', 'society'),
  ('00000000-0000-4000-8000-000000000002', 'West Jordan Symphony', 'WJS', 'ao'),
  ('00000000-0000-4000-8000-000000000003', 'West Jordan Youth Theatre', 'WJYT', 'ao');

insert into public.roles (id, name, description, scope) values
  ('00000000-0000-4000-8100-000000000001', 'System administrator', 'Proposed. Full administration.', 'society'),
  ('00000000-0000-4000-8100-000000000002', 'CASWJ staff', 'Proposed. Reads every organization, no changes.', 'society'),
  ('00000000-0000-4000-8100-000000000003', 'AO leader', 'Proposed. Leads one artistic organization.', 'ao'),
  ('00000000-0000-4000-8100-000000000004', 'Contributor', 'Proposed. Contributes to one artistic organization.', 'ao'),
  ('00000000-0000-4000-8100-000000000005', 'Board reviewer', 'Proposed. Permissions open.', 'society');

insert into public.role_permissions (role_id, permission_key) values
  ('00000000-0000-4000-8100-000000000001', 'system.admin'),
  ('00000000-0000-4000-8100-000000000003', 'people.read'),
  ('00000000-0000-4000-8100-000000000003', 'contacts.read'),
  ('00000000-0000-4000-8100-000000000003', 'audit.read'),
  ('00000000-0000-4000-8100-000000000004', 'people.read'),
  ('00000000-0000-4000-8100-000000000004', 'contacts.read'),
  ('00000000-0000-4000-8100-000000000002', 'orgs.read_all'),
  ('00000000-0000-4000-8100-000000000002', 'reports.enter'),
  ('00000000-0000-4000-8100-000000000003', 'reports.enter'),
  ('00000000-0000-4000-8100-000000000003', 'reports.submit'),
  ('00000000-0000-4000-8100-000000000004', 'reports.enter'),
  ('00000000-0000-4000-8100-000000000002', 'finance.read'),
  ('00000000-0000-4000-8100-000000000003', 'finance.read'),
  ('00000000-0000-4000-8100-000000000002', 'volunteers.names'),
  ('00000000-0000-4000-8100-000000000003', 'volunteers.names'),
  ('00000000-0000-4000-8100-000000000005', 'summary.combined'),
  ('00000000-0000-4000-8100-000000000005', 'reports.board_read'),
  ('00000000-0000-4000-8100-000000000002', 'people.contact'),
  ('00000000-0000-4000-8100-000000000003', 'people.contact'),
  ('00000000-0000-4000-8100-000000000003', 'calendar.propose');

insert into public.people (id, display_name, email, city_of_residence, is_sample) values
  ('00000000-0000-4000-8200-000000000001', 'Sample Admin', 'sample.admin@example.com', 'West Jordan', true),
  ('00000000-0000-4000-8200-000000000002', 'Sample Staff', 'sample.staff@example.com', 'West Jordan', true),
  ('00000000-0000-4000-8200-000000000003', 'Sample WJS Leader', 'sample.wjs.leader@example.com', 'South Jordan', true),
  ('00000000-0000-4000-8200-000000000004', 'Sample WJS Contributor', 'sample.wjs.contributor@example.com', 'Taylorsville', true),
  ('00000000-0000-4000-8200-000000000005', 'Sample WJYT Leader', 'sample.wjyt.leader@example.com', 'West Jordan', true),
  ('00000000-0000-4000-8200-000000000006', 'Sample Former WJS Member', 'sample.former@example.com', 'Riverton', true),
  ('00000000-0000-4000-8200-000000000007', 'Sample Board Reviewer', 'sample.board@example.com', 'West Jordan', true);

insert into public.allowed_emails (email, person_id)
select email, id from public.people;

insert into public.memberships (person_id, organization_id, role_id, starts_on, ends_on) values
  ('00000000-0000-4000-8200-000000000001', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8100-000000000001', '2026-01-01', null),
  ('00000000-0000-4000-8200-000000000002', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8100-000000000002', '2026-01-01', null),
  ('00000000-0000-4000-8200-000000000003', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8100-000000000003', '2026-01-01', null),
  ('00000000-0000-4000-8200-000000000004', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8100-000000000004', '2026-01-01', null),
  ('00000000-0000-4000-8200-000000000005', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8100-000000000003', '2026-01-01', null),
  ('00000000-0000-4000-8200-000000000006', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8100-000000000003', '2025-07-01', '2026-06-30'),
  ('00000000-0000-4000-8200-000000000007', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8100-000000000005', '2026-01-01', null);

-- Adult sample contacts only.
insert into public.contacts (id, organization_id, name, email, city_of_residence, category) values
  ('00000000-0000-4000-8300-000000000001', '00000000-0000-4000-8000-000000000002', 'Sample Venue Manager', 'venue@example.com', 'West Jordan', 'venue'),
  ('00000000-0000-4000-8300-000000000002', '00000000-0000-4000-8000-000000000002', 'Sample Sponsor Contact', 'sponsor@example.com', 'Sandy', 'sponsor'),
  ('00000000-0000-4000-8300-000000000003', '00000000-0000-4000-8000-000000000003', 'Sample Adult Volunteer', 'volunteer@example.com', 'West Jordan', 'adult volunteer'),
  ('00000000-0000-4000-8300-000000000004', '00000000-0000-4000-8000-000000000003', 'Sample Costume Vendor', 'costumes@example.com', 'Murray', 'vendor');

insert into public.import_batches (id, organization_id, file_name, file_hash, row_count, status) values
  ('00000000-0000-4000-8400-000000000001', '00000000-0000-4000-8000-000000000002', 'wjs-sample.csv', repeat('a', 64), 2, 'committed'),
  ('00000000-0000-4000-8400-000000000002', '00000000-0000-4000-8000-000000000003', 'wjyt-sample.csv', repeat('b', 64), 2, 'committed');

insert into public.releases (version, notes) values
  ('0.1.0', 'App shell: navigation sidebar, footer, and version display.');

-- Task 5b: sample positions and onboarding checklists. Item, group, and position lists come from the migration.
insert into public.person_positions (person_id, organization_id, position_id, starts_on) values
  ('00000000-0000-4000-8200-000000000003', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8500-000000000001', '2026-01-01'),
  ('00000000-0000-4000-8200-000000000005', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8500-000000000001', '2026-01-01'),
  ('00000000-0000-4000-8200-000000000004', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8500-000000000008', '2026-01-01'),
  ('00000000-0000-4000-8200-000000000001', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8500-000000000004', '2026-01-01');

insert into public.person_onboarding_groups (person_id, group_id, organization_id) values
  ('00000000-0000-4000-8200-000000000001', '00000000-0000-4000-8700-000000000001', '00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8200-000000000002', '00000000-0000-4000-8700-000000000002', '00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8200-000000000007', '00000000-0000-4000-8700-000000000003', '00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8200-000000000003', '00000000-0000-4000-8700-000000000004', '00000000-0000-4000-8000-000000000002'),
  ('00000000-0000-4000-8200-000000000004', '00000000-0000-4000-8700-000000000005', '00000000-0000-4000-8000-000000000002'),
  ('00000000-0000-4000-8200-000000000005', '00000000-0000-4000-8700-000000000004', '00000000-0000-4000-8000-000000000003');

insert into public.person_onboarding_items (person_id, item_id)
select g.person_id, gi.item_id
from public.person_onboarding_groups g
join public.onboarding_group_items gi on gi.group_id = g.group_id
on conflict do nothing;

insert into public.onboarding_completions (person_id, item_id, done_on, recorded_by) values
  ('00000000-0000-4000-8200-000000000003', '00000000-0000-4000-8600-000000000001', '2026-10-01', '00000000-0000-4000-8200-000000000001'),
  ('00000000-0000-4000-8200-000000000003', '00000000-0000-4000-8600-000000000007', '2026-01-15', '00000000-0000-4000-8200-000000000001'),
  ('00000000-0000-4000-8200-000000000003', '00000000-0000-4000-8600-000000000008', '2025-02-01', '00000000-0000-4000-8200-000000000001'),
  ('00000000-0000-4000-8200-000000000004', '00000000-0000-4000-8600-000000000001', '2026-09-10', '00000000-0000-4000-8200-000000000001');
