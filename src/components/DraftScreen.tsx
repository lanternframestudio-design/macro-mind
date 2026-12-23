import { Binoculars, Play, Sparkles, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { playSound } from '../audio.ts'
import { canAfford, loadSet, trimToBudget } from '../game/draft.ts'
import { ENEMIES } from '../game/enemies.ts'
import { PHASES, squadStats, type StyleId } from '../game/engine.ts'
import {
  BUDGET,
  ITEMS,
  STATS,
  STAT_NAMES,
  TABS,
  getItem,
  totalCost,
  type ItemId,
  type Tab,
} from '../game/items.ts'
import { GAMES_PER_MATCH } from '../game/scoring.ts'
import { SETS, activeSets, type PresetSet } from '../game/sets.ts'
import { useCountdown } from '../hooks/timing.ts'
import { ITEM_ICONS, STAT_LOOK, TAB_LOOK } from '../theme.tsx'
import { StatLegend, TopBar } from './Brand.tsx'
import { BudgetBar, BudgetMeter } from './BudgetBar.tsx'
import { EnemyCard } from './EnemyCard.tsx'
import { ItemCard } from './ItemCard.tsx'

const DRAFT_SECONDS = 30
const URGENT_SECONDS = 10
/** Full width of the stat bars. Higher totals just fill the bar. */
const STAT_BAR_MAX = 14

const points = (n: number) => `${n} ${n === 1 ? 'point' : 'points'}`
const tone = (color: string) => ({ '--tone': color }) as React.CSSProperties

interface Props {
  game: number
  hintStyle: StyleId
  /** The draft clock stops while the guide is open. */
  paused: boolean
  onHelp: () => void
  onStart: (picks: ItemId[], dropped: ItemId[]) => void
}

export function DraftScreen({ game, hintStyle, paused, onHelp, onStart }: Props) {
  const [picks, setPicks] = useState<ItemId[]>([])
  const [tab, setTab] = useState<Tab>(TABS[0])
  const [blocked, setBlocked] = useState<{ id: ItemId; key: number } | null>(null)
  const [added, setAdded] = useState<{ ids: readonly ItemId[]; key: number }>({ ids: [], key: 0 })
  const secondsLeft = useCountdown(DRAFT_SECONDS, paused, () => {
    const { kept, dropped } = trimToBudget(picks)
    onStart(kept, dropped)
  })

  const pickSet = new Set(picks)
  const cost = totalCost(picks)
  const left = BUDGET - cost
  const active = new Set(activeSets(pickSet).map((set) => set.id))

  function change(next: ItemId[]) {
    if (totalCost(next) > Math.max(BUDGET, cost)) playSound('blocked')
    else playSound(next.length < picks.length ? 'deselect' : 'select')
    setPicks(next)
    setBlocked(null)
    setAdded({ ids: next.filter((id) => !pickSet.has(id)), key: added.key + 1 })
  }

  function toggle(id: ItemId) {
    if (pickSet.has(id)) change(picks.filter((pick) => pick !== id))
    else if (canAfford(picks, id)) change([...picks, id])
    else {
      playSound('blocked')
      setBlocked({ id, key: (blocked?.key ?? 0) + 1 })
    }
  }

  let hint = ''
  let hintTone = 'info'
  if (blocked) {
    const { name, cost: price } = getItem(blocked.id)
    hint = `${name} costs ${price}, but ${left > 0 ? `only ${points(left)} left` : 'no points are left'}. Remove something first.`
    hintTone = 'warning'
  }
  if (left < 0) {
    hint = `Over budget by ${points(-left)}. Remove items to continue.`
    hintTone = 'warning'
  } else if (!blocked) {
    if (cost === 0) hint = 'Pick at least one item to start.'
    else if (left > 0) hint = `You still have ${points(left)} to spend.`
    else hint = 'All 10 points spent. Ready when you are.'
  }

  // Shown in the top bar and the draft panel, or pinned to the bottom on phones.
  const startButton = (
    <button
      className="button primary action"
      data-guide="start"
      disabled={cost === 0 || left < 0}
      onClick={() => onStart(picks, [])}
    >
      <Play aria-hidden="true" />
      Start Scrim
    </button>
  )
  const startHint = <p className={`start-hint ${hintTone}`}>{hint}</p>

  return (
    <div className="screen draft-screen">
      <TopBar onHelp={onHelp} action={startButton}>
        <Clock seconds={secondsLeft} />
        <p className="draft-game">
          Game {game} of {GAMES_PER_MATCH}
        </p>
        <BudgetMeter cost={cost} />
      </TopBar>
      <p className="visually-hidden" role="status">
        {hint}
      </p>

      <main className="draft-body">
        <div className="catalog">
          <section className="intel" aria-label="Scouting" data-guide="scout">
            <div className="panel hint-panel">
              <p className="eyebrow">
                <Binoculars aria-hidden="true" />
                Scouting hint
                <span className="muted">about 70% reliable</span>
              </p>
              <p className="hint-text">{ENEMIES[hintStyle].scoutHint}</p>
            </div>
            <EnemyCard style={hintStyle} label="Scout's best guess" />
          </section>

          <section className="sets-section" aria-labelledby="sets-title">
            <h2 id="sets-title">Preset sets</h2>
            <div className="sets" data-guide="sets">
              {SETS.map((set) => (
                <SetButton
                  key={set.id}
                  set={set}
                  owned={set.items.filter((id) => pickSet.has(id)).length}
                  active={active.has(set.id)}
                  onLoad={() => change(loadSet(picks, set))}
                />
              ))}
            </div>
          </section>

          <section className="items-section" aria-labelledby="items-title">
            <h2 id="items-title" className="visually-hidden">Items</h2>
            <div className="tabs" role="tablist" aria-label="Item groups" data-guide="tabs">
              {TABS.map((name) => {
                const { icon: Icon, color } = TAB_LOOK[name]
                const count = picks.filter((id) => getItem(id).tab === name).length
                const [short, ...rest] = name.split(' ')
                return (
                  <button
                    key={name}
                    role="tab"
                    style={tone(color)}
                    aria-selected={name === tab}
                    aria-controls="item-grid"
                    aria-label={count > 0 ? `${name}, ${count} picked` : name}
                    onClick={() => setTab(name)}
                  >
                    <Icon aria-hidden="true" />
                    <span>
                      {short}
                      {rest.length > 0 && <span className="tab-rest"> {rest.join(' ')}</span>}
                    </span>
                    {count > 0 && <b>{count}</b>}
                  </button>
                )
              })}
            </div>

            <div className="cards" id="item-grid" role="tabpanel" aria-label={tab} data-guide="cards">
              {ITEMS.filter((item) => item.tab === tab).map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  selected={pickSet.has(item.id)}
                  affordable={canAfford(picks, item.id)}
                  blockedKey={blocked?.id === item.id ? blocked.key : undefined}
                  addedKey={added.ids.includes(item.id) ? added.key : undefined}
                  onToggle={() => toggle(item.id)}
                />
              ))}
            </div>
          </section>
        </div>

        <DraftPanel picks={picks} over={left < 0} onRemove={toggle} onClear={() => change([])}>
          {startHint}
          {startButton}
        </DraftPanel>
      </main>

      <footer className="dock">
        <StatLegend />
        <div className="dock-start">
          {startHint}
          {startButton}
        </div>
      </footer>
    </div>
  )
}

