import { useEffect, useEffectEvent } from 'react'
import { ENEMIES } from '../game/enemies.ts'
import type { StyleId } from '../game/engine.ts'
import { GAMES_PER_MATCH } from '../game/scoring.ts'

/** The draft opens by itself so a full game stays under a minute. */
const AUTO_START_MS = 5000

interface Props {
  game: number
  hintStyle: StyleId
  onReady: () => void
}

export function ScoutScreen({ game, hintStyle, onReady }: Props) {
  const ready = useEffectEvent(onReady)
  useEffect(() => {
    const timer = setTimeout(() => ready(), AUTO_START_MS)
    return () => clearTimeout(timer)
  }, [])

  const enemy = ENEMIES[hintStyle]
  return (
    <main className="stage scout-screen">
      <p className="kicker">
        Game {game} of {GAMES_PER_MATCH}: scout report
      </p>
      <h1>Looks like a {enemy.name} team</h1>
      <p className="scout-quote">{enemy.scoutHint}</p>
      <p className="scout-note">Scouts are right about 7 times in 10. Plan for a surprise.</p>
      <button
        className="cta cta-timed"
        style={{ '--auto-start': `${AUTO_START_MS}ms` } as React.CSSProperties}
        onClick={onReady}
        autoFocus
      >
        <span>Start draft</span>
      </button>
    </main>
  )
}
