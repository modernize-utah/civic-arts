-- Fishbone tool: new boards start with no bones (approved by Dillon 2026-11-14). People add bones with
-- "+ Add a bone". Existing boards keep their bones. Same as 20261113000002 otherwise: security definer,
-- 20 new boards a day across everyone, one at a time, and only this function can insert boards.
--
-- `seeded` stays true on new boards: pages loaded before this release reseed six bones on any board where
-- it is false, so true keeps them from adding bones to an empty board.

create or replace function public.fishbone_new_board()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  s text;
begin
  -- One at a time, so two people starting boards at once can't both slip past the daily cap.
  perform pg_advisory_xact_lock(hashtext('fishbone_new_board'));
  if (select count(*) from public.fishbone_boards where created_at > now() - interval '1 day') >= 20 then
    raise exception 'fishbone_daily_limit' using errcode = 'P0001',
      hint = 'At most 20 new boards a day. Try again tomorrow or reuse a board.';
  end if;
  loop
    s := (select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', 1 + floor(random() * 31)::int, 1), '')
          from generate_series(1, 8));
    exit when not exists (select 1 from public.fishbone_boards where slug = s);
  end loop;
  insert into public.fishbone_boards (slug, seeded) values (s, true);
  return s;
end;
$$;
revoke all on function public.fishbone_new_board() from public;
grant execute on function public.fishbone_new_board() to anon, authenticated;
