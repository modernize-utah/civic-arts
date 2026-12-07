-- Task 5.1: fixes from the /code-review before Checkpoint 3 (Dillon chose "fix now", 2026-11-15, question window).
-- Follows 20261115000001 and 20261115000002. No table changes; functions only.
--   1. set_action_done and my_board_actions: an owner whose portal access is suspended or ended can no longer mark
--      or list their items (criterion 26). app.is_active_person() only checks the sign-in; app.person_has_access()
--      checks for a current, unsuspended membership.
--   2. meeting_names: presenter names come only from items still on the agenda, and for non-managers only once the
--      agenda is approved (criterion 24, as 20261115000002).
--   3. save_action_item: an action can only be linked to an agenda item still on the agenda.
--   4. move_agenda_item: takes the item's row version and refuses a stale move as a conflict (criterion 18).
--   5. reopen_agenda and reopen_minutes: refused on a cancelled meeting, like every other change.

-- 1 -------------------------------------------------------------------------------------------------------------
create or replace function public.set_action_done(p_action uuid, p_expected integer, p_done boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  a public.board_action_items;
begin
  if me is null or not app.person_has_access(me) then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into a from public.board_action_items where id = p_action and removed_at is null for update;
  if not found or not (a.owner_id is not distinct from me or app.can_manage_meetings()) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if a.row_version <> coalesce(p_expected, -1) then raise exception 'conflict' using errcode = 'P0001'; end if;
  if p_done = (a.done_at is not null) then return; end if;
  update public.board_action_items
  set done_at = case when p_done then now() end, done_by = case when p_done then me end,
      row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = a.id;
  perform app.meeting_log(a.meeting_id, case when p_done then 'action_done' else 'action_reopened' end,
    jsonb_build_object('action_id', a.id, 'title', a.title), null, me);
end;
$$;

create or replace function public.my_board_actions()
returns table (id uuid, title text, due_on date, done_at timestamptz, row_version integer,
               meeting_id uuid, meeting_title text, meeting_on date)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.title, a.due_on, a.done_at, a.row_version, m.id, m.title, m.meeting_on
  from public.board_action_items a
  join public.board_meetings m on m.id = a.meeting_id
  where a.owner_id = app.current_person_id() and a.removed_at is null and (select app.person_has_access(app.current_person_id()))
  order by (a.done_at is not null), a.due_on, a.title
$$;

-- 2 -------------------------------------------------------------------------------------------------------------
create or replace function public.meeting_names(p_meeting uuid)
returns table (id uuid, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name from public.people p
  where app.can_read_meetings() and p.id in (
    select i.presenter_id from public.board_agenda_items i
      where i.meeting_id = p_meeting and i.removed_at is null
        and (app.can_manage_meetings() or app.board_agenda_approved(p_meeting))
    union select a.owner_id from public.board_action_items a where a.meeting_id = p_meeting
    union select m.agenda_approved_by from public.board_meetings m where m.id = p_meeting
    union select v.saved_by from public.board_minutes_versions v where v.meeting_id = p_meeting
    union select v.approved_by from public.board_minutes_versions v where v.meeting_id = p_meeting
    union select v.mover_id from public.board_minutes_votes v where v.meeting_id = p_meeting
    union select v.seconder_id from public.board_minutes_votes v where v.meeting_id = p_meeting
    union select vm.person_id from public.board_minutes_vote_members vm
          join public.board_minutes_votes v on v.id = vm.vote_id where v.meeting_id = p_meeting
    union select h.changed_by from public.board_meeting_history h where h.meeting_id = p_meeting)
$$;

-- 3 -------------------------------------------------------------------------------------------------------------
create or replace function public.save_action_item(
  p_meeting uuid, p_action uuid, p_expected integer, p_title text, p_owner uuid, p_owner_name text, p_due date,
  p_agenda_item uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.meeting_manager();
  m public.board_meetings := app.meeting_for_change(p_meeting, null);
  a public.board_action_items;
  t text := app.meeting_text(p_title);
  oname text := app.meeting_text(p_owner_name);
begin
  if t is null then raise exception 'title_required' using errcode = 'P0001'; end if;
  if length(t) > 300 then raise exception 'title_too_long' using errcode = 'P0001'; end if;
  if p_due is null then raise exception 'due_required' using errcode = 'P0001'; end if;
  if (p_owner is null) = (oname is null) then raise exception 'owner_required' using errcode = 'P0001'; end if;
  if oname is not null and length(oname) > 120 then raise exception 'owner_required' using errcode = 'P0001'; end if;
  if p_owner is not null and not app.person_has_access(p_owner) then raise exception 'person_invalid' using errcode = 'P0001'; end if;
  if p_agenda_item is not null and not exists (
    select 1 from public.board_agenda_items i where i.id = p_agenda_item and i.meeting_id = m.id and i.removed_at is null) then
    raise exception 'item_not_found' using errcode = 'P0001';
  end if;
  if p_action is null then
    insert into public.board_action_items (meeting_id, agenda_item_id, title, owner_id, owner_name, due_on, created_by, updated_by)
    values (m.id, p_agenda_item, t, p_owner, oname, p_due, me, me) returning * into a;
    perform app.meeting_log(m.id, 'action_added', jsonb_build_object('action_id', a.id, 'title', t, 'owner_id', p_owner,
      'owner_name', oname, 'due_on', p_due), null, me);
  else
    select * into a from public.board_action_items where id = p_action and meeting_id = m.id and removed_at is null for update;
    if not found then raise exception 'action_not_found' using errcode = 'P0001'; end if;
    if a.row_version <> coalesce(p_expected, -1) then raise exception 'conflict' using errcode = 'P0001'; end if;
    update public.board_action_items
    set title = t, owner_id = p_owner, owner_name = oname, due_on = p_due, agenda_item_id = p_agenda_item,
        row_version = row_version + 1, updated_by = me, updated_at = now()
    where id = a.id returning * into a;
    perform app.meeting_log(m.id, 'action_changed', jsonb_build_object('action_id', a.id, 'title', t, 'owner_id', p_owner,
      'owner_name', oname, 'due_on', p_due), null, me);
  end if;
  return a.id;
end;
$$;

-- 4 -------------------------------------------------------------------------------------------------------------
drop function public.move_agenda_item(uuid, boolean);

create or replace function public.move_agenda_item(p_item uuid, p_expected integer, p_up boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.meeting_manager();
  it public.board_agenda_items;
  other public.board_agenda_items;
  m public.board_meetings;
begin
  select * into it from public.board_agenda_items where id = p_item and removed_at is null;
  if not found then raise exception 'item_not_found' using errcode = 'P0001'; end if;
  m := app.meeting_for_change(it.meeting_id, null);
  perform app.check_agenda_open(m);
  if it.row_version <> coalesce(p_expected, -1) then raise exception 'conflict' using errcode = 'P0001'; end if;
  select * into other from public.board_agenda_items i
  where i.meeting_id = it.meeting_id and i.removed_at is null and i.id <> it.id
    and case when p_up then i.position < it.position else i.position > it.position end
  order by case when p_up then -i.position else i.position end
  limit 1;
  if not found then return; end if;
  update public.board_agenda_items set position = other.position, row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = it.id;
  update public.board_agenda_items set position = it.position, row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = other.id;
  perform app.meeting_log(m.id, 'item_moved', jsonb_build_object('item_id', it.id, 'title', it.title,
    'direction', case when p_up then 'up' else 'down' end), null, me);
  perform app.touch_meeting(m.id, me);
end;
$$;

-- 5 -------------------------------------------------------------------------------------------------------------
create or replace function public.reopen_agenda(p_meeting uuid, p_expected integer, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.meeting_manager();
  m public.board_meetings := app.meeting_for_change(p_meeting, coalesce(p_expected, -1));
  r text := app.meeting_text(p_reason);
begin
  if m.cancelled_at is not null then raise exception 'meeting_cancelled' using errcode = 'P0001'; end if;
  if m.agenda_approved_on is null then raise exception 'not_approved' using errcode = 'P0001'; end if;
  if r is null then raise exception 'reason_required' using errcode = 'P0001'; end if;
  if length(r) > 500 then raise exception 'note_too_long' using errcode = 'P0001'; end if;
  update public.board_meetings
  set agenda_approved_on = null, agenda_approved_by = null, agenda_approved_for_president = false,
      row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = m.id;
  perform app.meeting_log(m.id, 'agenda_reopened',
    jsonb_build_object('was_approved_on', m.agenda_approved_on), r, me);
end;
$$;

create or replace function public.reopen_minutes(p_meeting uuid, p_version integer, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.meeting_manager();
  m public.board_meetings := app.meeting_for_change(p_meeting, null);
  r text := app.meeting_text(p_reason);
begin
  if m.cancelled_at is not null then raise exception 'meeting_cancelled' using errcode = 'P0001'; end if;
  if not m.minutes_approved then raise exception 'not_approved' using errcode = 'P0001'; end if;
  if m.minutes_version <> coalesce(p_version, -1) then raise exception 'conflict' using errcode = 'P0001'; end if;
  if r is null then raise exception 'reason_required' using errcode = 'P0001'; end if;
  if length(r) > 500 then raise exception 'note_too_long' using errcode = 'P0001'; end if;
  update public.board_meetings
  set minutes_approved = false, row_version = row_version + 1, updated_by = me, updated_at = now()
  where id = m.id;
  perform app.meeting_log(m.id, 'minutes_reopened', jsonb_build_object('version', m.minutes_version), r, me);
end;
$$;

-- Grants: create or replace keeps the existing grants; the new move_agenda_item signature needs its own.
revoke all on function public.move_agenda_item(uuid, integer, boolean) from public, anon;
grant execute on function public.move_agenda_item(uuid, integer, boolean) to authenticated;
