// U-11: 実績バッジ・目標と記録に付けるアイコン
import { ClipboardList, Dumbbell, Flame, Shield, Star, Target, TrendingUp, Trophy, Wind, Zap, type LucideIcon } from 'lucide-react'
import type { RecordIconName } from '@/lib/record-icons'

const ICONS: Record<RecordIconName, LucideIcon> = {
  trophy: Trophy, trend: TrendingUp, star: Star, target: Target, power: Dumbbell,
  flame: Flame, bolt: Zap, speed: Wind, shield: Shield, list: ClipboardList,
}

export default function RecordIcon({ name, className = 'w-4 h-4' }: { name: RecordIconName; className?: string }) {
  const Icon = ICONS[name]
  return <Icon className={`shrink-0 ${className}`} aria-hidden />
}
