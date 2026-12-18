import { useCallback, useEffect, useRef, useState } from 'react'
import { ease } from '../lib/playback'

/** from → to 연도를 ms 동안 흘려보낸다. 동작 줄이기면 바로 끝 */
export function usePlayback(from: number, to: number, reduced: boolean, ms = 4500) {
  const [progress, setProgress] = useState(reduced ? 1 : 0)
  const [run, setRun] = useState(0)
  const raf = useRef(0)

  useEffect(() => {
    cancelAnimationFrame(raf.current)
    if (reduced || to <= from) {
      setProgress(1)
      return
    }
    setProgress(0)
    const t0 = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms)
      setProgress(p)
      if (p < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [from, to, reduced, ms, run])

  const eased = ease(progress)
  return {
    progress: eased,
    year: Math.round(from + (to - from) * eased),
    /** 소수 연도: 그래프를 해마다 끊지 않고 부드럽게 움직이는 데 쓴다 */
    yearF: from + (to - from) * eased,
    done: progress >= 1,
    replay: useCallback(() => setRun((n) => n + 1), []),
  }
}
