-- Task 7 prototype addition: page comments (docs/task-7-criteria.md, "page comment tool", draft, not approved).
-- A page comment is a feedback item about one part of one portal page. It is stored with the
-- feedback so administrators triage everything in one list. NOT applied to any database yet.

alter table public.feedback
  add column kind text not null default 'message' check (kind in ('message', 'page_comment')),
  -- Fix or Feedback (decision 8, approved 2026-11-05).
  add column comment_type text check (comment_type in ('fix', 'feedback')),
  -- What was picked: a plain label ("Button: Register"), a short piece of its visible text, and a
  -- locator to find it again. Never the contents of form fields.
  add column target_label text check (length(target_label) <= 120),
  add column target_text text check (length(target_text) <= 200),
  add column target_locator text check (length(target_locator) <= 500),
  add column viewport_width integer check (viewport_width between 200 and 10000),
  add constraint feedback_page_comment_complete check (
    kind <> 'page_comment'
    or (page_path is not null and comment_type is not null and target_label is not null and target_locator is not null)
  ),
  add constraint feedback_message_has_no_target check (
    kind <> 'message'
    or (comment_type is null and target_label is null and target_text is null and target_locator is null)
  );

-- "In backlog" as a fourth status (decision 9, proposed).
alter table public.feedback drop constraint feedback_status_check;
alter table public.feedback add constraint feedback_status_check
  check (status in ('new', 'in_review', 'in_backlog', 'closed'));

-- Message length limit (decision 4, proposed 4,000 characters), now enforced by the database too.
alter table public.feedback add constraint feedback_body_length check (length(body) <= 4000);
