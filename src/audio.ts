import { prefersReducedMotion } from './hooks/timing.ts'
import { loadSoundOn, saveSoundOn } from './storage.ts'

/**
 * Every sound effect, synthesised with oscillators and gain envelopes. There are no
 * audio files. Nothing plays before the first click, and a browser without working
 * audio just stays silent.
 */
export type SoundName =
  | 'select'
  | 'deselect'
  | 'blocked'
  | 'start'
  | 'win'
  | 'draw'
  | 'lose'
  | 'clash'
  | 'victory'
  | 'defeat'
  | 'best'

interface Note {
  wave: OscillatorType
  /** Pitch in Hz, sliding to `to` over the length of the note. */
  from: number
  to?: number
  /** Start and length in seconds. */
  at?: number
  length: number
  /** Loudness from 0 to 1, before the master volume. */
  peak: number
  /** Seconds to reach the peak. Longer sounds softer. */
  attack?: number
}

export const MASTER_VOLUME = 0.25

export const SOUNDS: Record<SoundName, readonly Note[]> = {
  select: [{ wave: 'sine', from: 880, to: 660, length: 0.06, peak: 0.45 }],
  deselect: [{ wave: 'sine', from: 440, to: 300, length: 0.07, peak: 0.35 }],
  blocked: [
    { wave: 'square', from: 110, length: 0.16, peak: 0.22 },
    { wave: 'square', from: 116, length: 0.16, peak: 0.22 },
  ],
  start: [
    { wave: 'triangle', from: 220, to: 440, length: 0.22, peak: 0.5, attack: 0.08 },
    { wave: 'triangle', from: 330, to: 880, at: 0.16, length: 0.32, peak: 0.5, attack: 0.1 },
  ],
  win: [{ wave: 'triangle', from: 784, to: 988, length: 0.14, peak: 0.5 }],
  draw: [{ wave: 'triangle', from: 440, length: 0.2, peak: 0.4 }],
  lose: [{ wave: 'triangle', from: 392, to: 196, length: 0.32, peak: 0.5 }],
  // Two low notes slightly apart in pitch beat against each other, which rumbles.
  clash: [
    { wave: 'triangle', from: 92, to: 55, length: 0.9, peak: 0.55, attack: 0.05 },
    { wave: 'triangle', from: 101, to: 61, length: 0.9, peak: 0.45, attack: 0.05 },
  ],
  victory: [
    { wave: 'triangle', from: 523, length: 0.18, peak: 0.55 },
    { wave: 'triangle', from: 659, at: 0.14, length: 0.18, peak: 0.55 },
    { wave: 'triangle', from: 784, at: 0.28, length: 0.5, peak: 0.6 },
  ],
  defeat: [
    { wave: 'triangle', from: 330, to: 294, length: 0.22, peak: 0.5 },
    { wave: 'triangle', from: 262, to: 131, at: 0.18, length: 0.55, peak: 0.55 },
  ],
  best: [1047, 1319, 1568, 2093].map((from, i) => ({
    wave: 'sine' as const,
    from,
    at: i * 0.07,
    length: 0.22,
    peak: 0.4,
  })),
}

const THROTTLE_MS = 50
/** A sound held up by a sleeping audio device is dropped once it is this late. */
const STALE_MS = 250
/** With reduced motion every sound is half as long, and the rumble is left out. */
const REDUCED_LENGTH = 0.5
const SILENCE = 0.0001

let on = loadSoundOn()
let interacted = false
let context: AudioContext | null = null
let master: GainNode | null = null
let playing: GainNode | null = null
let last: { name: SoundName; time: number } | null = null

export const isSoundOn = () => on

export function setSoundOn(next: boolean) {
  on = next
  saveSoundOn(next)
  try {
    if (on) wake()?.catch(() => {})
    else hush()
  } catch {
    // The setting is saved. This browser just has no working audio.
  }
}

export function playSound(name: SoundName) {
  if (!on || !interacted) return
  try {
    const reduced = prefersReducedMotion()
    if (reduced && name === 'clash') return
    const time = performance.now()
    if (last?.name === name && time - last.time < THROTTLE_MS) return
    last = { name, time }

    const start = () => schedule(SOUNDS[name], reduced ? REDUCED_LENGTH : 1)
    const ready = wake()
    if (!ready) start()
    else
      ready
        .then(() => {
          // Only the newest sound is worth playing once the device is awake.
          if (on && last?.time === time && performance.now() - time < STALE_MS) start()
        })
        .catch(() => {})
  } catch {
    // Sound is decoration. The game carries on without it.
  }
}

/** Creates the one audio context, or resumes it. Returns nothing if it already runs. */
function wake(): Promise<void> | undefined {
  if (!context || !master) {
    context = new AudioContext()
    master = context.createGain()
    master.gain.value = MASTER_VOLUME
    master.connect(context.destination)
  }
  return context.state === 'running' ? undefined : context.resume()
}

/** Fades out whatever is still playing, so sounds never pile up. */
function hush() {
  if (!context || !playing) return
  const now = context.currentTime
  playing.gain.setValueAtTime(1, now)
  playing.gain.linearRampToValueAtTime(0, now + 0.02)
  playing = null
}

function schedule(notes: readonly Note[], scale: number) {
  if (!context || !master) return
  hush()
  const voice = context.createGain()
  voice.connect(master)
  playing = voice

  let remaining = notes.length
  for (const { wave, from, to = from, at = 0, length, peak, attack = 0.005 } of notes) {
    const start = context.currentTime + at * scale
    const end = start + length * scale
    const oscillator = context.createOscillator()
    oscillator.type = wave
    oscillator.frequency.setValueAtTime(from, start)
    oscillator.frequency.exponentialRampToValueAtTime(to, end)

    const envelope = context.createGain()
    envelope.gain.setValueAtTime(SILENCE, start)
    envelope.gain.exponentialRampToValueAtTime(peak, start + attack * scale)
    envelope.gain.exponentialRampToValueAtTime(SILENCE, end)

    oscillator.connect(envelope).connect(voice)
    oscillator.start(start)
    oscillator.stop(end)
    oscillator.onended = () => {
      remaining -= 1
      if (remaining > 0) return
      voice.disconnect()
      if (playing === voice) playing = null
    }
  }
}

/**
 * Browsers only allow audio after a click. This runs before the click reaches the game,
 * so the first button pressed can already be heard.
 */
export function unlockSoundOnClick() {
  window.addEventListener(
    'click',
    () => {
      interacted = true
      if (!on) return
      try {
        wake()?.catch(() => {})
      } catch {
        // No audio on this device.
      }
    },
    { capture: true },
  )
}
