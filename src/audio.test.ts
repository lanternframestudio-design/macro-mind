import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { SOUNDS, type SoundName } from './audio.ts'

const NAMES = Object.keys(SOUNDS) as SoundName[]

/** Just enough of the Web Audio API to count what would be heard. */
function fakeBrowser({ stored = null as string | null, broken = false, reduced = false } = {}) {
  const log = { contexts: 0, starts: [] as number[], lengths: [] as number[], saved: [] as string[][] }
  let click = () => {}
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} })
  const node = () => ({ gain: param(), frequency: param(), connect: (to: unknown) => to, disconnect() {} })
  class FakeContext {
    state = 'running'
    currentTime = 0
    destination = {}
    constructor() {
      log.contexts++
      if (broken) throw new Error('no audio device')
    }
    createGain = node
    createOscillator = () => ({
      ...node(),
      start: (at: number) => log.starts.push(at),
      stop: (at: number) => log.lengths.push(at),
    })
  }
  vi.stubGlobal('AudioContext', FakeContext)
  vi.stubGlobal('matchMedia', () => ({ matches: reduced }))
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (...entry: string[]) => log.saved.push(entry),
  })
  vi.stubGlobal('window', { addEventListener: (_: string, run: () => void) => (click = run) })
  return { log, click: () => click() }
}

async function load() {
  vi.resetModules()
  const audio = await import('./audio.ts')
  audio.unlockSoundOnClick()
  return audio
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('keeps every sound short and within range', () => {
  for (const name of NAMES) {
    for (const { at = 0, length, peak, attack = 0 } of SOUNDS[name]) {
      expect(at + length, name).toBeLessThan(1)
      expect(attack, name).toBeLessThan(length)
      expect(peak, name).toBeLessThanOrEqual(1)
    }
  }
})

it('stays silent until the first click, then uses one audio context', async () => {
  const { log, click } = fakeBrowser()
  const { playSound } = await load()
  playSound('select')
  expect(log.contexts).toBe(0)
  click()
  for (const name of NAMES) playSound(name)
  expect(log.contexts).toBe(1)
  expect(log.starts).toHaveLength(NAMES.flatMap((name) => SOUNDS[name]).length)
})

it('ignores the same sound again within 50 ms', async () => {
  const { log, click } = fakeBrowser()
  const { playSound } = await load()
  click()
  playSound('select')
  vi.advanceTimersByTime(40)
  playSound('select')
  expect(log.starts).toHaveLength(1)
  vi.advanceTimersByTime(20)
  playSound('select')
  expect(log.starts).toHaveLength(2)
})

it('remembers the toggle under its own key', async () => {
  const { log, click } = fakeBrowser({ stored: 'off' })
  const { isSoundOn, playSound, setSoundOn } = await load()
  expect(isSoundOn()).toBe(false)
  click()
  playSound('select')
  expect(log.contexts).toBe(0)
  setSoundOn(true)
  playSound('select')
  expect(log.starts).toHaveLength(1)
  expect(log.saved).toEqual([['macroMind.sound', 'on']])
})

it('plays shorter and fewer sounds with reduced motion', async () => {
  const { log, click } = fakeBrowser({ reduced: true })
  const { playSound } = await load()
  click()
  playSound('clash')
  expect(log.starts).toHaveLength(0)
  playSound('draw')
  expect(log.lengths[0]).toBeCloseTo(SOUNDS.draw[0].length / 2)
})

it('never throws when audio is broken', async () => {
  const { click } = fakeBrowser({ broken: true })
  const { playSound, setSoundOn } = await load()
  expect(() => {
    click()
    playSound('select')
    setSoundOn(false)
    setSoundOn(true)
  }).not.toThrow()
})
