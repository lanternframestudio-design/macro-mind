import { CircleQuestionMark, Volume2, VolumeX } from 'lucide-react'
import { useState } from 'react'
import { isSoundOn, setSoundOn } from '../audio.ts'
import { STATS, STAT_NAMES } from '../game/items.ts'
import { STAT_LOOK } from '../theme.tsx'

interface TopBarProps {
  onHelp: () => void
  /** Screen-specific status between the brand and the help button. */
  children?: React.ReactNode
  /** The screen's main button, at the far end of the bar. */
  action?: React.ReactNode
}

export function TopBar({ onHelp, children, action }: TopBarProps) {
  return (
    <header className={`top-bar${children ? ' has-controls' : ''}`}>
      <p className="brand">
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path d="M5 24V9l11 9 11-9v15" />
        </svg>
        Macro Mind
      </p>
      {children}
      <SoundToggle />
      <button className="button help" onClick={onHelp}>
        <CircleQuestionMark aria-hidden="true" />
        <span>How to play</span>
      </button>
      {action}
    </header>
  )
}

function SoundToggle() {
  const [on, setOn] = useState(isSoundOn)
  const Icon = on ? Volume2 : VolumeX

  function toggle() {
    setSoundOn(!on)
    setOn(!on)
  }

  return (
    <button
      className="button sound-toggle"
      aria-label={on ? 'Turn sound off' : 'Turn sound on'}
      title={on ? 'Sound is on' : 'Sound is off'}
      onClick={toggle}
    >
      <Icon aria-hidden="true" />
    </button>
  )
}

/** Always on screen, so the icons on cards and bars never need decoding from memory. */
export function StatLegend() {
  return (
    <dl className="legend" aria-label="What the stat icons mean">
      {STATS.map((stat) => {
        const { icon: Icon, color, meaning } = STAT_LOOK[stat]
        return (
          <div key={stat} style={{ '--tone': color } as React.CSSProperties}>
            <dt>
              <Icon aria-hidden="true" />
              {STAT_NAMES[stat]}
            </dt>
            <dd>{meaning}</dd>
          </div>
        )
      })}
    </dl>
  )
}
