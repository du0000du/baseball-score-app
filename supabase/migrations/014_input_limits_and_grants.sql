-- 014: 入力値の上限と、使わない権限の整理
alter table public.games
  add constraint games_opponent_len check (char_length(opponent) between 1 and 100),
  add constraint games_stadium_len  check (char_length(stadium) <= 100),
  add constraint games_notes_len    check (char_length(notes) <= 2000),
  add constraint games_score_range  check (score_us between 0 and 99 and score_them between 0 and 99),
  add constraint games_season_range check (season between 1900 and 2200);
alter table public.at_bats
  add constraint at_bats_number_range check (at_bat_number between 1 and 99),
  add constraint at_bats_rbi_range    check (rbi_count between 0 and 9),
  add constraint at_bats_sb_range     check (stolen_base_count between 0 and 9),
  add constraint at_bats_count_range  check (count_balls between 0 and 4 and count_strikes between 0 and 3);
alter table public.pitching_stats
  add constraint pitching_stats_range check (
    innings_pitched between 0 and 99 and hits_allowed between 0 and 99 and home_runs_allowed between 0 and 99
    and strikeouts between 0 and 99 and walks between 0 and 99 and hit_batsmen between 0 and 99
    and runs_allowed between 0 and 99 and earned_runs between 0 and 99 and coalesce(pitch_count, 0) between 0 and 999);
alter table public.users
  add constraint users_text_len check (char_length(coalesce(name,'')) <= 100 and char_length(coalesce(position,'')) <= 100 and char_length(coalesce(team_name,'')) <= 100);
revoke truncate, references, trigger on public.users, public.teams, public.games, public.at_bats, public.pitching_stats, public.pitching_records from anon, authenticated;
revoke insert, update, delete on public.users, public.teams, public.games, public.at_bats, public.pitching_stats, public.pitching_records from anon;

-- 元に戻すとき:
-- alter table public.games drop constraint games_opponent_len, drop constraint games_stadium_len, drop constraint games_notes_len, drop constraint games_score_range, drop constraint games_season_range;
-- alter table public.at_bats drop constraint at_bats_number_range, drop constraint at_bats_rbi_range, drop constraint at_bats_sb_range, drop constraint at_bats_count_range;
-- alter table public.pitching_stats drop constraint pitching_stats_range;
-- alter table public.users drop constraint users_text_len;
-- grant all on public.users, public.teams, public.games, public.at_bats, public.pitching_stats, public.pitching_records to anon, authenticated;
