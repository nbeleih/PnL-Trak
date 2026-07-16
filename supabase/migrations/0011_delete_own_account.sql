-- ============================================================
-- 0011: Self-service account deletion.
--
-- SECURITY DEFINER because it must delete rows in auth.users and
-- storage.objects. It only ever operates on the CALLER's own account:
-- the target id is auth.uid(), never a parameter.
--
-- Deletion order:
--   1. storage objects in the user's workspaces (no FK cascade exists)
--   2. the user's owned workspaces (cascades all journal data)
--   3. the auth.users row (cascades profile, preferences, memberships)
-- ============================================================

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  delete from storage.objects o
   where o.bucket_id = 'attachments'
     and ((storage.foldername(o.name))[1])::uuid in (
       select m.workspace_id from public.workspace_members m
        where m.user_id = v_uid
     );

  delete from public.workspaces w where w.owner_id = v_uid;

  delete from auth.users u where u.id = v_uid;
end;
$$;

revoke execute on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
