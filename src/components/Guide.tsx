import { ArrowLeft, ArrowRight, Check, Coins, Layers, Play, ScanEye, Sparkles } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

/** `target` matches a `data-guide` attribute. Screens without it show the step centred. */
const STEPS = [
  { target: 'scout', icon: ScanEye, text: 'Read the scouting hint to guess the enemy style.' },
  { target: 'cards', icon: Coins, text: 'You have 10 points. Tap item cards to spend them.' },
  { target: 'tabs', icon: Layers, text: 'Tabs group items: Plans, Waves, Vision, Objectives, Tempo.' },
  { target: 'sets', icon: Sparkles, text: 'Preset sets give bonuses when all their items are picked.' },
  {
    target: 'start',
    icon: Play,
    text: 'Press Start to watch the 4 phases and read why you won or lost.',
  },
] as const

const GAP = 16
const EDGE = 16
/** Room kept free for the step card next to a highlighted area. */
const CARD_HEIGHT = 230

interface Box {
  top: number
  left: number
  width: number
  height: number
}

export function Guide({ onClose }: { onClose: () => void }) {
  const [index, setIndex] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  const step = STEPS[index]
  const box = useSpotlight(step.target)
  const isLast = index === STEPS.length - 1

  // Modal, so the page behind is inert and Escape works. Closing runs onClose once.
  useEffect(() => {
    const element = dialog.current!
    if (!element.open) element.showModal()
    nextButton.current?.focus()
  }, [])

  const Icon = step.icon
  return (
    <dialog ref={dialog} className="guide" aria-label="How to play" onClose={onClose}>
      <div className={`spotlight${box ? '' : ' empty'}`} style={box ?? undefined} />
      <div className={`guide-card${box ? '' : ' centred'}`} style={box ? cardPosition(box) : undefined}>
        <p className="guide-count">
          <span className="guide-icon">
            <Icon aria-hidden="true" />
          </span>
          Step {index + 1} of {STEPS.length}
        </p>
        <p className="guide-text" aria-live="polite">
          {step.text}
        </p>
        <div className="guide-actions">
          <button className="button ghost" onClick={() => dialog.current?.close()}>
            Skip
          </button>
          <button className="button" disabled={index === 0} onClick={() => setIndex(index - 1)}>
            <ArrowLeft aria-hidden="true" />
            Back
          </button>
          <button
            className="button primary"
            ref={nextButton}
            onClick={() => (isLast ? dialog.current?.close() : setIndex(index + 1))}
          >
            {isLast ? 'Got it' : 'Next'}
            {isLast ? <Check aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
          </button>
        </div>
      </div>
    </dialog>
  )
}

function useSpotlight(target: string): Box | null {
  const [box, setBox] = useState<Box | null>(null)

  useLayoutEffect(() => {
    // An area can exist twice, with one copy hidden at this screen size.
    const element = [
      ...document.querySelectorAll<HTMLElement>(`[data-guide="${target}"]`),
    ].find((candidate) => candidate.getClientRects().length > 0)
    if (!element) {
      setBox(null)
      return
    }
    const measure = () => {
      const rect = element.getBoundingClientRect()
      // A tall area is cut short so the step card fits below it.
      const isTall = rect.height > innerHeight / 2
      const room = innerHeight - rect.top - CARD_HEIGHT - GAP * 2
      const height = isTall ? Math.min(rect.height, room) : rect.height
      setBox({ top: rect.top - 8, left: rect.left - 8, width: rect.width + 16, height: height + 16 })
    }
    element.scrollIntoView({
      block: element.offsetHeight > innerHeight / 2 ? 'start' : 'center',
      behavior: 'instant',
    })
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, { passive: true })
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure)
    }
  }, [target])

  return box
}

function cardPosition(box: Box): React.CSSProperties {
  const width = Math.min(380, innerWidth - EDGE * 2)
  const left = Math.min(Math.max(EDGE, box.left + box.width / 2 - width / 2), innerWidth - width - EDGE)
  const below = box.top + box.height + GAP
  if (below + CARD_HEIGHT <= innerHeight) return { width, left, top: below }
  // Above the area if there is room, otherwise over it: the card must stay on screen.
  const above = box.top - GAP >= CARD_HEIGHT
  return { width, left, bottom: above ? innerHeight - box.top + GAP : EDGE }
}
