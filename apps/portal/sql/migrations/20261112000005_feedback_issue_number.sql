-- Task 7b: feedback handoff to development (docs/task-7b-criteria.md, approved 2026-11-11).
-- An administrator records the GitHub issue that tracks a feedback item. One number per item;
-- several items can share one issue (decision 2). Kept in the change history by feedback_audit.

alter table public.feedback
  add column issue_number integer check (issue_number is null or issue_number >= 1);

-- Criterion 4: set, change, or clear the issue number. Administrators only; the status is untouched
-- (criterion 6). Runs as the caller, so the usual row rules also apply.
create or replace function public.set_feedback_issue(p_feedback uuid, p_issue integer)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  cur integer;
begin
  if not app.is_system_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_issue is not null and p_issue < 1 then
    raise exception 'invalid_issue' using errcode = '22023';
  end if;
  select issue_number into cur from public.feedback where id = p_feedback for update;
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if cur is not distinct from p_issue then
    return 'no_change';
  end if;
  update public.feedback set issue_number = p_issue where id = p_feedback;
  return case when p_issue is null then 'issue_cleared' else 'issue_saved' end;
end;
$$;

revoke all on function public.set_feedback_issue(uuid, integer) from public, anon;
grant execute on function public.set_feedback_issue(uuid, integer) to authenticated;
