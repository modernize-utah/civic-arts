-- Task 7: replies on a feedback item (docs/task-7-criteria.md, R1 to R8, approved 2026-11-05).
-- The sender can add to their item while it is not closed; administrators can reply to anything
-- and add a note when they change the status. Replies are never edited or deleted.

create table public.feedback_replies (
  id uuid primary key default gen_random_uuid(),
  feedback_id uuid not null references public.feedback (id),
  author uuid not null references public.people (id),
  -- The reply text. Optional only on a status change, where the note is optional (R3).
  body text check (body is null or length(btrim(body)) between 1 and 2000),
  -- Set when this entry records an administrator changing the status (R3).
  status_change text check (status_change in ('new', 'in_review', 'in_backlog', 'closed')),
  -- clock_timestamp, so entries made in one step (status change, then a note) keep their order.
  created_at timestamptz not null default clock_timestamp(),
  constraint feedback_replies_has_content check (body is not null or status_change is not null)
);

create index feedback_replies_feedback_idx on public.feedback_replies (feedback_id, created_at);

create trigger feedback_replies_audit after insert or update or delete on public.feedback_replies
  for each row execute function app.audit_row();

alter table public.feedback_replies enable row level security;

-- R4: only the sender of the item and administrators read its thread.
create policy feedback_replies_read on public.feedback_replies for select to authenticated
  using (
    app.is_system_admin()
    or exists (select 1 from public.feedback f where f.id = feedback_id and f.submitted_by = app.current_person_id())
  );

-- R1, R2, R5: always as yourself. The sender only while the item is not closed; administrators any
-- time. A status-change entry only by an administrator and only matching the item's status now.
create policy feedback_replies_add on public.feedback_replies for insert to authenticated
  with check (
    app.is_active_person()
    and author = app.current_person_id()
    and (
      (status_change is null and app.is_system_admin())
      or (status_change is null and exists (
        select 1 from public.feedback f
        where f.id = feedback_id and f.submitted_by = app.current_person_id() and f.status <> 'closed'))
      or (status_change is not null and app.is_system_admin() and exists (
        select 1 from public.feedback f where f.id = feedback_id and f.status = status_change))
    )
  );

-- R5: no edits or deletes, for anyone signed in.
revoke all on public.feedback_replies from anon;
revoke update, delete, truncate on public.feedback_replies from authenticated;

-- R3: change the status and add the optional note in one step. Runs as the caller, so the usual
-- rules apply; only administrators get past the first check.
create or replace function public.set_feedback_status(p_feedback uuid, p_status text, p_note text default null)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  cur text;
  note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select status into cur from public.feedback where id = p_feedback for update;
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if cur = p_status then
    if note is null then
      return 'no_change';
    end if;
    insert into public.feedback_replies (feedback_id, author, body)
      values (p_feedback, app.current_person_id(), note);
    return 'note_saved';
  end if;
  update public.feedback set status = p_status where id = p_feedback;
  insert into public.feedback_replies (feedback_id, author, body, status_change)
    values (p_feedback, app.current_person_id(), note, p_status);
  return 'status_saved';
end;
$$;

revoke all on function public.set_feedback_status(uuid, text, text) from public, anon;
grant execute on function public.set_feedback_status(uuid, text, text) to authenticated;
