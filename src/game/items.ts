export const STATS = ['P', 'V', 'F', 'S', 'T'] as const
export type Stat = (typeof STATS)[number]
export type Stats = Record<Stat, number>

export const STAT_NAMES: Record<Stat, string> = {
  P: 'Pressure',
  V: 'Vision',
  F: 'Fight',
  S: 'Safety',
  T: 'Tempo',
}

export const TABS = ['Plans', 'Waves', 'Vision', 'Objectives', 'Tempo and Control'] as const
export type Tab = (typeof TABS)[number]

export type ItemId =
  | 'split-push'
  | 'teamfight-wombo'
  | 'poke'
  | 'siege'
  | 'hard-engage'
  | 'protect-carry'
  | 'slow-push'
  | 'fast-push'
  | 'freeze'
  | 'recall-reset'
  | 'ward-early'
  | 'sweep-fog'
  | 'control-ward'
  | 'push-mid'
  | 'teleport-join'
  | 'roam'
  | 'baron-roles'
  | 'dont-flip'
  | 'track-jungler'
  | 'deny-jungler'
  | 'side-waves'
  | 'teleport-defend'
  | 'herald-control'
  | 'siege-after-baron'
  | 'call-it-out'

export interface Item {
  id: ItemId
  name: string
  cost: number
  stats: Partial<Stats>
  description: string
  tab: Tab
}

export const BUDGET = 10

