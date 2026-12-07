-- Phase 1 schema: tables from docs/data-dictionary.md.
-- Row-level security, permission helpers, and auditing are in the next migration.
-- Hard rule: no table holds individual youth records, youth names, or birth dates.

create schema if not exists app;

-- Lowercase and trim any email column before it is stored.
create or replace function app.normalize_email()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.email is not null then
    new.email := lower(btrim(new.email));
  end if;
  return new;
end;
$$;

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  short_name text not null unique,
  kind text not null check (kind in ('society', 'ao')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- One identity per adult person, across every role and organization.
create table public.people (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users (id) on delete set null,
  display_name text not null check (length(btrim(display_name)) > 0),
  email text not null unique check (email = lower(email) and email like '%_@_%'),
  city_of_residence text,
  is_sample boolean not null default false,
  created_by uuid references public.people (id),
  created_at timestamptz not null default now()
);

-- Registered before invitation. Sign-in is refused unless the email is here and not revoked.
create table public.allowed_emails (
  email text primary key check (email = lower(email) and email like '%_@_%'),
  person_id uuid not null unique references public.people (id),
  registered_by uuid references public.people (id),
  registered_at timestamptz not null default now(),
  invited_at timestamptz,
  revoked_at timestamptz
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  scope text not null check (scope in ('society', 'ao')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Fixed list of actions the database checks. Changed only by migration.
create table public.permissions (
  key text primary key check (key ~ '^[a-z_]+\.[a-z_]+$'),
  description text not null
);

create table public.role_permissions (
  role_id uuid not null references public.roles (id) on delete cascade,
  permission_key text not null references public.permissions (key),
  primary key (role_id, permission_key)
);

-- ends_on is the last day the membership is active. A past ends_on grants nothing.
-- suspended_at pauses a membership without ending it (rare); clearing it reactivates.
-- Who suspended or reactivated, and when, is kept in audit_events.
create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people (id),
  organization_id uuid not null references public.organizations (id),
  role_id uuid not null references public.roles (id),
  starts_on date not null default current_date,
  ends_on date,
  suspended_at timestamptz,
  suspension_reason text,
  created_by uuid references public.people (id),
  created_at timestamptz not null default now(),
  check (ends_on is null or ends_on >= starts_on),
  check (suspension_reason is null or suspended_at is not null)
);
create index memberships_person_idx on public.memberships (person_id);
create index memberships_org_idx on public.memberships (organization_id);

create table public.import_batches (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  file_name text not null,
  file_hash text not null check (file_hash ~ '^[0-9a-f]{64}$'),
  row_count integer check (row_count >= 0),
  status text not null default 'previewed' check (status in ('previewed', 'committed', 'failed')),
  error_summary text,
  created_by uuid references public.people (id),
  created_at timestamptz not null default now()
);
-- The same file cannot be imported twice into the same organization. A failed attempt can be retried.
create unique index import_batches_no_duplicate_file
  on public.import_batches (organization_id, file_hash)
  where status <> 'failed';

create table public.import_rows (
  id bigint generated always as identity primary key,
  batch_id uuid not null references public.import_batches (id),
  row_number integer not null check (row_number > 0),
  status text not null check (status in ('ok', 'error', 'skipped')),
  message text,
  unique (batch_id, row_number)
);

-- Adult contacts only. Phase 1 is sample data only, enforced here; lifting it needs a later, approved migration.
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  name text not null check (length(btrim(name)) > 0),
  email text check (email = lower(email)),
  phone text,
  city_of_residence text,
  category text,
  source_import_id uuid references public.import_batches (id),
  is_sample boolean not null default true check (is_sample),
  created_by uuid references public.people (id),
  created_at timestamptz not null default now()
);
create index contacts_org_idx on public.contacts (organization_id);

-- Append-only history. Written only by the audit trigger.
create table public.audit_events (
  id bigint generated always as identity primary key,
  actor_person_id uuid references public.people (id),
  organization_id uuid references public.organizations (id),
  action text not null check (action in ('insert', 'update', 'delete')),
  table_name text not null,
  record_id text,
  before jsonb,
  after jsonb,
  occurred_at timestamptz not null default now()
);
create index audit_events_org_idx on public.audit_events (organization_id, occurred_at desc);

create table public.releases (
  version text primary key,
  git_sha text,
  released_at timestamptz not null default now(),
  notes text
);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid not null references public.people (id),
  directed_to text not null check (directed_to in ('board', 'admin')),
  body text not null check (length(btrim(body)) > 0),
  page_path text,
  release_version text,
  status text not null default 'new' check (status in ('new', 'in_review', 'closed')),
  created_at timestamptz not null default now()
);

create trigger people_normalize_email before insert or update of email on public.people
  for each row execute function app.normalize_email();
create trigger allowed_emails_normalize_email before insert or update of email on public.allowed_emails
  for each row execute function app.normalize_email();
create trigger contacts_normalize_email before insert or update of email on public.contacts
  for each row execute function app.normalize_email();

-- Actions the app checks. Who holds them is configured through roles.
insert into public.permissions (key, description) values
  ('system.admin', 'Full administration of the portal'),
  ('people.read', 'View people and memberships in the organization'),
  ('contacts.read', 'View contacts in the organization'),
  ('contacts.import', 'Import sample contacts into the organization'),
  ('audit.read', 'View change history for the organization');
