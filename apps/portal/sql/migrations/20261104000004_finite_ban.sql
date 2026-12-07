-- Fix: the auth service cannot read banned_until = 'infinity' ("Database error finding user"),
-- so a revoked account got a server error instead of a normal refusal.
-- Block for 100 years instead, which the auth service reads as banned.

create or replace function app.sync_auth_ban()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.revoked_at is distinct from old.revoked_at then
    update auth.users u
    set banned_until = case when new.revoked_at is null then null else now() + interval '100 years' end
    from public.people p
    where p.id = new.person_id and u.id = p.auth_user_id;
  end if;
  return new;
end;
$$;

-- Repair any account blocked with the old value.
update auth.users set banned_until = now() + interval '100 years' where banned_until = 'infinity';
