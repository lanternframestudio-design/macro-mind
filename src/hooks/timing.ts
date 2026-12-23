import { useEffect, useEffectEvent, useRef, useState } from 'react'

/** Whole seconds left. Runs against a deadline, so a throttled tab cannot stretch it. */
export function useCountdown(seconds: number, paused: boolean, onExpire: () => void): number {
  const [left, setLeft] = useState(seconds)
  const remaining = useRef(seconds * 1000)
  const expire = useEffectEvent(onExpire)

  useEffect(() => {
    if (paused) return
    const deadline = performance.now() + remaining.current
    const timer = setInterval(() => {
      const ms = deadline - performance.now()
      setLeft(Math.max(0, Math.ceil(ms / 1000)))
      if (ms <= 0) {
        clearInterval(timer)
        expire()
      }
    }, 100)
    return () => {
      clearInterval(timer)
      remaining.current = deadline - performance.now()
    }
  }, [paused])

  return left
}

/**
 * Fires once per `key` after `duration` ms at rate 1. Changing the rate keeps the
 * progress made so far, and a rate of 0 pauses.
 */
export function useRatedTimeout(key: unknown, duration: number, rate: number, onDone: () => void) {
  const remaining = useRef(duration)
  const done = useEffectEvent(onDone)

  useEffect(() => {
    remaining.current = duration
  }, [key, duration])

  useEffect(() => {
    if (rate === 0) return
    const started = performance.now()
    const timer = setTimeout(() => done(), Math.max(0, remaining.current) / rate)
    return () => {
      clearTimeout(timer)
      remaining.current -= (performance.now() - started) * rate
    }
  }, [key, duration, rate])
}

export function prefersReducedMotion(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Counts from 0 up to `target` with an ease-out, once per target. */
export function useCountUp(target: number, duration: number): number {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0))

  useEffect(() => {
    if (prefersReducedMotion()) return
    const started = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const progress = Math.min(1, Math.max(0, now - started) / duration)
      setValue(Math.round(target * (1 - (1 - progress) ** 3)))
      if (progress < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [target, duration])

  return value
}
