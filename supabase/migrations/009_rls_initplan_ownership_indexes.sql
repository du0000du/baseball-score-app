-- =====================================================================
-- 009: RLS の最適化と所有チェック強化、インデックス追加（フェーズ2）
--   S-4: at_bats / pitching_stats / pitching_records は「その試合が自分のもの」でないと書き込めない
--   P-1: auth.uid() を (select auth.uid()) にして行ごとの再評価をなくす
--   P-5: 不足していたインデックスを追加
--   対象は本アプリのテーブルのみ。tekuteku_* には触れない。
-- =====================================================================

begin;

-- ---------- users ----------
drop policy if exists "users can access own profile" on public.users;
create policy "users can access own profile" on public.users
  for all to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ---------- games ----------
drop policy if exists "users can access own games" on public.games;
create policy "users can access own games" on public.games
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ---------- at_bats（書き込み時に試合の所有者も確認） ----------
drop policy if exists "users can access own at_bats" on public.at_bats;
create policy "users can access own at_bats" on public.at_bats
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.games g
      where g.id = at_bats.game_id and g.user_id = (select auth.uid())
    )
  );

-- ---------- pitching_stats（書き込み時に試合の所有者も確認） ----------
drop policy if exists "Users can manage their own pitching stats" on public.pitching_stats;
create policy "Users can manage their own pitching stats" on public.pitching_stats
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.games g
      where g.id = pitching_stats.game_id and g.user_id = (select auth.uid())
    )
  );

-- ---------- pitching_records（旧テーブル・現在未使用。方針を揃える） ----------
drop policy if exists "users can access own pitching_records" on public.pitching_records;
create policy "users can access own pitching_records" on public.pitching_records
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.games g
      where g.id = pitching_records.game_id and g.user_id = (select auth.uid())
    )
  );

-- ---------- インデックス ----------
create index if not exists idx_games_user_id_season      on public.games (user_id, season);
create index if not exists idx_pitching_stats_user_id    on public.pitching_stats (user_id);
create index if not exists idx_pitching_records_game_id  on public.pitching_records (game_id);
create index if not exists idx_pitching_records_user_id  on public.pitching_records (user_id);

commit;

-- =====================================================================
-- ロールバック（元に戻す SQL）— 必要なときだけ手動で実行する
-- =====================================================================
-- begin;
-- drop policy if exists "users can access own profile" on public.users;
-- create policy "users can access own profile" on public.users for all using (auth.uid() = id) with check (auth.uid() = id);
-- drop policy if exists "users can access own games" on public.games;
-- create policy "users can access own games" on public.games for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- drop policy if exists "users can access own at_bats" on public.at_bats;
-- create policy "users can access own at_bats" on public.at_bats for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- drop policy if exists "Users can manage their own pitching stats" on public.pitching_stats;
-- create policy "Users can manage their own pitching stats" on public.pitching_stats for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- drop policy if exists "users can access own pitching_records" on public.pitching_records;
-- create policy "users can access own pitching_records" on public.pitching_records for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- drop index if exists public.idx_games_user_id_season;
-- drop index if exists public.idx_pitching_stats_user_id;
-- drop index if exists public.idx_pitching_records_game_id;
-- drop index if exists public.idx_pitching_records_user_id;
-- commit;
