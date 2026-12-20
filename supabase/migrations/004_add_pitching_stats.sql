-- Migration: 004_add_pitching_stats
-- 投手成績テーブルを追加

CREATE TABLE IF NOT EXISTS public.pitching_stats (
  id              uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  game_id         uuid NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  innings_pitched integer NOT NULL DEFAULT 0,  -- サードで保存（例: 3回=9, 3回1/3=10）
  result          text NOT NULL DEFAULT 'none'
                  CHECK (result IN ('win', 'loss', 'save', 'hold', 'none')),
  hits_allowed    integer NOT NULL DEFAULT 0,
  home_runs_allowed integer NOT NULL DEFAULT 0,
  strikeouts      integer NOT NULL DEFAULT 0,
  walks           integer NOT NULL DEFAULT 0,
  hit_batsmen     integer NOT NULL DEFAULT 0,
  runs_allowed    integer NOT NULL DEFAULT 0,
  earned_runs     integer NOT NULL DEFAULT 0,
  complete_game   boolean NOT NULL DEFAULT false,
  pitch_count     integer,
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE(game_id, user_id)
);

ALTER TABLE public.pitching_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own pitching stats"
  ON public.pitching_stats FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
