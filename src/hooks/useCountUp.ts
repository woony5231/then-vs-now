import { useEffect, useRef, useState } from 'react'

/** 숫자가 0.8초 동안 촤르륵 올라간다. 동작 줄이기면 바로 목표값 */
export function useCountUp(target: number, reduced: boolean, ms = 800): number {
  // 처음 나타날 때는 0부터 올라간다
  const [v, setV] = useState(reduced ? target : 0)
  const from = useRef(reduced ? target : 0)
  useEffect(() => {
    if (reduced) {
      from.current = target
      setV(target)
      return
    }
    const start = from.current
    const t0 = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms)
      const e = 1 - Math.pow(1 - p, 3)
      const now = start + (target - start) * e
      from.current = now
      setV(now)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, reduced, ms])
  return v
}
