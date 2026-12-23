import { STATS, STAT_NAMES, type Item } from '../game/items.ts'

export function signed(value: number): string {
  return value > 0 ? `+${value}` : `−${Math.abs(value)}`
}

interface Props {
  item: Item
  selected: boolean
  affordable: boolean
  /** Changes on every blocked tap, which restarts the shake animation. */
  blockedKey?: number
  onToggle: () => void
}

export function ItemCard({ item, selected, affordable, blockedKey, onToggle }: Props) {
  const state = selected ? ' selected' : affordable ? '' : ' unaffordable'
  return (
    <button
      key={blockedKey}
      className={`card${state}${blockedKey ? ' blocked' : ''}`}
      aria-pressed={selected}
      onClick={onToggle}
    >
      <span className="card-head">
        <span className="card-name">{item.name}</span>
        <span className="card-cost" aria-label={`Cost ${item.cost}`}>
          {item.cost}
        </span>
      </span>
      <span className="chips">
        {STATS.filter((stat) => item.stats[stat]).map((stat) => (
          <span key={stat} className={`chip${item.stats[stat]! < 0 ? ' negative' : ''}`}>
            {STAT_NAMES[stat]} {signed(item.stats[stat]!)}
          </span>
        ))}
      </span>
      <span className="card-text">{item.description}</span>
    </button>
  )
}
