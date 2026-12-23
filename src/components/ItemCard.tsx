import { Check } from 'lucide-react'
import { STATS, STAT_NAMES, type Item } from '../game/items.ts'
import { ITEM_ICONS, STAT_LOOK, TAB_LOOK } from '../theme.tsx'

export function signed(value: number): string {
  return value > 0 ? `+${value}` : `−${Math.abs(value)}`
}

interface Props {
  item: Item
  selected: boolean
  affordable: boolean
  /** Changes on every blocked tap, which restarts the shake animation. */
  blockedKey?: number
  /** Set when this card was just added, which plays the "+cost" pop. */
  addedKey?: number
  onToggle: () => void
}

export function ItemCard({ item, selected, affordable, blockedKey, addedKey, onToggle }: Props) {
  const Icon = ITEM_ICONS[item.id]
  const state = selected ? ' selected' : affordable ? '' : ' unaffordable'
  return (
    <button
      className={`card${state}`}
      style={{ '--tone': TAB_LOOK[item.tab].color } as React.CSSProperties}
      aria-pressed={selected}
      onClick={onToggle}
    >
      <span key={blockedKey} className={`card-body${blockedKey ? ' blocked' : ''}`}>
        <span className="card-icon">
          <Icon aria-hidden="true" />
        </span>
        <span className="card-name">{item.name}</span>
        <span className="card-cost">
          <b>{item.cost}</b>
          {item.cost === 1 ? 'pt' : 'pts'}
        </span>
        <span className="chips">
          {STATS.filter((stat) => item.stats[stat]).map((stat) => {
            const { icon: StatIcon, color } = STAT_LOOK[stat]
            const value = item.stats[stat]!
            return (
              <span
                key={stat}
                className={`chip${value < 0 ? ' negative' : ''}`}
                style={{ '--tone': color } as React.CSSProperties}
                title={`${STAT_NAMES[stat]} ${signed(value)}`}
              >
                <StatIcon aria-hidden="true" />
                <span className="visually-hidden">{STAT_NAMES[stat]}</span>
                {signed(value)}
              </span>
            )
          })}
        </span>
        <span className="card-check">
          <Check aria-hidden="true" />
        </span>
        <span className="card-text">{item.description}</span>
      </span>
      {selected && addedKey !== undefined && (
        <span key={addedKey} className="cost-pop" aria-hidden="true">
          +{item.cost}
        </span>
      )}
    </button>
  )
}
