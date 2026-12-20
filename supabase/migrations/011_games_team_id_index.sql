-- 011: games.team_id（外部キー）の索引。チーム削除時の参照確認とチーム別の絞り込み用（advisors: unindexed_foreign_keys）
create index if not exists idx_games_team_id on public.games (team_id);
-- ロールバック: drop index if exists public.idx_games_team_id;
