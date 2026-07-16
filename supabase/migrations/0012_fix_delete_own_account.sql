-- ============================================================
-- 0012: delete_own_account cannot delete storage.objects directly —
-- Supabase guards storage tables against SQL DML ("Use the Storage
-- API instead"). Attachment objects are now removed via the Storage
-- API in the server action BEFORE this RPC runs (as the user, under
-- the bucket's RLS policies). The function keeps the database side:
-- owned workspaces (cascades all journal data) and the auth user row
-- (cascades profile/preferences/memberships).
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

  delete from public.workspaces w where w.owner_id = v_uid;

  delete from auth.users u where u.id = v_uid;
end;
$$;
