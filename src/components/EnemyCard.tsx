import { ENEMIES } from '../game/enemies.ts'
import type { StyleId } from '../game/engine.ts'
import { STATS, STAT_NAMES } from '../game/items.ts'
import { STAT_LOOK, STYLE_ICONS } from '../theme.tsx'

const HIGHEST_STAT = 8

/** The enemy style as a card: what it is called, how it plays and where it is strong. */
export function EnemyCard({ style, label }: { style: StyleId; label: string }) {
  const enemy = ENEMIES[style]
  const Icon = STYLE_ICONS[style]
  return (
    <article className="panel enemy-card">
      <span className="enemy-icon">
        <Icon aria-hidden="true" />
      </span>
      <div className="enemy-text">
        <p className="eyebrow">{label}</p>
        <h2>{enemy.name}</h2>
        <p>{enemy.summary}</p>
      </div>
      <ul className="enemy-stats" aria-label={`${enemy.name} stats`}>
        {STATS.map((stat) => {
          const { icon: StatIcon, color } = STAT_LOOK[stat]
          return (
            <li
              key={stat}
              aria-label={`${STAT_NAMES[stat]} ${enemy.stats[stat]}`}
              style={{ '--tone': color, '--level': enemy.stats[stat] / HIGHEST_STAT } as React.CSSProperties}
            >
              <StatIcon aria-hidden="true" />
              <i />
              <b>{enemy.stats[stat]}</b>
            </li>
          )
        })}
      </ul>
    </article>
  )
}
