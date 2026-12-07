-- One-time, production only. Interim step 1 of 2 for issue #25 (Dillon chose "two steps", 2026-11-12).
-- Before: the storage rules "Authenticated upload" and "Authenticated delete" on the agenda-attachments
-- bucket had no role set, so they applied to everyone, including anyone holding the public key
-- (checked read-only 2026-11-12: 47 files, none with an uploader recorded).
-- After: only a signed-in portal system administrator can add or remove files there. Reading files is
-- unchanged ("Public read access" stays), so agendas keep showing their attachments.
-- Effect on the agenda builder app: it uploads while signed out, so attaching or removing files there
-- stops working. Agenda text, sections, and items are untouched (tables are step 2: Task 5.1).
-- Undo: sql/production/agenda-files-lock-undo.sql.

begin;
drop policy "Authenticated upload" on storage.objects;
drop policy "Authenticated delete" on storage.objects;
create policy "Agenda files upload: administrators" on storage.objects for insert to authenticated
  with check (bucket_id = 'agenda-attachments' and app.is_active_person() and app.is_system_admin());
create policy "Agenda files delete: administrators" on storage.objects for delete to authenticated
  using (bucket_id = 'agenda-attachments' and app.is_active_person() and app.is_system_admin());
commit;
