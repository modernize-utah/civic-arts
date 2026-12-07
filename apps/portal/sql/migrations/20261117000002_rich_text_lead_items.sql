-- Step 12 fixes, second round (FLD-15, issue #50; Dillon's hand check of 0.31.1, 2026-11-17). Tab on a first
-- bullet nests it a level, as in Google Docs, so the level above is a "lead" item: an empty first line with a
-- list right after it. A lead item shows no bullet and has no line of its own in the plain-text copy, as in
-- isLeadItem and docToText (lib/annual/rich-text.ts). Only app.rich_lines changes; the allow-list is the same,
-- and no table, column, row, policy or grant changes.

-- The lines of one block (as in 20261117000001, plus lead items). p_depth is the list level a list here would have (1 at the top, at most 3).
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
  lead boolean;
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
  if p_node ->> 'type' not in ('bulletList', 'orderedList') or not app.rich_keys_ok(p_node, array['type', 'attrs', 'content'])
     -- Only a top-level list may be indented, and only by 0 to 3.
     or (p_node ? 'attrs' and not (p_depth = 1 and jsonb_typeof(p_node -> 'attrs') = 'object'
         and app.rich_keys_ok(p_node -> 'attrs', array['indent'])
         and (not (p_node -> 'attrs' ? 'indent') or (p_node -> 'attrs' -> 'indent') in ('0', '1', '2', '3'))))
     or p_depth > 3 or jsonb_typeof(p_node -> 'content') is distinct from 'array' or jsonb_array_length(p_node -> 'content') = 0 then
    raise exception 'bad_format' using errcode = 'P0001';
  end if;
  for item in select value from jsonb_array_elements(p_node -> 'content') loop
    if jsonb_typeof(item) <> 'object' or item ->> 'type' is distinct from 'listItem' or not app.rich_keys_ok(item, array['type', 'content'])
       or jsonb_typeof(item -> 'content') is distinct from 'array' or item -> 'content' -> 0 ->> 'type' is distinct from 'paragraph' then
      raise exception 'bad_format' using errcode = 'P0001';
    end if;
    -- A lead item: an empty first line (no content, or an empty array) with a list right after it.
    lead := coalesce(item -> 'content' -> 0 -> 'content', '[]'::jsonb) = '[]'::jsonb
            and item -> 'content' -> 1 ->> 'type' in ('bulletList', 'orderedList');
    -- A lead item takes no number, so the next item at its level is still 1.
    if not lead then i := i + 1; end if;
    ci := 0;
    for child in select value from jsonb_array_elements(item -> 'content') loop
      ci := ci + 1;
      if jsonb_typeof(child) = 'object' and child ->> 'type' in ('bulletList', 'orderedList') then
        out := out || app.rich_lines(child, p_depth + 1);
      else
        ls := app.rich_lines(child, p_depth);
        -- Checked like any line above, but a lead item's empty first line adds no line of its own.
        continue when lead and ci = 1;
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

revoke all on function app.rich_lines(jsonb, integer) from public, anon, authenticated;
