-- ============================================================
-- 0015: Populate display_name from OAuth metadata on signup.
-- Google returns full_name / name / avatar_url rather than the
-- display_name our email form sends, so widen the coalesce and
-- fall back to the email local-part. Onboarding can still edit it.
-- ============================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ws_id uuid;
  v_name text;
begin
  v_name := coalesce(
    nullif(new.raw_user_meta_data ->> 'display_name', ''),
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'name', ''),
    split_part(coalesce(new.email, ''), '@', 1),
    ''
  );

  insert into public.profiles (id, display_name, avatar_url)
  values (new.id, v_name, new.raw_user_meta_data ->> 'avatar_url');

  insert into public.user_preferences (user_id) values (new.id);

  insert into public.workspaces (name, owner_id)
  values ('My Journal', new.id)
  returning id into ws_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (ws_id, new.id, 'owner');

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
