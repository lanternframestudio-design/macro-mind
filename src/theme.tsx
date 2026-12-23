import {
  Activity,
  ArrowLeftRight,
  Award,
  Ban,
  Binoculars,
  BowArrow,
  Brain,
  Castle,
  ChevronsUp,
  CircleArrowUp,
  ClipboardList,
  Compass,
  Crosshair,
  Crown,
  Eye,
  FastForward,
  Flag,
  Flame,
  GitFork,
  House,
  MapPin,
  Medal,
  Megaphone,
  Radar,
  Rocket,
  ScanSearch,
  Shield,
  ShieldCheck,
  ShieldHalf,
  Snowflake,
  Sparkles,
  Split,
  Sword,
  Swords,
  Target,
  Telescope,
  Timer,
  Trophy,
  Users,
  UsersRound,
  Waves,
  Wind,
  Zap,
  createLucideIcon,
  type LucideIcon,
} from 'lucide-react'
import type { PhaseId, StyleId } from './game/engine.ts'
import { STATS, type Item, type ItemId, type Stat, type Tab } from './game/items.ts'

/** Drawn for this game, since lucide has no dragon: a wing with a scalloped edge. */
const DragonWing = createLucideIcon('dragon-wing', [
  [
    'path',
    {
      d: 'M4 21C3.5 13 5 7 9 3c4 0 8.5 1 12 4-3 .2-4.5 1.8-4.5 4.5-2.8-.6-4.7.6-5.2 3.5C8 14.8 5.5 17 4 21Z',
      key: 'wing',
    },
  ],
  ['path', { d: 'M9 3c.5 4 1.2 8 2.3 12M9 3c2 3.5 4.5 6.5 7.5 8.5', key: 'bones' }],
])

interface Look {
  icon: LucideIcon
  color: string
}

export const ITEM_ICONS: Record<ItemId, LucideIcon> = {
  'split-push': GitFork,
  'teamfight-wombo': Swords,
  poke: Crosshair,
  siege: Castle,
  'hard-engage': Zap,
  'protect-carry': Shield,
  'slow-push': Waves,
  'fast-push': FastForward,
  freeze: Snowflake,
  'recall-reset': House,
  'ward-early': Eye,
  'sweep-fog': ScanSearch,
  'control-ward': Radar,
  'push-mid': CircleArrowUp,
  'teleport-join': Sparkles,
  roam: Compass,
  'baron-roles': Users,
  'dont-flip': Ban,
  'track-jungler': MapPin,
  'deny-jungler': Target,
  'side-waves': ArrowLeftRight,
  'teleport-defend': ShieldCheck,
  'herald-control': Flame,
  'siege-after-baron': Crown,
  'call-it-out': Megaphone,
}

export const STAT_LOOK: Record<Stat, Look & { meaning: string }> = {
  P: { icon: ChevronsUp, color: '#fb923c', meaning: 'pushing lanes and towers' },
  V: { icon: Telescope, color: '#a78bfa', meaning: 'wards and map control' },
  F: { icon: Sword, color: '#f87171', meaning: 'power in teamfights' },
  S: { icon: ShieldHalf, color: '#4ade80', meaning: 'staying alive' },
  T: { icon: Timer, color: '#22d3ee', meaning: 'moving first' },
}

export const TAB_LOOK: Record<Tab, Look> = {
  Plans: { icon: ClipboardList, color: '#60a5fa' },
  Waves: { icon: Wind, color: '#2dd4bf' },
  Vision: { icon: Binoculars, color: '#a78bfa' },
  Objectives: { icon: Flag, color: '#fbbf24' },
  'Tempo and Control': { icon: Activity, color: '#f472b6' },
}

export const PHASE_ICONS: Record<PhaseId, LucideIcon> = {
  early: Flame,
  dragon: DragonWing,
  baron: Crown,
  final: Swords,
}

export const STYLE_ICONS: Record<StyleId, LucideIcon> = {
  'split-pusher': Split,
  teamfight: UsersRound,
  'poke-siege': BowArrow,
  'hard-engage': Rocket,
}

/** Same order as RANKS, lowest first. */
export const RANK_LOOKS: readonly Look[] = [
  { icon: Medal, color: '#e0955a' },
  { icon: Award, color: '#cbd5e1' },
  { icon: Brain, color: '#fbbf24' },
  { icon: Trophy, color: '#22d3ee' },
]

/** The stat an item is mostly about, used to colour the budget bar. */
export function mainStat(item: Item): Stat {
  return STATS.reduce((top, stat) => ((item.stats[stat] ?? 0) > (item.stats[top] ?? 0) ? stat : top))
}
