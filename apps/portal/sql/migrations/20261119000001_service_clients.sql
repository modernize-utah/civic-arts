-- External services. Administrators register a client. A client may be granted sign-in,
-- read access, event delivery, or any combination. Secrets are stored only as hashes,
-- except a webhook signing secret, which is ciphertext the app can decrypt to sign.
-- No youth records are published. An empty organization allow-list grants nothing.

-- 1. Catalog ----------------------------------------------------------------

create table public.service_scopes (
  key text primary key check (key ~ '^[a-z.]+$'),
  description text not null,
  kind text not null check (kind in ('sign_in', 'read'))
);

insert into public.service_scopes (key, description, kind) values
  ('openid', 'Sign in and receive a stable person id', 'sign_in'),
  ('profile', 'Name on the sign-in token', 'sign_in'),
  ('email', 'Email on the sign-in token', 'sign_in'),
  ('memberships', 'Active memberships and positions on the sign-in token', 'sign_in'),
  ('people.read', 'Read people', 'read'),
  ('organizations.read', 'Read organizations', 'read'),
  ('roles.read', 'Read portal roles', 'read'),
  ('memberships.read', 'Read memberships', 'read'),
  ('positions.read', 'Read position holdings', 'read');

revoke all on public.service_scopes from public, anon, authenticated;
grant select on public.service_scopes to authenticated;
alter table public.service_scopes enable row level security;
create policy service_scopes_read on public.service_scopes for select to authenticated
  using (true);
create trigger zz_view_as_guard before insert or update or delete or truncate on public.service_scopes
  for each statement execute function app.view_as_guard();

-- 2. Clients ----------------------------------------------------------------

create table public.service_clients (
  id uuid primary key default gen_random_uuid(),
  client_id text not null unique check (client_id ~ '^c[0-9a-f]{20}$'),
  name text not null check (length(btrim(name)) between 1 and 80),
  status text not null default 'active' check (status in ('active', 'revoked')),
  public_client boolean not null default false,
  skip_confirmation boolean not null default false,
  secret_hash text check (secret_hash ~ '^[0-9a-f]{64}$'),
  secret_prefix text,
  created_by uuid references public.people (id),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  check (public_client = (secret_hash is null))
);

create table public.service_domains (
  client_id uuid not null references public.service_clients (id) on delete cascade,
  host text not null check (length(host) between 1 and 253),
  primary key (client_id, host)
);

create table public.service_redirect_uris (
  client_id uuid not null references public.service_clients (id) on delete cascade,
  uri text not null check (length(uri) between 8 and 500),
  primary key (client_id, uri)
);

create table public.service_client_organizations (
  client_id uuid not null references public.service_clients (id) on delete cascade,
  organization_id uuid not null references public.organizations (id),
  primary key (client_id, organization_id)
);

create table public.service_client_scopes (
  client_id uuid not null references public.service_clients (id) on delete cascade,
  scope_key text not null references public.service_scopes (key),
  primary key (client_id, scope_key)
);

