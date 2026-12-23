import { BUDGET, getItem, totalCost, type ItemId } from '../game/items.ts'
import { STAT_LOOK, mainStat } from '../theme.tsx'

/** One cell per point. Each spent point shows the main stat of the item it went into. */
export function BudgetBar({ picks }: { picks: readonly ItemId[] }) {
  const cost = totalCost(picks)
  const spent = picks.flatMap((id) => {
    const item = getItem(id)
    return Array.from({ length: item.cost }, (_, i) => ({ key: `${id}-${i}`, stat: mainStat(item) }))
  })
  const left = BUDGET - cost

  return (
    <div
      className={`budget${left < 0 ? ' over' : ''}`}
      role="meter"
      aria-label="Budget used"
      aria-valuemin={0}
      aria-valuemax={BUDGET}
      aria-valuenow={Math.min(cost, BUDGET)}
      aria-valuetext={`${cost} of ${BUDGET} points`}
    >
      <p className="budget-label">
        <span>
          <b>{cost}</b> / {BUDGET} points
        </span>
        <span>{left < 0 ? `${-left} over` : `${left} left`}</span>
      </p>
      <div className="budget-cells">
        {Array.from({ length: BUDGET }, (_, i) => {
          const point = spent[i]
          if (!point) return <i key={i} />
          const { icon: Icon, color } = STAT_LOOK[point.stat]
          return (
            <i key={point.key} className="filled" style={{ '--tone': color } as React.CSSProperties}>
              <Icon />
            </i>
          )
        })}
      </div>
    </div>
  )
}