export const ITEMS: readonly Item[] = [
  {
    id: 'split-push',
    name: 'Split push (1-3-1)',
    cost: 3,
    stats: { P: 3, T: 1, F: -1 },
    description:
      'One or two players push side lanes while the rest group, forcing the enemy to answer in several places. Weaker in a straight teamfight.',
    tab: 'Plans',
  },
  {
    id: 'teamfight-wombo',
    name: 'Teamfight wombo',
    cost: 3,
    stats: { F: 3, S: -1 },
    description:
      'Chain big abilities into one decisive fight. Strong head-on, but struggles if the enemy splits you up.',
    tab: 'Plans',
  },
  {
    id: 'poke',
    name: 'Poke',
    cost: 2,
    stats: { F: 1, S: 2 },
    description: 'Chip down a priority target before committing. Safe, but slow to finish.',
    tab: 'Plans',
  },
  {
    id: 'siege',
    name: 'Siege',
    cost: 2,
    stats: { P: 2, S: 1 },
    description: 'Use waveclear to sit in front of towers and take them down without fighting.',
    tab: 'Plans',
  },
  {
    id: 'hard-engage',
    name: 'Hard engage',
    cost: 3,
    stats: { F: 2, T: 2, S: -2 },
    description: 'Rush into a fight and use power spikes to snowball. Risky if it fails.',
    tab: 'Plans',
  },
  {
    id: 'protect-carry',
    name: 'Protect the carry',
    cost: 3,
    stats: { F: 2, S: 1 },
    description: 'Build around one hyper carry while teammates peel, shield and heal.',
    tab: 'Plans',
  },
  {
    id: 'slow-push',
    name: 'Slow push',
    cost: 2,
    stats: { P: 2, T: 1 },
    description: 'Build a big wave to set up dives and objective pressure.',
    tab: 'Waves',
  },
  {
    id: 'fast-push',
    name: 'Fast push and rotate',
    cost: 1,
    stats: { T: 2 },
    description: 'Clear waves quickly so the team can group and move.',
    tab: 'Waves',
  },
  {
    id: 'freeze',
    name: 'Freeze',
    cost: 1,
    stats: { S: 2, P: -1 },
    description: 'Hold the wave near your tower to build a farm lead when no objective is up.',
    tab: 'Waves',
  },
  {
    id: 'recall-reset',
    name: 'Recall and reset',
    cost: 1,
    stats: { S: 1, F: 1 },
    description: 'Return to base and buy items early so you are ready for the objective.',
    tab: 'Waves',
  },
  {
    id: 'ward-early',
    name: 'Ward early',
    cost: 1,
    stats: { V: 2 },
    description: 'Place wards 30-40 seconds before an objective spawns.',
    tab: 'Vision',
  },
  {
    id: 'sweep-fog',
    name: 'Sweep the fog',
    cost: 1,
    stats: { V: 2, S: 1 },
    description: 'Clear enemy vision about 60 seconds before an objective spawns.',
    tab: 'Vision',
  },
  {
    id: 'control-ward',
    name: 'Control ward',
    cost: 1,
    stats: { V: 1, S: 1 },
    description: 'Place a control ward in the objective area to win the vision battle.',
    tab: 'Vision',
  },
  {
    id: 'push-mid',
    name: 'Push mid first',
    cost: 1,
    stats: { P: 1, S: 1 },
    description: 'Clear the mid lane before starting Baron so the enemy cannot flank.',
    tab: 'Vision',
  },
  {
    id: 'teleport-join',
    name: 'Teleport join',
    cost: 2,
    stats: { T: 2, F: 1 },
    description: 'Push a wave, then teleport to the objective to join the fight.',
    tab: 'Objectives',
  },
  {
    id: 'roam',
    name: 'Roam',
    cost: 2,
    stats: { T: 2, P: 1, S: -1 },
    description: 'Stack waves, then leave lane to gank or take river vision.',
    tab: 'Objectives',
  },
  {
    id: 'baron-roles',
    name: 'Assign Baron roles',
    cost: 2,
    stats: { F: 1, S: 2 },
    description: 'One player zones, one tanks, one watches flanks while Baron is taken.',
    tab: 'Objectives',
  },
  {
    id: 'dont-flip',
    name: "Don't flip Baron",
    cost: 1,
    stats: { S: 2, F: -1 },
    description: 'Skip a 50/50 Baron fight when you are behind.',
    tab: 'Objectives',
  },
  {
    id: 'track-jungler',
    name: 'Track the enemy jungler',
    cost: 1,
    stats: { V: 1, S: 1 },
    description: 'Keep tabs on where the enemy jungler is so you avoid ambushes.',
    tab: 'Tempo and Control',
  },
  {
    id: 'deny-jungler',
    name: 'Deny the enemy jungler',
    cost: 2,
    stats: { V: 1, T: 1, P: 1, S: -1 },
    description:
      'Kill or contest the enemy jungler so they cannot interfere with objectives.',
    tab: 'Tempo and Control',
  },
  {
    id: 'side-waves',
    name: 'Push two side waves',
    cost: 1,
    stats: { P: 2 },
    description: 'Advance both side lanes so the enemy must respond before Baron.',
    tab: 'Tempo and Control',
  },
  {
    id: 'teleport-defend',
    name: 'Teleport defend',
    cost: 2,
    stats: { S: 2, T: 1 },
    description: 'Teleport back to defend against a split push.',
    tab: 'Tempo and Control',
  },
  {
    id: 'herald-control',
    name: 'Herald control',
    cost: 2,
    stats: { P: 2, T: 1 },
    description: 'Take the Rift Herald to open early tower pressure.',
    tab: 'Tempo and Control',
  },
  {
    id: 'siege-after-baron',
    name: 'Siege after Baron',
    cost: 2,
    stats: { P: 2, S: 1 },
    description: 'Use the Baron buff to push all lanes and take towers safely.',
    tab: 'Tempo and Control',
  },
  {
    id: 'call-it-out',
    name: 'Call it out',
    cost: 1,
    stats: { F: 1, S: 1 },
    description:
      'Communicate the plan so the team commits together instead of fighting piecemeal.',
    tab: 'Tempo and Control',
  },
]

const BY_ID = new Map(ITEMS.map((item) => [item.id, item]))

export function getItem(id: ItemId): Item {
  return BY_ID.get(id)!
}

export function totalCost(picks: Iterable<ItemId>): number {
  let cost = 0
  for (const id of picks) cost += getItem(id).cost
  return cost
}

export const DEFAULT_SETUP: readonly ItemId[] = [
  'teamfight-wombo',
  'slow-push',
  'ward-early',
  'control-ward',
  'push-mid',
  'baron-roles',
]
