-- 013: 試合に「出場なし」を記録する列を足す（U-10）
-- 打席・投手成績のない試合が「入力忘れ」なのか「出場していない」のかを区別するため。
-- 既存の行はすべて false。メモが「不参加」で、打席も投手成績もない試合だけ true に移す（メモは残す）。
-- RLS は games の既存ポリシーがそのまま効く（列の追加のみ）。

alter table public.games
  add column did_not_play boolean not null default false;

update public.games g set did_not_play = true
 where btrim(g.notes) = '不参加'
   and not exists (select 1 from public.at_bats a where a.game_id = g.id)
   and not exists (select 1 from public.pitching_stats p where p.game_id = g.id);

-- ロールバック: alter table public.games drop column did_not_play;
