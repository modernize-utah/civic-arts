-- Task 5.1, criterion 24 (Dillon, 2026-11-15, question window): board seat holders who do not manage meetings see an
-- agenda only once the President has approved it. Until then they see the meeting's title and date, not its items
-- or document links. The change history names agenda items, so non-managers see only the approval history
-- (criterion 19). Managers and administrators are unchanged. Follows 20261115000001, already on dev.

-- True when the meeting's agenda is approved right now.
create or replace function app.board_agenda_approved(p_meeting uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.board_meetings m where m.id = p_meeting and m.agenda_approved_on is not null)
$$;

revoke all on function app.board_agenda_approved(uuid) from public, anon;
grant execute on function app.board_agenda_approved(uuid) to authenticated;

drop policy board_agenda_items_read on public.board_agenda_items;
create policy board_agenda_items_read on public.board_agenda_items for select to authenticated
  using ((select app.can_manage_meetings()) or ((select app.can_read_meetings()) and app.board_agenda_approved(meeting_id)));

drop policy board_meeting_documents_read on public.board_meeting_documents;
create policy board_meeting_documents_read on public.board_meeting_documents for select to authenticated
  using ((select app.can_manage_meetings()) or ((select app.can_read_meetings()) and app.board_agenda_approved(meeting_id)));

drop policy board_meeting_history_read on public.board_meeting_history;
create policy board_meeting_history_read on public.board_meeting_history for select to authenticated
  using ((select app.can_manage_meetings())
         or ((select app.can_read_meetings())
             and action in ('agenda_approved', 'agenda_reopened', 'vote_recorded', 'minutes_reopened')));