create table public.service_api_tokens (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.service_clients (id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  token_prefix text not null,
  created_by uuid references public.people (id),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  last_used_at timestamptz
);

create table public.oauth_authorization_codes (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  client_id uuid not null references public.service_clients (id),
  person_id uuid not null references public.people (id),
  redirect_uri text not null,
  scope text not null,
  code_challenge text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.oauth_access_tokens (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  client_id uuid not null references public.service_clients (id),
  person_id uuid not null references public.people (id),
  scope text not null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.oauth_refresh_tokens (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  client_id uuid not null references public.service_clients (id),
  person_id uuid not null references public.people (id),
  scope text not null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.webhook_subscriptions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.service_clients (id) on delete cascade,
  url text not null check (length(url) between 8 and 500),
  secret_ciphertext text not null check (secret_ciphertext ~ '^v1:' and length(secret_ciphertext) <= 2000),
  event_types text[] not null check (cardinality(event_types) between 1 and 20),
  organization_id uuid references public.organizations (id),
  status text not null default 'active' check (status in ('active', 'revoked')),
  created_by uuid references public.people (id),
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  organization_id uuid,
  resource text not null,
  resource_id text not null,
  payload jsonb not null,
  occurred_at timestamptz not null default now()
);

create table public.webhook_deliveries (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.webhook_events (id),
  subscription_id uuid not null references public.webhook_subscriptions (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'delivered', 'failed')),
  attempts integer not null default 0 check (attempts >= 0),
  next_attempt_at timestamptz not null default now(),
  claimed_at timestamptz,
  last_error text,
  delivered_at timestamptz,
  unique (event_id, subscription_id)
);

create index webhook_deliveries_pending_idx on public.webhook_deliveries (next_attempt_at)
  where status = 'pending';

-- 3. Helpers ----------------------------------------------------------------

create or replace function app.token_hash(p text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(sha256(convert_to(coalesce(p, ''), 'UTF8')), 'hex')
$$;

create or replace function app.pkce_s256(p_verifier text)
returns text
language sql
immutable
set search_path = ''
as $$
  select rtrim(translate(encode(sha256(convert_to(p_verifier, 'UTF8')), 'base64'), '+/', '-_'), '=')
$$;

create or replace function app.uri_host(p_uri text)
returns text
language sql
immutable
set search_path = ''
as $$
  select lower(split_part(split_part(regexp_replace(p_uri, '^https?://', ''), '/', 1), ':', 1))
$$;

create or replace function app.host_is_private(p_host text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_host in ('localhost', '127.0.0.1', '0.0.0.0', '::1', 'metadata.google.internal')
    or p_host like '%.local'
    or p_host like '%.localhost'
    or p_host ~ '^10\.'
    or p_host ~ '^127\.'
    or p_host ~ '^0\.'
    or p_host ~ '^192\.168\.'
    or p_host ~ '^169\.254\.'
    or p_host ~ '^172\.(1[6-9]|2[0-9]|3[0-1])\.'
    or p_host ~ '^100\.(6[4-9]|[7-9][0-9]|1[0-2][0-9])\.'
    or p_host ~ '^(fc|fd|fe80)'
$$;

create or replace function app.domain_ok(p_host text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_host ~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$'
    and length(p_host) <= 253
    and (p_host in ('localhost', '127.0.0.1') or not app.host_is_private(p_host))
$$;

create or replace function app.redirect_uri_ok(p_uri text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  host text;
begin
  if p_uri is null or length(p_uri) > 500 or p_uri ~ '[\s#\\@]' then return false; end if;
  if p_uri !~ '^https://[^/\s]+' and p_uri !~ '^http://(localhost|127\.0\.0\.1)(:[0-9]{1,5})?(/|$)' then
    return false;
  end if;
  host := app.uri_host(p_uri);
  if host is null or host = '' then return false; end if;
  if host not in ('localhost', '127.0.0.1') and app.host_is_private(host) then return false; end if;
  return true;
end;
$$;

create or replace function app.webhook_url_ok(p_uri text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select app.redirect_uri_ok(p_uri) and p_uri ~ '^https://' and not app.host_is_private(app.uri_host(p_uri))
$$;

create or replace function app.service_event_types()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array[
    'person.created', 'person.updated', 'person.deactivated',
    'organization.created', 'organization.updated',
    'role.created', 'role.updated',
    'membership.started', 'membership.updated', 'membership.suspended', 'membership.ended',
    'position.started', 'position.updated', 'position.ended'
  ]
$$;

create or replace function app.event_scope(p_type text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_type like 'person.%' then 'people.read'
    when p_type like 'organization.%' then 'organizations.read'
    when p_type like 'role.%' then 'roles.read'
    when p_type like 'membership.%' then 'memberships.read'
    when p_type like 'position.%' then 'positions.read'
  end
$$;

create or replace function app.require_admin()
returns uuid
language plpgsql
stable
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
begin
  if me is null or not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  return me;
end;
$$;

-- 4. Published resources (the same shape the read API and events use) ------

create or replace function app.person_resource(pid uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'name', p.display_name,
    'email', p.email,
    'active', exists (
      select 1 from public.allowed_emails a where a.person_id = p.id and a.revoked_at is null
    )
  )
  from public.people p
  where p.id = pid and p.stand_in_for is null
$$;

create or replace function app.organization_resource(oid uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', o.id, 'name', o.name, 'short_name', o.short_name, 'kind', o.kind, 'active', o.active
  )
  from public.organizations o where o.id = oid
$$;

create or replace function app.role_resource(rid uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', r.id, 'name', r.name, 'description', r.description, 'scope', r.scope, 'active', r.active
  )
  from public.roles r where r.id = rid
$$;

create or replace function app.membership_payload(
  p_id uuid, p_person uuid, p_org uuid, p_role uuid, p_starts date, p_ends date, p_suspended timestamptz
) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p_id,
    'person_id', p_person,
    'organization_id', p_org,
    'organization', (select o.short_name from public.organizations o where o.id = p_org),
    'role_id', p_role,
    'role', (select r.name from public.roles r where r.id = p_role),
    'starts_on', p_starts,
    'ends_on', p_ends,
    'suspended', p_suspended is not null
  )
$$;

create or replace function app.position_payload(
  p_id uuid, p_person uuid, p_org uuid, p_position uuid, p_starts date, p_ends date
) returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p_id,
    'person_id', p_person,
    'organization_id', p_org,
    'organization', (select o.short_name from public.organizations o where o.id = p_org),
    'position_id', p_position,
    'position', (select pos.name from public.positions pos where pos.id = p_position),
    'starts_on', p_starts,
    'ends_on', p_ends
  )
$$;

create or replace function app.person_can_read_directory(p_person uuid, p_org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    join public.roles r on r.id = m.role_id and r.active
    join public.organizations home on home.id = m.organization_id and home.active
    join public.role_permissions rp on rp.role_id = m.role_id
    where m.person_id = p_person
      and m.starts_on <= app.today()
      and (m.ends_on is null or m.ends_on >= app.today())
      and m.suspended_at is null
      and (
        rp.permission_key = 'system.admin'
        or (rp.permission_key = 'people.read' and m.organization_id = p_org)
        or (rp.permission_key = 'orgs.read_all' and home.kind = 'society')
      )
  )
$$;

-- 5. Events -----------------------------------------------------------------

create or replace function app.emit_service_event(
  p_type text, p_org uuid, p_resource text, p_resource_id text, p_payload jsonb
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  eid uuid;
begin
  if p_payload is null or p_type <> all (app.service_event_types()) then return; end if;
  insert into public.webhook_events (type, organization_id, resource, resource_id, payload)
  values (p_type, p_org, p_resource, p_resource_id, p_payload)
  returning id into eid;

  insert into public.webhook_deliveries (event_id, subscription_id)
  select eid, s.id
  from public.webhook_subscriptions s
  join public.service_clients c on c.id = s.client_id and c.status = 'active'
  where s.status = 'active'
    and p_type = any (s.event_types)
    and app.event_scope(p_type) in (
      select sc.scope_key from public.service_client_scopes sc where sc.client_id = c.id
    )
    and (
      s.organization_id is null
      or s.organization_id is not distinct from p_org
    )
    and (
      (
        p_resource = 'roles' and p_org is null
        and s.organization_id is null
        and exists (select 1 from public.service_client_organizations o where o.client_id = c.id)
      )
      or exists (
        select 1 from public.service_client_organizations o
        where o.client_id = c.id and o.organization_id = p_org
      )
    );
end;
$$;

create or replace function app.emit_person_for_orgs(p_type text, p_person uuid, p_payload jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  org uuid;
begin
  if p_payload is null then return; end if;
  for org in
    select distinct m.organization_id from public.memberships m where m.person_id = p_person
  loop
    perform app.emit_service_event(p_type, org, 'people', p_person::text, p_payload);
  end loop;
end;
$$;

create or replace function app.project_directory_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  typ text;
  payload jsonb;
begin
  if tg_table_name = 'people' then
    if tg_op = 'DELETE' then
      if old.stand_in_for is not null then return null; end if;
      payload := jsonb_build_object('id', old.id, 'name', old.display_name, 'email', old.email, 'active', false);
      perform app.emit_person_for_orgs('person.updated', old.id, payload);
    else
      if new.stand_in_for is not null then return null; end if;
      typ := case when tg_op = 'INSERT' then 'person.created' else 'person.updated' end;
      perform app.emit_person_for_orgs(typ, new.id, app.person_resource(new.id));
    end if;

  elsif tg_table_name = 'allowed_emails' then
    if tg_op <> 'UPDATE' or new.revoked_at is not distinct from old.revoked_at then return null; end if;
    typ := case when new.revoked_at is not null then 'person.deactivated' else 'person.updated' end;
    perform app.emit_person_for_orgs(typ, new.person_id, app.person_resource(new.person_id));

  elsif tg_table_name = 'organizations' then
    if tg_op = 'DELETE' then
      payload := jsonb_build_object(
        'id', old.id, 'name', old.name, 'short_name', old.short_name, 'kind', old.kind, 'active', false
      );
      perform app.emit_service_event('organization.updated', old.id, 'organizations', old.id::text, payload);
    else
      typ := case when tg_op = 'INSERT' then 'organization.created' else 'organization.updated' end;
      perform app.emit_service_event(typ, new.id, 'organizations', new.id::text, app.organization_resource(new.id));
    end if;

  elsif tg_table_name = 'roles' then
    if tg_op = 'DELETE' then
      payload := app.role_resource(old.id);
      if payload is null then
        payload := jsonb_build_object('id', old.id, 'name', old.name, 'description', old.description, 'scope', old.scope, 'active', false);
      end if;
      perform app.emit_service_event('role.updated', null, 'roles', old.id::text, payload);
    else
      typ := case when tg_op = 'INSERT' then 'role.created' else 'role.updated' end;
      perform app.emit_service_event(typ, null, 'roles', new.id::text, app.role_resource(new.id));
    end if;

  elsif tg_table_name = 'memberships' then
    if tg_op = 'INSERT' then
      typ := 'membership.started';
      payload := app.membership_payload(new.id, new.person_id, new.organization_id, new.role_id, new.starts_on, new.ends_on, new.suspended_at);
    elsif tg_op = 'DELETE' then
      typ := 'membership.ended';
      payload := app.membership_payload(old.id, old.person_id, old.organization_id, old.role_id, old.starts_on, old.ends_on, old.suspended_at);
    elsif new.suspended_at is not null and old.suspended_at is null then
      typ := 'membership.suspended';
      payload := app.membership_payload(new.id, new.person_id, new.organization_id, new.role_id, new.starts_on, new.ends_on, new.suspended_at);
    elsif new.ends_on is not null and new.ends_on < app.today()
      and (old.ends_on is null or old.ends_on >= app.today()) then
      typ := 'membership.ended';
      payload := app.membership_payload(new.id, new.person_id, new.organization_id, new.role_id, new.starts_on, new.ends_on, new.suspended_at);
    else
      typ := 'membership.updated';
      payload := app.membership_payload(new.id, new.person_id, new.organization_id, new.role_id, new.starts_on, new.ends_on, new.suspended_at);
    end if;
    perform app.emit_service_event(
      typ,
      case when tg_op = 'DELETE' then old.organization_id else new.organization_id end,
      'memberships',
      case when tg_op = 'DELETE' then old.id else new.id end::text,
      payload
    );
    perform app.emit_service_event(
      'person.updated',
      case when tg_op = 'DELETE' then old.organization_id else new.organization_id end,
      'people',
      case when tg_op = 'DELETE' then old.person_id else new.person_id end::text,
      app.person_resource(case when tg_op = 'DELETE' then old.person_id else new.person_id end)
    );

  elsif tg_table_name = 'person_positions' then
    if tg_op = 'INSERT' then
      typ := 'position.started';
      payload := app.position_payload(new.id, new.person_id, new.organization_id, new.position_id, new.starts_on, new.ends_on);
    elsif tg_op = 'DELETE' then
      typ := 'position.ended';
      payload := app.position_payload(old.id, old.person_id, old.organization_id, old.position_id, old.starts_on, old.ends_on);
    elsif new.ends_on is not null and new.ends_on < app.today()
      and (old.ends_on is null or old.ends_on >= app.today()) then
      typ := 'position.ended';
      payload := app.position_payload(new.id, new.person_id, new.organization_id, new.position_id, new.starts_on, new.ends_on);
    else
      typ := 'position.updated';
      payload := app.position_payload(new.id, new.person_id, new.organization_id, new.position_id, new.starts_on, new.ends_on);
    end if;
    perform app.emit_service_event(
      typ,
      case when tg_op = 'DELETE' then old.organization_id else new.organization_id end,
      'positions',
      case when tg_op = 'DELETE' then old.id else new.id end::text,
      payload
    );
  end if;
  return null;
end;
$$;

create trigger people_service_event after insert or update or delete on public.people
  for each row execute function app.project_directory_event();
create trigger allowed_emails_service_event after update on public.allowed_emails
  for each row execute function app.project_directory_event();
create trigger organizations_service_event after insert or update or delete on public.organizations
  for each row execute function app.project_directory_event();
create trigger roles_service_event after insert or update or delete on public.roles
  for each row execute function app.project_directory_event();
create trigger memberships_service_event after insert or update or delete on public.memberships
  for each row execute function app.project_directory_event();
create trigger person_positions_service_event after insert or update or delete on public.person_positions
  for each row execute function app.project_directory_event();

-- 6. Administrator writes ---------------------------------------------------

create or replace function public.save_service_client(
  p_name text, p_public boolean, p_skip_confirmation boolean, p_secret_hash text, p_secret_prefix text
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.require_admin();
  new_id uuid;
  cid text;
begin
  if p_public then
    if p_secret_hash is not null then raise exception 'invalid' using errcode = 'P0001'; end if;
  elsif p_secret_hash is null or p_secret_hash !~ '^[0-9a-f]{64}$' or coalesce(p_secret_prefix, '') = '' then
    raise exception 'invalid' using errcode = 'P0001';
  end if;
  if length(btrim(coalesce(p_name, ''))) not between 1 and 80 then
    raise exception 'invalid' using errcode = 'P0001';
  end if;
  cid := 'c' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 20);
  insert into public.service_clients (
    client_id, name, public_client, skip_confirmation, secret_hash, secret_prefix, created_by
  ) values (
    cid, btrim(p_name), p_public, coalesce(p_skip_confirmation, false), p_secret_hash, p_secret_prefix, me
  ) returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.update_service_client(p_id uuid, p_name text, p_skip_confirmation boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app.require_admin();
  if length(btrim(coalesce(p_name, ''))) not between 1 and 80 then
    raise exception 'invalid' using errcode = 'P0001';
  end if;
  update public.service_clients
  set name = btrim(p_name), skip_confirmation = coalesce(p_skip_confirmation, false)
  where id = p_id and status = 'active';
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
end;
$$;

create or replace function public.revoke_service_client(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app.require_admin();
  update public.service_clients
  set status = 'revoked', revoked_at = coalesce(revoked_at, now())
  where id = p_id and status = 'active';
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
  update public.service_api_tokens set revoked_at = coalesce(revoked_at, now()) where client_id = p_id;
  update public.oauth_access_tokens set revoked_at = coalesce(revoked_at, now()) where client_id = p_id;
  update public.oauth_refresh_tokens set revoked_at = coalesce(revoked_at, now()) where client_id = p_id;
  update public.webhook_subscriptions
  set status = 'revoked', revoked_at = coalesce(revoked_at, now())
  where client_id = p_id and status = 'active';
end;
$$;

create or replace function public.set_service_client_secret(p_id uuid, p_secret_hash text, p_secret_prefix text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app.require_admin();
  if p_secret_hash !~ '^[0-9a-f]{64}$' or coalesce(p_secret_prefix, '') = '' then
    raise exception 'invalid' using errcode = 'P0001';
  end if;
  update public.service_clients
  set secret_hash = p_secret_hash, secret_prefix = p_secret_prefix
  where id = p_id and status = 'active' and public_client = false;
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
end;
$$;

create or replace function public.add_service_domain(p_id uuid, p_host text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  host text := lower(btrim(coalesce(p_host, '')));
begin
  perform app.require_admin();
  if not app.domain_ok(host) then raise exception 'bad_domain' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.service_clients c where c.id = p_id and c.status = 'active') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  insert into public.service_domains (client_id, host) values (p_id, host)
  on conflict do nothing;
end;
$$;

create or replace function public.remove_service_domain(p_id uuid, p_host text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app.require_admin();
  delete from public.service_redirect_uris u
  where u.client_id = p_id and app.uri_host(u.uri) = lower(btrim(p_host));
  delete from public.service_domains d where d.client_id = p_id and d.host = lower(btrim(p_host));
end;
$$;

create or replace function public.add_service_redirect(p_id uuid, p_uri text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app.require_admin();
  if not app.redirect_uri_ok(p_uri) then raise exception 'bad_redirect' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.service_clients c where c.id = p_id and c.status = 'active') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.service_domains d where d.client_id = p_id and d.host = app.uri_host(p_uri)
  ) then
    raise exception 'bad_domain' using errcode = 'P0001';
  end if;
  insert into public.service_redirect_uris (client_id, uri) values (p_id, p_uri)
  on conflict do nothing;
end;
$$;

create or replace function public.remove_service_redirect(p_id uuid, p_uri text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app.require_admin();
  delete from public.service_redirect_uris u where u.client_id = p_id and u.uri = p_uri;
end;
$$;

create or replace function public.set_service_organizations(p_id uuid, p_orgs uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  oid uuid;
begin
  perform app.require_admin();
  if not exists (select 1 from public.service_clients c where c.id = p_id and c.status = 'active') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if exists (
    select 1 from unnest(coalesce(p_orgs, array[]::uuid[])) u(id)
    where not exists (select 1 from public.organizations o where o.id = u.id)
  ) then
    raise exception 'invalid' using errcode = 'P0001';
  end if;
  delete from public.service_client_organizations where client_id = p_id;
  foreach oid in array coalesce(p_orgs, array[]::uuid[]) loop
    insert into public.service_client_organizations (client_id, organization_id) values (p_id, oid)
    on conflict do nothing;
  end loop;
end;
$$;

create or replace function public.set_service_scopes(p_id uuid, p_scopes text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s text;
begin
  perform app.require_admin();
  if not exists (select 1 from public.service_clients c where c.id = p_id and c.status = 'active') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if exists (
    select 1 from unnest(coalesce(p_scopes, array[]::text[])) u(key)
    where not exists (select 1 from public.service_scopes sc where sc.key = u.key)
  ) then
    raise exception 'invalid_scope' using errcode = 'P0001';
  end if;
  delete from public.service_client_scopes where client_id = p_id;
  foreach s in array coalesce(p_scopes, array[]::text[]) loop
    insert into public.service_client_scopes (client_id, scope_key) values (p_id, s)
    on conflict do nothing;
  end loop;
end;
$$;

create or replace function public.add_service_api_token(p_id uuid, p_token_hash text, p_token_prefix text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.require_admin();
  new_id uuid;
begin
  if p_token_hash !~ '^[0-9a-f]{64}$' or coalesce(p_token_prefix, '') = '' then
    raise exception 'invalid' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.service_clients c where c.id = p_id and c.status = 'active') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  insert into public.service_api_tokens (client_id, token_hash, token_prefix, created_by)
  values (p_id, p_token_hash, p_token_prefix, me)
  returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.revoke_service_api_token(p_id uuid, p_token uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app.require_admin();
  update public.service_api_tokens
  set revoked_at = coalesce(revoked_at, now())
  where id = p_token and client_id = p_id and revoked_at is null;
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
end;
$$;

create or replace function public.add_service_webhook(
  p_id uuid, p_url text, p_ciphertext text, p_events text[], p_org uuid
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.require_admin();
  new_id uuid;
  ev text;
begin
  if not app.webhook_url_ok(p_url) then raise exception 'bad_url' using errcode = 'P0001'; end if;
  if coalesce(p_ciphertext, '') !~ '^v1:' then raise exception 'invalid' using errcode = 'P0001'; end if;
  if p_events is null or cardinality(p_events) < 1 then raise exception 'invalid' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.service_clients c where c.id = p_id and c.status = 'active') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.service_domains d where d.client_id = p_id and d.host = app.uri_host(p_url)
  ) then
    raise exception 'bad_domain' using errcode = 'P0001';
  end if;
  if p_org is not null and not exists (
    select 1 from public.service_client_organizations o
    where o.client_id = p_id and o.organization_id = p_org
  ) then
    raise exception 'invalid' using errcode = 'P0001';
  end if;
  foreach ev in array p_events loop
    if ev <> all (app.service_event_types()) then raise exception 'invalid' using errcode = 'P0001'; end if;
    if not exists (
      select 1 from public.service_client_scopes sc
      where sc.client_id = p_id and sc.scope_key = app.event_scope(ev)
    ) then
      raise exception 'invalid_scope' using errcode = 'P0001';
    end if;
  end loop;
  insert into public.webhook_subscriptions (client_id, url, secret_ciphertext, event_types, organization_id, created_by)
  values (p_id, p_url, p_ciphertext, p_events, p_org, me)
  returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.revoke_service_webhook(p_id uuid, p_webhook uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app.require_admin();
  update public.webhook_subscriptions
  set status = 'revoked', revoked_at = coalesce(revoked_at, now())
  where id = p_webhook and client_id = p_id and status = 'active';
  if not found then raise exception 'not_allowed' using errcode = '42501'; end if;
end;
$$;

create or replace function public.new_integration_run_key()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.require_admin();
  k text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  insert into app.settings (key, value) values ('integration_run_key_sha256', app.token_hash(k))
  on conflict (key) do update set value = excluded.value;
  return k;
end;
$$;

-- 7. Sign-in ----------------------------------------------------------------

create or replace function app.granted_scope(p_client uuid, p_scope text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  asked text;
  granted text;
begin
  granted := null;
  if coalesce(btrim(p_scope), '') = '' then
    raise exception 'invalid_scope' using errcode = 'P0001';
  end if;
  foreach asked in array string_to_array(p_scope, ' ') loop
    asked := btrim(asked);
    continue when asked = '';
    if not exists (select 1 from public.service_scopes s where s.key = asked) then
      raise exception 'invalid_scope' using errcode = 'P0001';
    end if;
    if not exists (
      select 1 from public.service_client_scopes sc
      where sc.client_id = p_client and sc.scope_key = asked
    ) then
      raise exception 'invalid_scope' using errcode = 'P0001';
    end if;
  end loop;
  select string_agg(distinct btrim(s), ' ' order by btrim(s)) into granted
  from unnest(string_to_array(p_scope, ' ')) s
  where btrim(s) <> '';
  if granted is null or granted !~ '(^| )openid( |$)' then
    raise exception 'invalid_scope' using errcode = 'P0001';
  end if;
  return granted;
end;
$$;

create or replace function app.active_service(p_client_id text)
returns public.service_clients
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c public.service_clients;
begin
  select * into c from public.service_clients s
  where s.client_id = p_client_id and s.status = 'active';
  if c.id is null then raise exception 'invalid_client' using errcode = 'P0001'; end if;
  return c;
end;
$$;

create or replace function app.client_secret_ok(c public.service_clients, p_secret text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if c.public_client then
    if coalesce(p_secret, '') <> '' then raise exception 'invalid_client' using errcode = 'P0001'; end if;
  elsif c.secret_hash is distinct from app.token_hash(coalesce(p_secret, '')) then
    raise exception 'invalid_client' using errcode = 'P0001';
  end if;
end;
$$;

create or replace function app.person_claims(p_person uuid, p_client uuid, p_scope text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  p public.people;
  memberships jsonb;
begin
  select * into p from public.people where id = p_person and stand_in_for is null;
  if p.id is null or not exists (
    select 1 from public.allowed_emails a where a.person_id = p.id and a.revoked_at is null
  ) then
    raise exception 'invalid_grant' using errcode = 'P0001';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'organization', o.short_name,
    'role', r.name,
    'positions', coalesce((
      select jsonb_agg(pos.name order by pos.name)
      from public.person_positions pp
      join public.positions pos on pos.id = pp.position_id
      where pp.person_id = p.id and pp.organization_id = o.id
        and pp.starts_on <= app.today()
        and (pp.ends_on is null or pp.ends_on >= app.today())
    ), '[]'::jsonb)
  ) order by o.short_name, r.name), '[]'::jsonb) into memberships
  from public.memberships m
  join public.organizations o on o.id = m.organization_id and o.active
  join public.roles r on r.id = m.role_id and r.active
  where m.person_id = p.id
    and m.starts_on <= app.today()
    and (m.ends_on is null or m.ends_on >= app.today())
    and m.suspended_at is null
    and exists (
      select 1 from public.service_client_organizations so
      where so.client_id = p_client and so.organization_id = o.id
    );
  return jsonb_build_object(
    'id', p.id,
    'email', case when p_scope ~ '(^| )email( |$)' then p.email end,
    'name', case when p_scope ~ '(^| )profile( |$)' then p.display_name end,
    'memberships', case when p_scope ~ '(^| )memberships( |$)' then memberships end
  );
end;
$$;

create or replace function app.issue_service_tokens(p_client uuid, p_person uuid, p_scope text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  access text := 'caswj_ak_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  refresh text := 'caswj_rt_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  insert into public.oauth_access_tokens (token_hash, client_id, person_id, scope, expires_at)
  values (app.token_hash(access), p_client, p_person, p_scope, now() + interval '15 minutes');
  insert into public.oauth_refresh_tokens (token_hash, client_id, person_id, scope, expires_at)
  values (app.token_hash(refresh), p_client, p_person, p_scope, now() + interval '14 days');
  return jsonb_build_object(
    'access_token', access,
    'refresh_token', refresh,
    'expires_in', 900,
    'scope', p_scope,
    'person', app.person_claims(p_person, p_client, p_scope)
  );
end;
$$;

create or replace function public.service_authorize_context(
  p_client_id text, p_redirect_uri text, p_scope text, p_code_challenge text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  c public.service_clients;
  granted text;
begin
  if me is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  c := app.active_service(p_client_id);
  if not app.redirect_uri_ok(p_redirect_uri) or not exists (
    select 1 from public.service_redirect_uris u
    where u.client_id = c.id and u.uri = p_redirect_uri
  ) then
    raise exception 'invalid_redirect' using errcode = 'P0001';
  end if;
  if p_code_challenge is null or p_code_challenge !~ '^[A-Za-z0-9._~-]{43,128}$' then
    raise exception 'invalid_request' using errcode = 'P0001';
  end if;
  granted := app.granted_scope(c.id, p_scope);
  return jsonb_build_object(
    'name', c.name,
    'skip_confirmation', c.skip_confirmation,
    'scope', granted
  );
end;
$$;

create or replace function public.create_service_authorization_code(
  p_client_id text, p_redirect_uri text, p_scope text, p_code_challenge text
) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  c public.service_clients;
  granted text;
  raw text := 'caswj_ac_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if me is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  perform public.service_authorize_context(p_client_id, p_redirect_uri, p_scope, p_code_challenge);
  c := app.active_service(p_client_id);
  granted := app.granted_scope(c.id, p_scope);
  insert into public.oauth_authorization_codes (
    code_hash, client_id, person_id, redirect_uri, scope, code_challenge, expires_at
  ) values (
    app.token_hash(raw), c.id, me, p_redirect_uri, granted, p_code_challenge, now() + interval '5 minutes'
  );
  return raw;
end;
$$;

create or replace function public.exchange_service_code(
  p_client_id text, p_client_secret text, p_code text, p_redirect_uri text, p_code_verifier text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.service_clients;
  row public.oauth_authorization_codes;
  tokens jsonb;
begin
  c := app.active_service(p_client_id);
  perform app.client_secret_ok(c, p_client_secret);
  if p_code_verifier is null or p_code_verifier !~ '^[A-Za-z0-9._~-]{43,128}$' then
    raise exception 'invalid_grant' using errcode = 'P0001';
  end if;
  update public.oauth_authorization_codes codes
  set used_at = now()
  where codes.code_hash = app.token_hash(coalesce(p_code, ''))
    and codes.used_at is null
    and codes.expires_at > now()
    and codes.client_id = c.id
    and codes.redirect_uri = p_redirect_uri
    and codes.code_challenge = app.pkce_s256(p_code_verifier)
  returning * into row;
  if not found then raise exception 'invalid_grant' using errcode = 'P0001'; end if;
  tokens := app.issue_service_tokens(c.id, row.person_id, row.scope);
  return tokens || jsonb_build_object('client_id', c.client_id);
end;
$$;

create or replace function public.refresh_service_token(
  p_client_id text, p_client_secret text, p_refresh_token text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.service_clients;
  row public.oauth_refresh_tokens;
  tokens jsonb;
begin
  c := app.active_service(p_client_id);
  perform app.client_secret_ok(c, p_client_secret);
  update public.oauth_refresh_tokens t
  set revoked_at = now()
  where t.token_hash = app.token_hash(coalesce(p_refresh_token, ''))
    and t.revoked_at is null
    and t.expires_at > now()
    and t.client_id = c.id
  returning * into row;
  if not found then raise exception 'invalid_grant' using errcode = 'P0001'; end if;
  -- The scope is granted again only where the client still allows it.
  if exists (
    select 1 from unnest(string_to_array(row.scope, ' ')) s(key)
    where btrim(s.key) <> '' and not exists (
      select 1 from public.service_client_scopes sc
      where sc.client_id = c.id and sc.scope_key = btrim(s.key)
    )
  ) then
    raise exception 'invalid_scope' using errcode = 'P0001';
  end if;
  tokens := app.issue_service_tokens(c.id, row.person_id, row.scope);
  return tokens || jsonb_build_object('client_id', c.client_id);
end;
$$;

-- 8. Read API ---------------------------------------------------------------

create or replace function app.integration_rows(
  p_resource text, p_orgs uuid[], p_since timestamptz, p_cursor uuid, p_limit integer, p_full boolean
) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  rec record;
  rows jsonb := '[]'::jsonb;
  n integer := 0;
  next_id text := null;
  lim integer := least(greatest(coalesce(p_limit, 100), 1), 200);
begin
  if coalesce(cardinality(p_orgs), 0) = 0 then
    return jsonb_build_object('data', '[]'::jsonb, 'next_cursor', null, 'complete', true);
  end if;

  if p_resource = 'people' then
    for rec in
      select p.id, app.person_resource(p.id) as payload
      from public.people p
      where p.stand_in_for is null
        and exists (
          select 1 from public.memberships m
          where m.person_id = p.id and m.organization_id = any (p_orgs)
        )
        and (p_cursor is null or p.id > p_cursor)
        and (
          p_full or p_since is null
          or exists (
            select 1 from public.audit_events a
            where a.occurred_at > p_since and (
              (a.table_name = 'people' and a.record_id = p.id::text)
              or (a.table_name = 'allowed_emails' and a.record_id = p.email)
              or (a.table_name = 'memberships' and a.record_id in (
                select m2.id::text from public.memberships m2 where m2.person_id = p.id
              ))
            )
          )
        )
      order by p.id
      limit lim + 1
    loop
      n := n + 1;
      if n > lim then next_id := rec.id::text; exit; end if;
      if rec.payload is not null then rows := rows || jsonb_build_array(rec.payload); end if;
    end loop;

  elsif p_resource = 'organizations' then
    for rec in
      select o.id, app.organization_resource(o.id) as payload
      from public.organizations o
      where o.id = any (p_orgs)
        and (p_cursor is null or o.id > p_cursor)
        and (
          p_full or p_since is null
          or exists (
            select 1 from public.audit_events a
            where a.table_name = 'organizations' and a.record_id = o.id::text and a.occurred_at > p_since
          )
        )
      order by o.id
      limit lim + 1
    loop
      n := n + 1;
      if n > lim then next_id := rec.id::text; exit; end if;
      rows := rows || jsonb_build_array(rec.payload);
    end loop;

  elsif p_resource = 'roles' then
    for rec in
      select r.id, app.role_resource(r.id) as payload
      from public.roles r
      where (p_cursor is null or r.id > p_cursor)
        and (
          p_full or p_since is null
          or exists (
            select 1 from public.audit_events a
            where a.table_name = 'roles' and a.record_id = r.id::text and a.occurred_at > p_since
          )
        )
      order by r.id
      limit lim + 1
    loop
      n := n + 1;
      if n > lim then next_id := rec.id::text; exit; end if;
      rows := rows || jsonb_build_array(rec.payload);
    end loop;

  elsif p_resource = 'memberships' then
    for rec in
      select m.id, app.membership_payload(
        m.id, m.person_id, m.organization_id, m.role_id, m.starts_on, m.ends_on, m.suspended_at
      ) as payload
      from public.memberships m
      join public.people p on p.id = m.person_id and p.stand_in_for is null
      where m.organization_id = any (p_orgs)
        and (p_cursor is null or m.id > p_cursor)
        and (
          p_full or p_since is null
          or exists (
            select 1 from public.audit_events a
            where a.table_name = 'memberships' and a.record_id = m.id::text and a.occurred_at > p_since
          )
        )
      order by m.id
      limit lim + 1
    loop
      n := n + 1;
      if n > lim then next_id := rec.id::text; exit; end if;
      rows := rows || jsonb_build_array(rec.payload);
    end loop;

  elsif p_resource = 'positions' then
    for rec in
      select pp.id, app.position_payload(
        pp.id, pp.person_id, pp.organization_id, pp.position_id, pp.starts_on, pp.ends_on
      ) as payload
      from public.person_positions pp
      join public.people p on p.id = pp.person_id and p.stand_in_for is null
      where pp.organization_id = any (p_orgs)
        and (p_cursor is null or pp.id > p_cursor)
        and (
          p_full or p_since is null
          or exists (
            select 1 from public.audit_events a
            where a.table_name = 'person_positions' and a.record_id = pp.id::text and a.occurred_at > p_since
          )
        )
      order by pp.id
      limit lim + 1
    loop
      n := n + 1;
      if n > lim then next_id := rec.id::text; exit; end if;
      rows := rows || jsonb_build_array(rec.payload);
    end loop;
  else
    raise exception 'invalid' using errcode = 'P0001';
  end if;

  return jsonb_build_object('data', rows, 'next_cursor', next_id, 'complete', next_id is null);
end;
$$;

create or replace function public.integration_list(
  p_token text, p_resource text, p_updated_since timestamptz, p_cursor text, p_limit integer, p_snapshot boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  client uuid;
  person uuid;
  kind text;
  scope_text text;
  scopes text[];
  orgs uuid[];
  needed text;
  cursor_id uuid := null;
  page jsonb;
  bundle jsonb := '{}'::jsonb;
  res text;
  all_complete boolean := true;
begin
  select t.client_id, t.person_id, t.scope, 'user' into client, person, scope_text, kind
  from public.oauth_access_tokens t
  join public.service_clients c on c.id = t.client_id and c.status = 'active'
  where t.token_hash = app.token_hash(coalesce(p_token, ''))
    and t.revoked_at is null
    and t.expires_at > now();

  if client is null then
    select a.client_id, null::uuid, (
      select string_agg(sc.scope_key, ' ' order by sc.scope_key)
      from public.service_client_scopes sc where sc.client_id = a.client_id
    ), 'service' into client, person, scope_text, kind
    from public.service_api_tokens a
    join public.service_clients c on c.id = a.client_id and c.status = 'active'
    where a.token_hash = app.token_hash(coalesce(p_token, ''))
      and a.revoked_at is null;
    if client is not null then
      update public.service_api_tokens set last_used_at = now()
      where token_hash = app.token_hash(p_token);
    end if;
  end if;

  if client is null then raise exception 'invalid_token' using errcode = 'P0001'; end if;

  if kind = 'user' and not exists (
    select 1 from public.allowed_emails e where e.person_id = person and e.revoked_at is null
  ) then
    raise exception 'invalid_token' using errcode = 'P0001';
  end if;

  -- A user token keeps only scopes the client still grants.
  select coalesce(array_agg(btrim(s) order by btrim(s)), array[]::text[]) into scopes
  from unnest(string_to_array(coalesce(scope_text, ''), ' ')) s
  where btrim(s) <> '' and exists (
    select 1 from public.service_client_scopes sc
    where sc.client_id = client and sc.scope_key = btrim(s)
  );

  select coalesce(array_agg(o.organization_id), array[]::uuid[]) into orgs
  from public.service_client_organizations o
  where o.client_id = client
    and (person is null or app.person_can_read_directory(person, o.organization_id));

  if p_cursor is not null and btrim(p_cursor) <> '' then
    if p_cursor !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'invalid_cursor' using errcode = 'P0001';
    end if;
    cursor_id := p_cursor::uuid;
  end if;

  if p_resource = 'directory' then
    if not exists (select 1 from unnest(scopes) s where s like '%.read') then
      raise exception 'insufficient_scope' using errcode = 'P0001';
    end if;
    foreach res in array array['people', 'organizations', 'roles', 'memberships', 'positions'] loop
      if (res || '.read') = any (scopes) then
        page := app.integration_rows(res, orgs, null, null, 200, true);
        bundle := bundle || jsonb_build_object(res, page);
        if coalesce((page ->> 'complete')::boolean, false) = false then all_complete := false; end if;
      end if;
    end loop;
    return bundle || jsonb_build_object('complete', all_complete);
  end if;

  needed := p_resource || '.read';
  if not (needed = any (scopes)) then
    raise exception 'insufficient_scope' using errcode = 'P0001';
  end if;
  return app.integration_rows(p_resource, orgs, p_updated_since, cursor_id, p_limit, coalesce(p_snapshot, false));
end;
$$;

-- 9. Delivery ---------------------------------------------------------------

create or replace function app.integration_run_key_ok(p_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_key is not null and length(p_key) >= 32 and exists (
    select 1 from app.settings s
    where s.key = 'integration_run_key_sha256' and s.value = app.token_hash(p_key)
  )
$$;

create or replace function app.take_service_deliveries()
returns setof jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  rid uuid;
  line public.webhook_deliveries;
  sub public.webhook_subscriptions;
  ev public.webhook_events;
begin
  for rid in
    select d.id
    from public.webhook_deliveries d
    join public.webhook_subscriptions s on s.id = d.subscription_id and s.status = 'active'
    join public.service_clients c on c.id = s.client_id and c.status = 'active'
    where d.status = 'pending'
      and d.next_attempt_at <= now()
      and (d.claimed_at is null or d.claimed_at < now() - interval '5 minutes')
    order by d.next_attempt_at
    limit 25
    for update of d skip locked
  loop
    update public.webhook_deliveries
    set claimed_at = now(), attempts = attempts + 1
    where id = rid
    returning * into line;
    select * into sub from public.webhook_subscriptions where id = line.subscription_id;
    select * into ev from public.webhook_events where id = line.event_id;
    return next jsonb_build_object(
      'delivery_id', line.id,
      'url', sub.url,
      'secret_ciphertext', sub.secret_ciphertext,
      'event_id', ev.id,
      'type', ev.type,
      'occurred_at', ev.occurred_at,
      'data', ev.payload
    );
  end loop;
end;
$$;

create or replace function app.finish_service_delivery(p_id uuid, p_ok boolean, p_error text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  line public.webhook_deliveries;
  wait interval;
begin
  select * into line from public.webhook_deliveries where id = p_id;
  if line.id is null then return; end if;
  if p_ok then
    update public.webhook_deliveries
    set status = 'delivered', delivered_at = now(), last_error = null, claimed_at = null
    where id = p_id;
    return;
  end if;
  if line.attempts >= 8 then
    update public.webhook_deliveries
    set status = 'failed', last_error = left(coalesce(p_error, 'failed'), 500), claimed_at = null
    where id = p_id;
    return;
  end if;
  wait := case line.attempts
    when 1 then interval '1 minute'
    when 2 then interval '5 minutes'
    when 3 then interval '15 minutes'
    else interval '1 hour'
  end;
  update public.webhook_deliveries
  set status = 'pending', claimed_at = null, next_attempt_at = now() + wait,
      last_error = left(coalesce(p_error, 'failed'), 500)
  where id = p_id;
end;
$$;

create or replace function public.integration_claim_deliveries(p_key text)
returns setof jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not app.integration_run_key_ok(p_key) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  return query select * from app.take_service_deliveries();
end;
$$;

create or replace function public.integration_finish_delivery(p_key text, p_id uuid, p_ok boolean, p_error text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not app.integration_run_key_ok(p_key) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform app.finish_service_delivery(p_id, p_ok, p_error);
end;
$$;

create or replace function public.integration_claim_deliveries_admin()
returns setof jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app.require_admin();
  return query select * from app.take_service_deliveries();
end;
$$;

create or replace function public.integration_finish_delivery_admin(p_id uuid, p_ok boolean, p_error text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform app.require_admin();
  perform app.finish_service_delivery(p_id, p_ok, p_error);
end;
$$;

-- 10. Privileges, audit, view-as, row security ------------------------------

revoke all on table
  public.service_clients, public.service_domains, public.service_redirect_uris,
  public.service_client_organizations, public.service_client_scopes, public.service_api_tokens,
  public.oauth_authorization_codes, public.oauth_access_tokens, public.oauth_refresh_tokens,
  public.webhook_subscriptions, public.webhook_events, public.webhook_deliveries
from public, anon, authenticated;

grant select on table
  public.service_clients, public.service_domains, public.service_redirect_uris,
  public.service_client_organizations, public.service_client_scopes, public.service_api_tokens,
  public.webhook_subscriptions, public.webhook_deliveries, public.webhook_events
to authenticated;

alter table public.service_clients enable row level security;
alter table public.service_domains enable row level security;
alter table public.service_redirect_uris enable row level security;
alter table public.service_client_organizations enable row level security;
alter table public.service_client_scopes enable row level security;
alter table public.service_api_tokens enable row level security;
alter table public.oauth_authorization_codes enable row level security;
alter table public.oauth_access_tokens enable row level security;
alter table public.oauth_refresh_tokens enable row level security;
alter table public.webhook_subscriptions enable row level security;
alter table public.webhook_events enable row level security;
alter table public.webhook_deliveries enable row level security;

create policy service_clients_admin on public.service_clients for select to authenticated
  using (app.is_system_admin());
create policy service_domains_admin on public.service_domains for select to authenticated
  using (app.is_system_admin());
create policy service_redirects_admin on public.service_redirect_uris for select to authenticated
  using (app.is_system_admin());
create policy service_orgs_admin on public.service_client_organizations for select to authenticated
  using (app.is_system_admin());
create policy service_scopes_admin on public.service_client_scopes for select to authenticated
  using (app.is_system_admin());
create policy service_tokens_admin on public.service_api_tokens for select to authenticated
  using (app.is_system_admin());
create policy service_webhooks_admin on public.webhook_subscriptions for select to authenticated
  using (app.is_system_admin());
create policy service_events_admin on public.webhook_events for select to authenticated
  using (app.is_system_admin());
create policy service_deliveries_admin on public.webhook_deliveries for select to authenticated
  using (app.is_system_admin());

-- Token tables have no select policy: only security-definer functions read them.

do $$
declare t text;
begin
  foreach t in array array[
    'service_clients', 'service_domains', 'service_redirect_uris', 'service_client_organizations',
    'service_client_scopes', 'service_api_tokens', 'webhook_subscriptions'
  ] loop
    execute format(
      'create trigger %I after insert or update or delete on public.%I for each row execute function app.audit_row()',
      t || '_audit', t);
    execute format(
      'create trigger zz_view_as_guard before insert or update or delete or truncate on public.%I for each statement execute function app.view_as_guard()',
      t);
  end loop;
  foreach t in array array[
    'service_scopes', 'oauth_authorization_codes', 'oauth_access_tokens', 'oauth_refresh_tokens',
    'webhook_events', 'webhook_deliveries'
  ] loop
    execute format(
      'create trigger %I after insert or update or delete on public.%I for each row execute function app.audit_row()',
      t || '_audit', t);
  end loop;
  foreach t in array array[
    'oauth_authorization_codes', 'oauth_access_tokens', 'oauth_refresh_tokens', 'webhook_events', 'webhook_deliveries'
  ] loop
    execute format(
      'create trigger zz_view_as_guard before insert or update or delete or truncate on public.%I for each statement execute function app.view_as_guard()',
      t);
  end loop;
end $$;

revoke all on function
  app.token_hash(text), app.pkce_s256(text), app.uri_host(text), app.host_is_private(text), app.domain_ok(text),
  app.redirect_uri_ok(text), app.webhook_url_ok(text), app.service_event_types(), app.event_scope(text),
  app.require_admin(), app.person_resource(uuid), app.organization_resource(uuid), app.role_resource(uuid),
  app.membership_payload(uuid, uuid, uuid, uuid, date, date, timestamptz),
  app.position_payload(uuid, uuid, uuid, uuid, date, date),
  app.person_can_read_directory(uuid, uuid),
  app.emit_service_event(text, uuid, text, text, jsonb), app.emit_person_for_orgs(text, uuid, jsonb),
  app.project_directory_event(),
  app.granted_scope(uuid, text), app.active_service(text), app.client_secret_ok(public.service_clients, text),
  app.person_claims(uuid, uuid, text), app.issue_service_tokens(uuid, uuid, text),
  app.integration_rows(text, uuid[], timestamptz, uuid, integer, boolean),
  app.integration_run_key_ok(text), app.take_service_deliveries(), app.finish_service_delivery(uuid, boolean, text)
from public, anon, authenticated;

revoke all on function
  public.save_service_client(text, boolean, boolean, text, text),
  public.update_service_client(uuid, text, boolean),
  public.revoke_service_client(uuid),
  public.set_service_client_secret(uuid, text, text),
  public.add_service_domain(uuid, text),
  public.remove_service_domain(uuid, text),
  public.add_service_redirect(uuid, text),
  public.remove_service_redirect(uuid, text),
  public.set_service_organizations(uuid, uuid[]),
  public.set_service_scopes(uuid, text[]),
  public.add_service_api_token(uuid, text, text),
  public.revoke_service_api_token(uuid, uuid),
  public.add_service_webhook(uuid, text, text, text[], uuid),
  public.revoke_service_webhook(uuid, uuid),
  public.new_integration_run_key(),
  public.service_authorize_context(text, text, text, text),
  public.create_service_authorization_code(text, text, text, text),
  public.exchange_service_code(text, text, text, text, text),
  public.refresh_service_token(text, text, text),
  public.integration_list(text, text, timestamptz, text, integer, boolean),
  public.integration_claim_deliveries(text),
  public.integration_finish_delivery(text, uuid, boolean, text),
  public.integration_claim_deliveries_admin(),
  public.integration_finish_delivery_admin(uuid, boolean, text)
from public, anon, authenticated;

grant execute on function
  public.save_service_client(text, boolean, boolean, text, text),
  public.update_service_client(uuid, text, boolean),
  public.revoke_service_client(uuid),
  public.set_service_client_secret(uuid, text, text),
  public.add_service_domain(uuid, text),
  public.remove_service_domain(uuid, text),
  public.add_service_redirect(uuid, text),
  public.remove_service_redirect(uuid, text),
  public.set_service_organizations(uuid, uuid[]),
  public.set_service_scopes(uuid, text[]),
  public.add_service_api_token(uuid, text, text),
  public.revoke_service_api_token(uuid, uuid),
  public.add_service_webhook(uuid, text, text, text[], uuid),
  public.revoke_service_webhook(uuid, uuid),
  public.new_integration_run_key(),
  public.service_authorize_context(text, text, text, text),
  public.create_service_authorization_code(text, text, text, text),
  public.integration_claim_deliveries_admin(),
  public.integration_finish_delivery_admin(uuid, boolean, text)
to authenticated;

grant execute on function
  public.exchange_service_code(text, text, text, text, text),
  public.refresh_service_token(text, text, text),
  public.integration_list(text, text, timestamptz, text, integer, boolean),
  public.integration_claim_deliveries(text),
  public.integration_finish_delivery(text, uuid, boolean, text)
to anon, authenticated;
