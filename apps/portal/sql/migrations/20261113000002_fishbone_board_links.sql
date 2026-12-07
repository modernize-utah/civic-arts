-- Fishbone tool: separate live boards, each at its own address (portal.wjarts.org/fishbone-tool/<slug>).
-- Approved by Dillon 2026-11-13: anyone on the page can start a board, at most 20 new boards a day across
-- everyone; the Diagrams menu lists every board. The original board keeps the slug 'main' and the plain
-- /fishbone-tool address. Browsers still cannot insert boards directly; only this function can.
--
-- Lock one board after its meeting, in the SQL editor:
--   update public.fishbone_boards set locked = true where slug = '<slug>';

alter table public.fishbone_boards add column created_at timestamptz not null default now();
update public.fishbone_boards set created_at = updated_at;

-- Starts a board with six empty bones and returns its slug: 8 random letters and digits.
create or replace function public.fishbone_new_board()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  s text;
  b uuid;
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
  insert into public.fishbone_boards (slug, seeded) values (s, true) returning id into b;
  insert into public.fishbone_bones (board_id, name, sort_order) select b, '', g from generate_series(1, 6) as g;
  return s;
end;
$$;
revoke all on function public.fishbone_new_board() from public;
grant execute on function public.fishbone_new_board() to anon, authenticated;
