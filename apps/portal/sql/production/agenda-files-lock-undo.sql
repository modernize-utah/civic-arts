-- Undo for agenda-files-lock.sql: puts back the two rules exactly as they were (checked 2026-11-12).
begin;
drop policy "Agenda files upload: administrators" on storage.objects;
drop policy "Agenda files delete: administrators" on storage.objects;
create policy "Authenticated upload" on storage.objects for insert with check (bucket_id = 'agenda-attachments');
create policy "Authenticated delete" on storage.objects for delete using (bucket_id = 'agenda-attachments');
commit;
