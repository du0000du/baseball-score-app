// 実績バッジの定義（ホームの初達成トーストと、成績 › 分析 › 全体サマリーで共有）
import type { RecordIconName } from '@/lib/record-icons'
import type { BattingStats } from '@/lib/supabase/types'

export const BADGES: { id: string; label: string; icon: RecordIconName; cond: (s: BattingStats) => boolean }[] = [
  { id: 'three_hundred', label: '.300打者',  icon: 'trophy', cond: (s) => (s.avg ?? 0) >= 0.300 },
  { id: 'five_hr',       label: '5本塁打',   icon: 'power', cond: (s) => s.hrs >= 5 },
  { id: 'ten_hr',        label: '10本塁打',  icon: 'flame', cond: (s) => s.hrs >= 10 },
  { id: 'ten_rbi',       label: '10打点',    icon: 'bolt', cond: (s) => s.rbi >= 10 },
  { id: 'ten_sb',        label: '10盗塁',    icon: 'speed', cond: (s) => s.sb >= 10 },
  { id: 'ops_eight',     label: 'OPS .800+', icon: 'trend', cond: (s) => (s.ops ?? 0) >= 0.800 },
  { id: 'ops_nine',      label: 'OPS .900+', icon: 'star', cond: (s) => (s.ops ?? 0) >= 0.900 },
  { id: 'twenty_hits',   label: '20安打',    icon: 'target', cond: (s) => s.hits >= 20 },
  { id: 'no_strikeout',  label: '無三振10打席', icon: 'shield', cond: (s) => s.strikeouts === 0 && s.pa >= 10 },
]
