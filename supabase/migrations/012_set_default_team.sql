-- =====================================================================
-- 012: 既定チームの切り替え（フェーズ B-2）
--   「元の既定を外す」「新しい既定を付ける」「表示用のチーム名(users.team_name)を合わせる」を
--   1トランザクションで行う。呼び出したユーザー自身のチームにしか効かない（SECURITY INVOKER + RLS）。
-- =====================================================================
create or replace function public.set_default_team(p_team_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid  uuid := (select auth.uid());
  v_name text;
begin
  select name into v_name
    from public.teams
   where id = p_team_id and user_id = v_uid and status = 'active';
  if v_name is null then
    raise exception 'team not found or archived';
  end if;
  update public.teams set is_default = false
   where user_id = v_uid and is_default and id <> p_team_id;
  update public.teams set is_default = true where id = p_team_id;
  update public.users set team_name = v_name where id = v_uid;
end;
$$;

revoke execute on function public.set_default_team(uuid) from public, anon;
grant execute on function public.set_default_team(uuid) to authenticated;

-- ロールバック: drop function if exists public.set_default_team(uuid);
