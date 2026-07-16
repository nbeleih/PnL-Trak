-- ============================================================
-- 0005: Harden function privileges (advisor follow-up)
--
-- is_workspace_member / is_workspace_editor must stay executable by
-- `authenticated` because RLS policy expressions run as the querying
-- role. They leak nothing: each only answers whether the *caller*
-- belongs to a given workspace id. We revoke the default PUBLIC/anon
-- grants so unauthenticated clients cannot call them at all.
--
-- handle_new_user is only ever invoked by the auth.users trigger
-- (privilege is checked at trigger creation, not fire time), so no
-- role needs direct EXECUTE.
-- ============================================================

revoke execute on function public.is_workspace_member(uuid) from public, anon;
revoke execute on function public.is_workspace_editor(uuid) from public, anon;
grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.is_workspace_editor(uuid) to authenticated;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;
