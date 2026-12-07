-- Revoking a registered email removes that person's sign-in account entirely (Dillon, 2026-11-04:
-- a revoked person must not receive a code). Email codes go to blocked accounts, but with no
-- account the Before User Created hook refuses to create one for a revoked email, so nothing is sent.
-- The person record, memberships, and history stay. people.auth_user_id becomes null (on delete set null),
-- which the people audit trigger records. Restoring the email lets the next sign-in create and link a new account.

create or replace function app.sync_auth_ban()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.revoked_at is not null and old.revoked_at is null then
    delete from auth.users u
    using public.people p
    where p.id = new.person_id and u.id = p.auth_user_id;
  end if;
  return new;
end;
$$;

-- Accounts already blocked under the old approach: remove them the same way.
delete from auth.users u
using public.people p
join public.allowed_emails a on a.person_id = p.id
where u.id = p.auth_user_id and a.revoked_at is not null;
