-- One-time, production only (CASWJ Web Software Tools database, approved by Dillon 2026-11-10).
-- Runs before the portal migrations. Two old tool tables have the names the portal uses
-- (organizations, people) and hold nothing meaningful (Dillon). They are moved, not deleted, to a
-- "legacy" section that the public key cannot reach. The agenda tables and files stay where they are.
-- A JSON backup of every tool table was taken first (2026-11-10).

begin;

create schema legacy;
revoke all on schema legacy from public, anon, authenticated;

alter table public.organizations set schema legacy;
alter table public.people set schema legacy;

alter table legacy.organizations enable row level security;
alter table legacy.people enable row level security;
revoke all on legacy.organizations, legacy.people from public, anon, authenticated;

commit;
