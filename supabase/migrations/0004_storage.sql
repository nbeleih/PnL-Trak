-- ============================================================
-- 0004: Storage bucket + policies for screenshots/attachments
-- Path convention: attachments/{workspace_id}/{entity}/{uuid}-{filename}
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'attachments',
  'attachments',
  false,
  10485760, -- 10 MB
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf']
)
on conflict (id) do nothing;

create policy "attachments: member read"
  on storage.objects for select
  using (
    bucket_id = 'attachments'
    and public.is_workspace_member(((storage.foldername(name))[1])::uuid)
  );

create policy "attachments: editor insert"
  on storage.objects for insert
  with check (
    bucket_id = 'attachments'
    and public.is_workspace_editor(((storage.foldername(name))[1])::uuid)
  );

create policy "attachments: editor update"
  on storage.objects for update
  using (
    bucket_id = 'attachments'
    and public.is_workspace_editor(((storage.foldername(name))[1])::uuid)
  );

create policy "attachments: editor delete"
  on storage.objects for delete
  using (
    bucket_id = 'attachments'
    and public.is_workspace_editor(((storage.foldername(name))[1])::uuid)
  );
