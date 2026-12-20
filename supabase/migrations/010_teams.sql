-- =====================================================================
-- 010: 複数チーム所属（フェーズ B-1）
--   - teams テーブル（ユーザーごとの所属チーム）
--   - games.team_id（1試合＝1チーム、必須）
--   - 既存データ: users.team_name から既定チームを作成し、既存の全試合を割り当て
--   - チーム未指定の試合登録には既定チームを自動で入れる（画面側の対応 B-3 までの互換用、以後も保険として残す）
--   対象は本アプリのテーブルのみ。tekuteku_* には触れない。
-- =====================================================================

begin;

-- ---------- teams ----------
create table public.teams (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.users(id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 40),
  is_default  boolean not null default false,
  status      text not null default 'active' check (status in ('active', 'archived')),
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  unique (user_id, name)
);
-- 既定チームは1ユーザーにつき1つ
create unique index teams_one_default_per_user on public.teams (user_id) where is_default;

alter table public.teams enable row level security;
create policy "users can access own teams" on public.teams
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ---------- 既存ユーザーの既定チームを作成 ----------
insert into public.teams (user_id, name, is_default)
select u.id, btrim(u.team_name), true
from public.users u
where coalesce(btrim(u.team_name), '') <> '';

-- 試合があるのにチーム名が空のユーザーには「所属チーム」を作成
insert into public.teams (user_id, name, is_default)
select distinct g.user_id, '所属チーム', true
from public.games g
where not exists (select 1 from public.teams t where t.user_id = g.user_id);

-- ---------- games.team_id ----------
alter table public.games add column team_id uuid references public.teams(id) on delete restrict;

update public.games g
set team_id = t.id
from public.teams t
where t.user_id = g.user_id and t.is_default;

alter table public.games alter column team_id set not null;

create index idx_games_user_team_season on public.games (user_id, team_id, season);

-- ---------- チーム未指定の試合には既定チームを入れる ----------
create or replace function public.games_set_default_team()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_team uuid;
begin
  if new.team_id is null then
    select id into v_team from public.teams
     where user_id = new.user_id and is_default
     limit 1;
    if v_team is null then
      insert into public.teams (user_id, name, is_default)
      values (
        new.user_id,
        coalesce(nullif(btrim((select team_name from public.users where id = new.user_id)), ''), '所属チーム'),
        true
      )
      returning id into v_team;
    end if;
    new.team_id := v_team;
  end if;
  return new;
end;
$$;

create trigger games_set_default_team
  before insert on public.games
  for each row execute function public.games_set_default_team();

-- ---------- games の RLS: 指定チームが自分のものであることも確認 ----------
drop policy if exists "users can access own games" on public.games;
create policy "users can access own games" on public.games
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.teams t
      where t.id = games.team_id and t.user_id = (select auth.uid())
    )
  );

commit;

-- =====================================================================
-- ロールバック（元に戻す SQL）— 必要なときだけ手動で実行する
-- =====================================================================
-- begin;
-- drop policy if exists "users can access own games" on public.games;
-- create policy "users can access own games" on public.games for all to authenticated
--   using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
-- drop trigger if exists games_set_default_team on public.games;
-- drop function if exists public.games_set_default_team();
-- drop index if exists public.idx_games_user_team_season;
-- alter table public.games drop column if exists team_id;
-- drop table if exists public.teams;
-- commit;
