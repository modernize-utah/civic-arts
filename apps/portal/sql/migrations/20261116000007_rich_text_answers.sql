-- Step 12, FLD-15 rich text answer (issue #50; docs/tasks/task-fld-15-rich-text-criteria.md, Part B).
-- Written answers keep a small structured document beside the plain text. The save functions check the
-- document against an allow-list (refusal bad_format) and make the plain-text copy themselves, so the
-- 3,000-character limit, emails and the "filled" checks keep reading the old columns. Permissions are
-- unchanged: the same functions, the same row-level security, no new table. No backfill.

-- 1. Four nullable columns (B.1, B.6). Never filtered on, so no index.
alter table public.checkin_answers add column body_doc jsonb
  constraint checkin_answers_body_doc_size check (body_doc is null or octet_length(body_doc::text) <= 30000);
alter table public.checkin_answer_history add column body_doc jsonb;
alter table public.report_answers add column text_doc jsonb
  constraint report_answers_text_doc_size check (text_doc is null or octet_length(text_doc::text) <= 30000);
alter table public.report_answer_history add column text_doc jsonb;

comment on column public.checkin_answers.body_doc is 'FLD-15 formatted answer (allow-listed document); body is its plain copy, made by save_checkin_answer.';
comment on column public.report_answers.text_doc is 'FLD-15 formatted answer (allow-listed document); text_value is its plain copy, made by save_report_answer.';

-- 2. The allow-list (B.2) and the plain-text copy (B.4). Matches docToText in lib/annual/rich-text.ts:
-- paragraphs on their own lines; list items start with "• " or "1. ", two spaces per level.

-- True when every key of the object is in the list.
create or replace function app.rich_keys_ok(p_node jsonb, p_allowed text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select not exists (select 1 from jsonb_object_keys(p_node) k where k <> all (p_allowed))
$$;

-- Text and line breaks inside a paragraph, with their marks checked.
create or replace function app.rich_inline(p_list jsonb)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  n jsonb;
  m jsonb;
  href text;
  out text := '';
begin
  if p_list is null then return ''; end if;
  if jsonb_typeof(p_list) <> 'array' then raise exception 'bad_format' using errcode = 'P0001'; end if;
  for n in select value from jsonb_array_elements(p_list) loop
    if jsonb_typeof(n) <> 'object' then raise exception 'bad_format' using errcode = 'P0001'; end if;
    if n ->> 'type' = 'hardBreak' and app.rich_keys_ok(n, array['type']) then
      out := out || E'\n';
    elsif n ->> 'type' = 'text' and app.rich_keys_ok(n, array['type', 'text', 'marks'])
          and jsonb_typeof(n -> 'text') = 'string' and length(n ->> 'text') > 0 then
      if n ? 'marks' then
        if jsonb_typeof(n -> 'marks') <> 'array' then raise exception 'bad_format' using errcode = 'P0001'; end if;
        for m in select value from jsonb_array_elements(n -> 'marks') loop
          if jsonb_typeof(m) <> 'object' then raise exception 'bad_format' using errcode = 'P0001'; end if;
          if m ->> 'type' in ('bold', 'italic', 'underline') and app.rich_keys_ok(m, array['type']) then
            continue;
          end if;
          if m ->> 'type' = 'link' and app.rich_keys_ok(m, array['type', 'attrs'])
             and jsonb_typeof(m -> 'attrs') = 'object' and app.rich_keys_ok(m -> 'attrs', array['href'])
             and jsonb_typeof(m -> 'attrs' -> 'href') = 'string' then
            href := m -> 'attrs' ->> 'href';
            if href ~* '^(https?://[^/]|mailto:.)' and href !~ '[[:space:][:cntrl:]]' and length(href) <= 2048 then
              continue;
            end if;
          end if;
          raise exception 'bad_format' using errcode = 'P0001';
        end loop;
      end if;
      out := out || (n ->> 'text');
    else
      raise exception 'bad_format' using errcode = 'P0001';
    end if;
  end loop;
  return out;
end;
$$;

-- The lines of one block. p_depth is the list level a list here would have (1 at the top, at most 3).
create or replace function app.rich_lines(p_node jsonb, p_depth integer)
returns text[]
language plpgsql
immutable
set search_path = ''
as $$
declare
  item jsonb;
  child jsonb;
  i integer := 0;
  ci integer;
  li integer;
  ls text[];
  l text;
  out text[] := '{}';
  s text;
begin
  if jsonb_typeof(p_node) <> 'object' then raise exception 'bad_format' using errcode = 'P0001'; end if;
  if p_node ->> 'type' = 'paragraph' then
    if not app.rich_keys_ok(p_node, array['type', 'attrs', 'content']) then raise exception 'bad_format' using errcode = 'P0001'; end if;
    if p_node ? 'attrs' and not (jsonb_typeof(p_node -> 'attrs') = 'object' and app.rich_keys_ok(p_node -> 'attrs', array['indent'])
         and (not (p_node -> 'attrs' ? 'indent') or (p_node -> 'attrs' -> 'indent') in ('0', '1', '2', '3'))) then
      raise exception 'bad_format' using errcode = 'P0001';
    end if;
    s := app.rich_inline(p_node -> 'content');
    return case when s = '' then array[''] else string_to_array(s, E'\n') end;
  end if;
  if p_node ->> 'type' not in ('bulletList', 'orderedList') or not app.rich_keys_ok(p_node, array['type', 'content'])
     or p_depth > 3 or jsonb_typeof(p_node -> 'content') is distinct from 'array' or jsonb_array_length(p_node -> 'content') = 0 then
    raise exception 'bad_format' using errcode = 'P0001';
  end if;
  for item in select value from jsonb_array_elements(p_node -> 'content') loop
    i := i + 1;
    if jsonb_typeof(item) <> 'object' or item ->> 'type' is distinct from 'listItem' or not app.rich_keys_ok(item, array['type', 'content'])
       or jsonb_typeof(item -> 'content') is distinct from 'array' or item -> 'content' -> 0 ->> 'type' is distinct from 'paragraph' then
      raise exception 'bad_format' using errcode = 'P0001';
    end if;
    ci := 0;
    for child in select value from jsonb_array_elements(item -> 'content') loop
      ci := ci + 1;
      if jsonb_typeof(child) = 'object' and child ->> 'type' in ('bulletList', 'orderedList') then
        out := out || app.rich_lines(child, p_depth + 1);
      else
        ls := app.rich_lines(child, p_depth);
        li := 0;
        foreach l in array ls loop
          li := li + 1;
          out := out || (case when ci = 1 and li = 1
                              then repeat('  ', p_depth - 1) || case when p_node ->> 'type' = 'bulletList' then '• ' else i || '. ' end
                              else repeat('  ', p_depth) end || l);
        end loop;
      end if;
    end loop;
  end loop;
  return out;
end;
$$;

-- The plain-text copy of a whole document, or null when no characters were typed. Refuses (bad_format)
-- anything outside the allow-list and documents over 30,000 bytes.
create or replace function app.rich_text_plain(p_doc jsonb)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  b jsonb;
  out text[] := '{}';
  typed text;
begin
  if jsonb_typeof(p_doc) is distinct from 'object' or p_doc ->> 'type' is distinct from 'doc'
     or not app.rich_keys_ok(p_doc, array['type', 'content']) or jsonb_typeof(p_doc -> 'content') is distinct from 'array'
     or octet_length(p_doc::text) > 30000 then
    raise exception 'bad_format' using errcode = 'P0001';
  end if;
  for b in select value from jsonb_array_elements(p_doc -> 'content') loop
    out := out || app.rich_lines(b, 1);
  end loop;
  -- Only typed characters count as an answer, not list markers.
  select string_agg(v #>> '{}', '') into typed from jsonb_path_query(p_doc, 'strict $.**.text') v;
  if coalesce(typed, '') !~ '[^[:space:]]' then return null; end if;
  return nullif(btrim(array_to_string(out, E'\n'), E' \t\n'), '');
end;
$$;

revoke all on function app.rich_keys_ok(jsonb, text[]), app.rich_inline(jsonb), app.rich_lines(jsonb, integer),
  app.rich_text_plain(jsonb) from public, anon, authenticated;

-- 3. Check-in answers (B.3 to B.6). A seventh argument, p_doc, defaults to null, so a save with no
-- document works exactly as before (B.5). Otherwise the same checks, in the same order.
drop function public.save_checkin_answer(uuid, integer, integer, text, text, integer);

create function public.save_checkin_answer(
  p_org uuid, p_year integer, p_month integer, p_question text, p_body text, p_expected integer, p_doc jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  c public.monthly_checkins;
  cur public.checkin_answers;
  b text := nullif(btrim(coalesce(p_body, '')), '');
  d jsonb;
begin
  if me is null or not app.can_enter_reports(p_org) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_question not in ('story', 'went_well', 'caswj_help', 'coming_up', 'budget') then
    raise exception 'bad_question' using errcode = 'P0001';
  end if;
  -- With a document, the plain text comes from it, never from the browser.
  if p_doc is not null and jsonb_typeof(p_doc) <> 'null' then
    b := app.rich_text_plain(p_doc);
    if b is not null then d := p_doc; end if;
  end if;
  if length(b) > 3000 then raise exception 'answer_too_long' using errcode = 'P0001'; end if;
  c := app.open_checkin(p_org, p_year, p_month, me);

  select * into cur from public.checkin_answers a where a.checkin_id = c.id and a.question = p_question for update;
  if not found then
    if coalesce(p_expected, 0) <> 0 then raise exception 'checkin_conflict' using errcode = 'P0001'; end if;
    begin
      insert into public.checkin_answers (checkin_id, organization_id, question, body, body_doc, created_by, updated_by)
      values (c.id, p_org, p_question, b, d, me, me) returning * into cur;
    exception when unique_violation then
      raise exception 'checkin_conflict' using errcode = 'P0001';
    end;
  else
    if coalesce(p_expected, 0) <> cur.row_version then
      raise exception 'checkin_conflict' using errcode = 'P0001';
    end if;
    update public.checkin_answers
    set body = b, body_doc = d, row_version = cur.row_version + 1, updated_by = me, updated_at = now()
    where id = cur.id returning * into cur;
  end if;

  insert into public.checkin_answer_history (answer_id, organization_id, row_version, body, body_doc, changed_by, changed_at)
  values (cur.id, p_org, cur.row_version, cur.body, cur.body_doc, me, cur.updated_at);
  update public.monthly_checkins set updated_at = now() where id = c.id;

  return jsonb_build_object('id', cur.id, 'row_version', cur.row_version, 'body', cur.body, 'body_doc', cur.body_doc,
                            'updated_at', cur.updated_at);
end;
$$;

revoke all on function public.save_checkin_answer(uuid, integer, integer, text, text, integer, jsonb) from public, anon;
grant execute on function public.save_checkin_answer(uuid, integer, integer, text, text, integer, jsonb) to authenticated;

-- 4. Annual report answers: same signature; a text answer may carry {"doc": ...} in p_value.
create or replace function public.save_report_answer(p_org uuid, p_year integer, p_key text, p_value jsonb, p_expected integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := app.current_person_id();
  r public.annual_reports;
  q app.current_report_questions;
  cur public.report_answers;
  w text;
  t text;
  d jsonb;
  n numeric;
  l jsonb;
  e jsonb;
  k text;
begin
  if me is null or not app.can_enter_reports(p_org) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  r := app.annual_report_row(p_org, p_year);
  w := app.report_window(p_org, p_year);
  if w = 'preview' then raise exception 'report_preview' using errcode = 'P0001'; end if;
  if w = 'closed' then raise exception 'report_closed' using errcode = 'P0001'; end if;
  if w = 'unset' then raise exception 'report_unset' using errcode = 'P0001'; end if;
  if r.locked then raise exception 'report_locked' using errcode = 'P0001'; end if;

  select * into q from app.current_report_questions x where x.year = p_year and x.key = p_key and x.retired_at is null;
  if not found then raise exception 'bad_question' using errcode = 'P0001'; end if;
  if exists (select 1 from public.report_section_approvals s where s.report_id = r.id and s.section = q.section and s.approved) then
    raise exception 'section_locked' using errcode = 'P0001';
  end if;

  if q.answer_type = 'text' then
    -- With a document, the plain text comes from it, never from the browser.
    if p_value ? 'doc' and jsonb_typeof(p_value -> 'doc') <> 'null' then
      t := app.rich_text_plain(p_value -> 'doc');
      if t is not null then d := p_value -> 'doc'; end if;
    else
      t := nullif(btrim(coalesce(p_value ->> 'text', '')), '');
    end if;
    if length(t) > 3000 then raise exception 'answer_too_long' using errcode = 'P0001'; end if;
  elsif q.answer_type = 'number' then
    if p_value ? 'number' and jsonb_typeof(p_value -> 'number') = 'number' then
      n := (p_value ->> 'number')::numeric;
      if n < 0 or n <> trunc(n) or n > 2147483647 then raise exception 'value_whole_number' using errcode = 'P0001'; end if;
    elsif p_value ? 'number' and jsonb_typeof(p_value -> 'number') <> 'null' then
      raise exception 'value_whole_number' using errcode = 'P0001';
    end if;
  elsif q.answer_type = 'entries' then
    l := '[]'::jsonb;
    if jsonb_typeof(p_value -> 'entries') = 'array' then
      for e in select * from jsonb_array_elements(p_value -> 'entries') loop
        if jsonb_typeof(e) <> 'string' then raise exception 'bad_choice' using errcode = 'P0001'; end if;
        if length(btrim(e #>> '{}')) > 3000 then raise exception 'answer_too_long' using errcode = 'P0001'; end if;
        if length(btrim(e #>> '{}')) > 0 then l := l || to_jsonb(btrim(e #>> '{}')); end if;
      end loop;
    end if;
    if jsonb_array_length(l) > q.max_entries then raise exception 'too_many_entries' using errcode = 'P0001'; end if;
    if jsonb_array_length(l) = 0 then l := null; end if;
  elsif q.answer_type = 'venue_capacity' then
    l := '{}'::jsonb;
    if jsonb_typeof(p_value -> 'venues') = 'object' then
      for k, e in select * from jsonb_each(p_value -> 'venues') loop
        if e is null or jsonb_typeof(e) = 'null' or (e #>> '{}') = '' then continue; end if;
        if (e #>> '{}') not in ('capacity', 'near', 'below') then raise exception 'bad_choice' using errcode = 'P0001'; end if;
        if not exists (select 1 from app.report_venues(p_org, p_year) v where v.id::text = k) then
          raise exception 'bad_choice' using errcode = 'P0001';
        end if;
        l := l || jsonb_build_object(k, e #>> '{}');
      end loop;
    end if;
    if l = '{}'::jsonb then l := null; end if;
  end if;

  select * into cur from public.report_answers a where a.report_id = r.id and a.question_key = p_key for update;
  if not found then
    if coalesce(p_expected, 0) <> 0 then raise exception 'report_conflict' using errcode = 'P0001'; end if;
    begin
      insert into public.report_answers (report_id, organization_id, year, question_key, question_id,
                                         text_value, text_doc, number_value, list_value, created_by, updated_by)
      values (r.id, p_org, p_year, p_key, q.id, t, d, n::integer, l, me, me) returning * into cur;
    exception when unique_violation then
      raise exception 'report_conflict' using errcode = 'P0001';
    end;
  else
    if coalesce(p_expected, 0) <> cur.row_version then raise exception 'report_conflict' using errcode = 'P0001'; end if;
    update public.report_answers
    set question_id = q.id, text_value = t, text_doc = d, number_value = n::integer, list_value = l,
        row_version = cur.row_version + 1, updated_by = me, updated_at = now()
    where id = cur.id returning * into cur;
  end if;

  insert into public.report_answer_history (answer_id, organization_id, row_version, question_id, text_value, text_doc,
                                            number_value, list_value, changed_by, changed_at)
  values (cur.id, p_org, cur.row_version, cur.question_id, cur.text_value, cur.text_doc, cur.number_value, cur.list_value,
          me, cur.updated_at);
  update public.annual_reports set updated_at = now() where id = r.id;

  return jsonb_build_object('id', cur.id, 'row_version', cur.row_version, 'text', cur.text_value, 'doc', cur.text_doc,
                            'number', cur.number_value, 'list', cur.list_value, 'updated_at', cur.updated_at,
                            'question_id', cur.question_id);
end;
$$;

-- 5. New finalized snapshots carry each answer's document (B.7). Snapshots already finalized are not
-- touched; with no "doc" they show as plain text. Only the 'doc' entry is new.
create or replace function app.build_snapshot(p_org uuid, p_year integer)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'organization', (select jsonb_build_object('id', o.id, 'name', o.name, 'short_name', o.short_name) from public.organizations o where o.id = p_org),
    'year', p_year,
    'dates', (select to_jsonb(ry) - 'updated_by' from public.report_years ry where ry.year = p_year),
    'report', (select jsonb_build_object('locked', r.locked, 'submitted_at', r.submitted_at, 'ack_name', r.ack_name,
                 'ack_role', r.ack_role, 'ack_date', r.ack_date, 'prior_report_url', r.prior_report_url)
               from public.annual_reports r where r.organization_id = p_org and r.year = p_year),
    'questions', coalesce((select jsonb_agg(jsonb_build_object('key', q.key, 'version', q.version, 'section', q.section,
                   'position', q.position, 'label', q.label, 'title', q.title, 'prompt', q.prompt, 'factors', q.factors,
                   'answer_type', q.answer_type, 'max_entries', q.max_entries, 'required', q.required) order by q.section, q.position)
                 from app.current_report_questions q where q.year = p_year and q.retired_at is null), '[]'::jsonb),
    'answers', coalesce((select jsonb_object_agg(a.question_key, jsonb_build_object('text', a.text_value, 'doc', a.text_doc, 'number', a.number_value,
                 'list', a.list_value, 'question_id', a.question_id, 'updated_at', a.updated_at))
               from public.report_answers a where a.organization_id = p_org and a.year = p_year), '{}'::jsonb),
    'venues', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'name', v.name, 'capacity', v.capacity)) from app.report_venues(p_org, p_year) v), '[]'::jsonb),
    'sections', coalesce((select jsonb_object_agg(s.section, jsonb_build_object('approved', s.approved, 'approved_at', s.approved_at,
                   'approved_by', (select p.display_name from public.people p where p.id = s.approved_by)))
                 from public.report_section_approvals s join public.annual_reports r on r.id = s.report_id
                 where r.organization_id = p_org and r.year = p_year), '{}'::jsonb),
    'photos', coalesce((select jsonb_agg(jsonb_build_object('path', ph.storage_path, 'type', ph.content_type,
                 'photographer', ph.photographer, 'caption', ph.caption) order by ph.added_at)
               from public.report_photos ph where ph.organization_id = p_org and ph.report_year = p_year and ph.removed_at is null), '[]'::jsonb),
    'tracking', public.report_tracking(p_org, p_year),
    'numbers', public.report_numbers(p_org, p_year),
    'compliance', coalesce((select jsonb_agg(jsonb_build_object('name', c.display_name, 'item', c.item, 'state', c.state))
                  from public.report_compliance(p_org, p_year) c), '[]'::jsonb),
    'rubric', coalesce((select jsonb_agg(jsonb_build_object('key', k.key, 'score', k.score, 'title', k.title, 'prompt', k.prompt) order by k.score desc, k.position)
                from public.rubric_criteria k where k.year = p_year), '[]'::jsonb),
    'board', jsonb_build_object('results', public.board_results(p_org, p_year),
               'feedback', (select r.board_feedback from public.annual_reports r where r.organization_id = p_org and r.year = p_year),
               'funding_percent', (select r.funding_percent from public.annual_reports r where r.organization_id = p_org and r.year = p_year))
  )
$$;
