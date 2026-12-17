import type { Change, Series } from './types'

/** maxYear 이하에서 값이 있는 가장 최근 연도 (추계·미래 연도 제외) */
export function latestYear(s: Series, maxYear: number): number | null {
  let best: number | null = null
  for (const k of Object.keys(s)) {
    const y = Number(k)
    if (Number.isFinite(y) && y <= maxYear && (best === null || y > best)) best = y
  }
  return best
}

/** 첫 연도 (없으면 null) */
export function firstYear(s: Series): number | null {
  const ys = Object.keys(s).map(Number).filter(Number.isFinite)
  return ys.length ? Math.min(...ys) : null
}

export function valueAt(s: Series, year: number): number | null {
  const v = s[String(year)]
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

/** 그때 → 지금 변화. 5% 안쪽이면 same */
export function compare(then: number, now: number): Change {
  if (then === 0) return { ratio: Infinity, diffPct: Infinity, kind: now > 0 ? 'up' : 'same' }
  const ratio = now / then
  const diffPct = (ratio - 1) * 100
  const kind = ratio >= 1.05 ? 'up' : ratio > 0.95 ? 'same' : 'down'
  return { ratio, diffPct, kind }
}