function Clock({ seconds }: { seconds: number }) {
  return (
    <p
      className={`clock${seconds <= URGENT_SECONDS ? ' urgent' : ''}`}
      role="timer"
      aria-label={`${seconds} seconds left`}
    >
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="17" />
        <circle
          className="clock-left"
          cx="20"
          cy="20"
          r="17"
          pathLength={DRAFT_SECONDS}
          strokeDasharray={DRAFT_SECONDS}
          strokeDashoffset={DRAFT_SECONDS - seconds}
        />
      </svg>
      <b>{seconds}</b>
    </p>
  )
}

interface SetButtonProps {
  set: PresetSet
  owned: number
  active: boolean
  onLoad: () => void
}

function SetButton({ set, owned, active, onLoad }: SetButtonProps) {
  return (
    <button
      className={`set${active ? ' active' : ''}`}
      title={set.items.map((id) => getItem(id).name).join(', ')}
      onClick={onLoad}
    >
      <span className="set-name">{set.name}</span>
      {active ? (
        <span className="set-badge">
          <Sparkles aria-hidden="true" />
          Set active
        </span>
      ) : (
        <span className="set-progress">
          {owned}/{set.items.length}
        </span>
      )}
      <span className="set-bonus">{set.bonusLabel}</span>
    </button>
  )
}

interface DraftPanelProps {
  picks: readonly ItemId[]
  over: boolean
  onRemove: (id: ItemId) => void
  onClear: () => void
  /** The start hint and button, kept below the scrolling part. */
  children: React.ReactNode
}

function DraftPanel({ picks, over, onRemove, onClear, children }: DraftPanelProps) {
  const stats = squadStats(new Set(picks))
  return (
    <aside className="panel draft-panel" aria-label="Your Draft">
      <div className="panel-head">
        <h2>Your Draft</h2>
        <button className="button" disabled={picks.length === 0} onClick={onClear}>
          <Trash2 aria-hidden="true" />
          Clear all
        </button>
      </div>

      <div className="panel-scroll">
        <BudgetBar picks={picks} />

        <dl className="stat-bars" aria-label="Squad stats">
          {STATS.map((stat) => {
            const { icon: Icon, color } = STAT_LOOK[stat]
            return (
              <div key={stat} style={tone(color)}>
                <dt>
                  <Icon aria-hidden="true" />
                  {STAT_NAMES[stat]}
                </dt>
                <dd>
                  <span className="track">
                    <i style={{ scale: `${Math.min(1, stats[stat] / STAT_BAR_MAX)} 1` }} />
                  </span>
                  <b>{stats[stat]}</b>
                </dd>
              </div>
            )
          })}
        </dl>

        <div>
          <h3>Picked items</h3>
          <ul className={`picks${over ? ' over' : ''}`}>
            {picks.map((id) => {
              const item = getItem(id)
              const Icon = ITEM_ICONS[id]
              return (
                <li key={id}>
                  <button
                    style={tone(TAB_LOOK[item.tab].color)}
                    aria-label={`Remove ${item.name}`}
                    onClick={() => onRemove(id)}
                  >
                    <Icon aria-hidden="true" />
                    <span>{item.name}</span>
                    <b>{item.cost}</b>
                    <X aria-hidden="true" />
                  </button>
                </li>
              )
            })}
            {picks.length === 0 && (
              <li className="muted">Nothing picked yet. Tap an item or a preset set.</li>
            )}
          </ul>
        </div>

        <div>
          <h3>What wins each phase</h3>
          <dl className="phase-needs">
            {PHASES.map((phase) => (
              <div key={phase.id}>
                <dt>{phase.name}</dt>
                <dd>
                  {phase.stats.map((stat) => {
                    const { icon: StatIcon, color } = STAT_LOOK[stat]
                    return <StatIcon key={stat} style={tone(color)} aria-label={STAT_NAMES[stat]} />
                  })}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="panel-foot">{children}</div>
    </aside>
  )
}
