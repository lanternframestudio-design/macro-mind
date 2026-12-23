import { useEffect, useEffectEvent, useState } from 'react'
import { canAfford, loadSet, trimToBudget } from '../game/draft.ts'
import { ENEMIES } from '../game/enemies.ts'
import { PHASES, squadStats, type StyleId } from '../game/engine.ts'
import {
  BUDGET,
  DEFAULT_SETUP,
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
import { SETS, activeSets } from '../game/sets.ts'
import { ItemCard } from './ItemCard.tsx'

const DRAFT_SECONDS = 30
const URGENT_SECONDS = 10
/** Full width of the stat bars. Higher totals just fill the bar. */
const STAT_BAR_MAX = 14

const points = (n: number) => `${n} ${n === 1 ? 'point' : 'points'}`

interface Props {
  game: number
  hintStyle: StyleId
  onLockIn: (picks: ItemId[], dropped: ItemId[]) => void
}

export function DraftScreen({ game, hintStyle, onLockIn }: Props) {
  const [picks, setPicks] = useState<ItemId[]>([...DEFAULT_SETUP])
  const [tab, setTab] = useState<Tab>(TABS[0])
  const [blocked, setBlocked] = useState<{ id: ItemId; key: number } | null>(null)
  const secondsLeft = useCountdown(DRAFT_SECONDS, () => {
    const { kept, dropped } = trimToBudget(picks)
    onLockIn(kept, dropped)
  })

  const pickSet = new Set(picks)
  const cost = totalCost(picks)
  const over = cost - BUDGET
  const active = new Set(activeSets(pickSet).map((set) => set.id))
  const stats = squadStats(pickSet)

  function change(next: ItemId[]) {
    setPicks(next)
    setBlocked(null)
  }

  function toggle(id: ItemId) {
    if (pickSet.has(id)) change(picks.filter((pick) => pick !== id))
    else if (canAfford(picks, id)) change([...picks, id])
    else setBlocked({ id, key: (blocked?.key ?? 0) + 1 })
  }

  let notice = ''
  if (over > 0) {
    notice = `Over budget by ${points(over)}. Tap items below to remove them.`
  } else if (blocked) {
    const item = getItem(blocked.id)
    notice = `${item.name} costs ${item.cost}, but you have ${points(BUDGET - cost)} left. Remove something first.`
  }

  return (
    <main className="draft-screen">
      <header className="draft-bar">
        <p className="draft-game">
          Game {game}/{GAMES_PER_MATCH}
        </p>
        <p
          className={`timer${secondsLeft <= URGENT_SECONDS ? ' urgent' : ''}`}
          role="timer"
          aria-label={`${secondsLeft} seconds left`}
        >
          {secondsLeft}
        </p>
        <div
          className={`budget${over > 0 ? ' over' : ''}`}
          role="meter"
          aria-label="Budget used"
          aria-valuemin={0}
          aria-valuemax={BUDGET}
          aria-valuenow={Math.min(cost, BUDGET)}
          aria-valuetext={`${cost} of ${BUDGET} points`}
        >
          <span className="budget-label">
            Budget <strong>{cost}</strong>/{BUDGET}
          </span>
          <span className="budget-cells">
            {Array.from({ length: BUDGET }, (_, i) => (
              <i key={i} className={i < cost ? 'filled' : ''} />
            ))}
          </span>
        </div>
        <button className="cta cta-lock" disabled={over > 0} onClick={() => onLockIn(picks, [])}>
          Lock in
        </button>
      </header>

      <div className="draft-body">
        <section className="panel setup" aria-label="Your setup">
          <p className="scout-strip">
            <strong>Scout says: {ENEMIES[hintStyle].name}.</strong> {ENEMIES[hintStyle].scoutHint}
          </p>
          <p className={`notice${over > 0 ? ' over' : ''}`} role="status">
            {notice}
          </p>
          <h2>Your setup</h2>
          <ul className="picks">
            {picks.map((id) => (
              <li key={id}>
                <button onClick={() => toggle(id)} aria-label={`Remove ${getItem(id).name}`}>
                  <b>{getItem(id).cost}</b>
                  {getItem(id).name}
                  <span aria-hidden="true">×</span>
                </button>
              </li>
            ))}
            {picks.length === 0 && <li className="empty">Nothing picked yet. Add items or a set.</li>}
          </ul>
          <div className="setup-actions">
            <button className="secondary" onClick={() => change([...DEFAULT_SETUP])}>
              Reset to default
            </button>
            <button className="secondary" onClick={() => change([])}>
              Clear all
            </button>
          </div>
        </section>

        <section className="panel squad" aria-label="Squad stats">
          <h2>Squad stats</h2>
          <dl className="stat-bars">
            {STATS.map((stat) => (
              <div key={stat}>
                <dt>{STAT_NAMES[stat]}</dt>
                <dd>
                  <i style={{ width: `${Math.min(100, (stats[stat] / STAT_BAR_MAX) * 100)}%` }} />
                  <b>{stats[stat]}</b>
                </dd>
              </div>
            ))}
          </dl>
          <dl className="phase-needs">
            {PHASES.map((phase) => (
              <div key={phase.id}>
                <dt>{phase.name}</dt>
                <dd>{phase.stats.map((stat) => STAT_NAMES[stat]).join(' + ')}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="shop">
          <section aria-label="Preset sets">
            <h2>Add a set</h2>
            <div className="sets">
              {SETS.map((set) => {
                const isActive = active.has(set.id)
                const owned = set.items.filter((id) => pickSet.has(id)).length
                return (
                  <button
                    key={set.id}
                    className={`set${isActive ? ' active' : ''}`}
                    title={set.items.map((id) => getItem(id).name).join(', ')}
                    onClick={() => change(loadSet(picks, set))}
                  >
                    <span className="set-name">{set.name}</span>
                    <span className="set-bonus">{set.bonusLabel}</span>
                    {isActive ? (
                      <span className="badge">Set active</span>
                    ) : (
                      <span className="set-progress">
                        {owned}/{set.items.length} picked
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </section>

          <section aria-label="Items">
            <div className="tabs" role="tablist" aria-label="Item groups">
              {TABS.map((name) => {
                const count = picks.filter((id) => getItem(id).tab === name).length
                return (
                  <button
                    key={name}
                    role="tab"
                    aria-selected={name === tab}
                    aria-controls="item-grid"
                    onClick={() => setTab(name)}
                  >
                    {name}
                    {count > 0 && <b aria-label={`${count} picked`}>{count}</b>}
                  </button>
                )
              })}
            </div>
            <div className="cards" id="item-grid" role="tabpanel" aria-label={tab}>
              {ITEMS.filter((item) => item.tab === tab).map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  selected={pickSet.has(item.id)}
                  affordable={canAfford(picks, item.id)}
                  blockedKey={blocked?.id === item.id ? blocked.key : undefined}
                  onToggle={() => toggle(item.id)}
                />
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}

/** Counts against a fixed deadline, so a throttled tab cannot stretch the draft. */
function useCountdown(seconds: number, onExpire: () => void): number {
  const [left, setLeft] = useState(seconds)
  const expire = useEffectEvent(onExpire)

  useEffect(() => {
    const deadline = performance.now() + seconds * 1000
    const timer = setInterval(() => {
      const next = Math.max(0, Math.ceil((deadline - performance.now()) / 1000))
      setLeft(next)
      if (next === 0) {
        clearInterval(timer)
        expire()
      }
    }, 100)
    return () => clearInterval(timer)
  }, [seconds])

  return left
}
