-- Email reminders Part 1: "Send me a test email" (Dillon 2026-11-16, question window), for the real test send the
-- criteria ask for before shipping (criterion 24, Checkpoint 4). An administrator sends themself the weekly summary
-- as it looks today. It is logged like any reminder, follows the dev test list, and works while emails are Paused
-- (it is how an administrator checks sending before switching reminders On). At most 5 a day per administrator.

alter table public.reminder_log drop constraint reminder_log_step_check;
alter table public.reminder_log add constraint reminder_log_step_check
  check (step in ('due_soon', 'due_today', 'overdue', 'admin', 'weekly', 'test'));

create or replace function public.reminder_test_send()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  s public.reminder_settings;
  addr text;
  line public.reminder_log;
begin
  if me is null or not app.is_system_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if (select count(*) from public.reminder_log l
      where l.person_id = me and l.step = 'test' and l.sent_on = app.today()) >= 5 then
    raise exception 'too_many_tests' using errcode = 'P0001';
  end if;
  select a.email into addr from public.allowed_emails a where a.person_id = me and a.revoked_at is null;
  select * into s from public.reminder_settings;
  insert into public.reminder_log (person_id, email, reminder_type, item_key, step, details, sent_by, status, reason, finished_at)
  values (me, addr, 'weekly', 'test:' || gen_random_uuid(), 'test',
          app.reminder_weekly_summary() || jsonb_build_object('title', 'Test email', 'week_of', app.today()), me,
          case when app.reminder_dev_blocked(s, addr) then 'skipped' else 'pending' end,
          case when app.reminder_dev_blocked(s, addr) then 'dev' end,
          case when app.reminder_dev_blocked(s, addr) then now() end)
  returning * into line;
  return jsonb_build_object('log_id', line.id, 'status', line.status, 'email', line.email, 'reminder_type', 'weekly',
    'step', 'test', 'details', line.details, 'name', (select p.display_name from public.people p where p.id = me));
end;
$$;

revoke all on function public.reminder_test_send() from public, anon;
grant execute on function public.reminder_test_send() to authenticated;
