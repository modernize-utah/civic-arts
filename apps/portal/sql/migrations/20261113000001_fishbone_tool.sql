-- Fishbone tool (portal.wjarts.org/fishbone-tool): one public, no-login collaborative board for the
-- 2026-11-14 strategy meeting. Approved by Dillon 2026-11-13 as the one exception to invitation-only access
-- (docs/decision-log.md). Signed-out visitors can read and write ONLY these fishbone_* tables, and only while
-- a board is unlocked. No personal data beyond a self-typed display name and color.
--
-- Lock after the meeting (read-only for everyone), in the SQL editor:
--   update public.fishbone_boards set locked = true where slug = 'main';   -- false to reopen

create table public.fishbone_boards (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,40}$'),
  title text not null default '' check (char_length(title) <= 80),
  session_date date,
  problem text not null default '' check (char_length(problem) <= 200),
  saved_id uuid,
  seeded boolean not null default false,
  locked boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.fishbone_bones (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.fishbone_boards(id) on delete cascade,
  name text not null default '' check (char_length(name) <= 40),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.fishbone_notes (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.fishbone_boards(id) on delete cascade,
  bone_id uuid not null references public.fishbone_bones(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 280),
  author_name text not null check (char_length(author_name) between 1 and 40),
  color text not null check (color in ('#2E86DE','#10AC84','#EE5253','#F79F1F','#8E44AD','#00A8B5','#E84393','#6C5CE7','#7F8C2D','#B9770E')),
  client_id text not null check (char_length(client_id) between 1 and 64),
  created_at timestamptz not null default now()
);

-- One color per person per board: the primary key is (board, color).
create table public.fishbone_color_claims (
  board_id uuid not null references public.fishbone_boards(id) on delete cascade,
  color text not null check (color in ('#2E86DE','#10AC84','#EE5253','#F79F1F','#8E44AD','#00A8B5','#E84393','#6C5CE7','#7F8C2D','#B9770E')),
  client_id text not null check (char_length(client_id) between 1 and 64),
  author_name text not null check (char_length(author_name) between 1 and 40),
  claimed_at timestamptz not null default now(),
  primary key (board_id, color)
);

create table public.fishbone_saved (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.fishbone_boards(id) on delete cascade,
  title text not null default '' check (char_length(title) <= 80),
  session_date date,
  payload jsonb not null check (pg_column_size(payload) < 200000),
  saved_by text not null default '' check (char_length(saved_by) <= 40),
  saved_at timestamptz not null default now()
);

create index on public.fishbone_bones (board_id);
create index on public.fishbone_notes (board_id);
create index on public.fishbone_notes (bone_id);
create index on public.fishbone_saved (board_id);

-- True when the board exists and is not locked.
create or replace function public.fishbone_board_open(b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fishbone_boards where id = b and not locked)
$$;
revoke all on function public.fishbone_board_open(uuid) from public;
grant execute on function public.fishbone_board_open(uuid) to anon, authenticated;

alter table public.fishbone_boards       enable row level security;
alter table public.fishbone_bones        enable row level security;
alter table public.fishbone_notes        enable row level security;
alter table public.fishbone_color_claims enable row level security;
alter table public.fishbone_saved        enable row level security;

-- Start from nothing (default privileges grant everything, including truncate), then grant back
-- only what the page needs.
revoke all on public.fishbone_boards, public.fishbone_bones, public.fishbone_notes,
              public.fishbone_color_claims, public.fishbone_saved from anon, authenticated;

-- Boards: readable by anyone; a few fields editable while unlocked; no insert or delete from the browser.
-- `locked` is not in the column list, so only the database owner can lock or unlock.
create policy fishbone_boards_read on public.fishbone_boards for select to anon, authenticated using (true);
create policy fishbone_boards_edit on public.fishbone_boards for update to anon, authenticated
  using (not locked) with check (not locked);
grant select on public.fishbone_boards to anon, authenticated;
grant update (title, session_date, problem, saved_id, seeded, updated_at) on public.fishbone_boards to anon, authenticated;

-- Child tables: read always, write only while the board is open.
do $$
declare t text;
begin
  foreach t in array array['fishbone_bones','fishbone_notes','fishbone_color_claims','fishbone_saved'] loop
    execute format('create policy %1$s_read on public.%1$s for select to anon, authenticated using (true)', t);
    execute format('create policy %1$s_insert on public.%1$s for insert to anon, authenticated with check (public.fishbone_board_open(board_id))', t);
    execute format('create policy %1$s_update on public.%1$s for update to anon, authenticated using (public.fishbone_board_open(board_id)) with check (public.fishbone_board_open(board_id))', t);
    execute format('create policy %1$s_delete on public.%1$s for delete to anon, authenticated using (public.fishbone_board_open(board_id))', t);
    execute format('grant select, insert, update, delete on public.%1$s to anon, authenticated', t);
    execute format('alter table public.%1$s replica identity full', t);
  end loop;
end $$;

-- A note must sit on a bone of the same board, on insert and on update (moving a note).
create policy fishbone_notes_same_board_insert on public.fishbone_notes as restrictive for insert to anon, authenticated
  with check (exists (select 1 from public.fishbone_bones b where b.id = bone_id and b.board_id = fishbone_notes.board_id));
create policy fishbone_notes_same_board_update on public.fishbone_notes as restrictive for update to anon, authenticated
  using (true)
  with check (exists (select 1 from public.fishbone_bones b where b.id = bone_id and b.board_id = fishbone_notes.board_id));

alter table public.fishbone_boards replica identity full;

-- Every public table carries:
-- * the history trigger (tests/db/phase1.test.mjs 6): signed-out changes are recorded with no actor and no
--   organization, with before and after, so a wiped or vandalized board can be rebuilt from audit_events;
-- * the View as read-only guard (tests/db/view-as.test.mjs). It acts only while a signed-in administrator
--   is viewing the portal read-only; signed-out visitors are never affected.
do $$
declare t text;
begin
  foreach t in array array['fishbone_boards','fishbone_bones','fishbone_notes','fishbone_color_claims','fishbone_saved'] loop
    execute format('create trigger %I after insert or update or delete on public.%I '
                   'for each row execute function app.audit_row()', t || '_audit', t);
    execute format('create trigger zz_view_as_guard before insert or update or delete or truncate on public.%I '
                   'for each statement execute function app.view_as_guard()', t);
  end loop;
end $$;

-- Live updates for every browser on the page.
alter publication app_realtime add table
  public.fishbone_boards, public.fishbone_bones, public.fishbone_notes,
  public.fishbone_color_claims, public.fishbone_saved;

-- The meeting board, with six empty starter bones (the one intended data row; approved with this migration).
with b as (insert into public.fishbone_boards (slug, seeded) values ('main', true) returning id)
insert into public.fishbone_bones (board_id, name, sort_order)
select b.id, '', g from b, generate_series(1, 6) as g;
