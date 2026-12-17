import type { Change } from './types'

const n0 = (v: number) => Math.round(v).toLocaleString('ko-KR')

/** 65만 5천 / 100만 7천 / 9천 */
function manCheon(v: number): string {
  const r = Math.round(v / 1000) * 1000
  const man = Math.floor(r / 10000)
  const cheon = Math.round((r % 10000) / 1000)
  if (man === 0) return `${cheon}천`
  return cheon ? `${man.toLocaleString('ko-KR')}만 ${cheon}천` : `${man.toLocaleString('ko-KR')}만`
}

export function formatValue(id: string, v: number): string {
  switch (id) {
    case 'births': return `${manCheon(v)} 명`
    case 'marriages': return `${manCheon(v)} 건`
    case 'population': return `${n0(v / 10000)}만 명`
    case 'lifeExp':
    case 'firstMarriage':
    case 'firstMarriageW': return `${v.toFixed(1)}세`
    case 'tfr': return `${v.toFixed(2)}명`
    case 'elderly': return `${v.toFixed(1)}%`
    case 'minWage': return Number.isInteger(v) ? `${n0(v)}원` : `${v.toFixed(1)}원`
    case 'usd': return `${n0(v)}원`
    case 'jjajang': return `약 ${n0(Math.round(v / 10) * 10)}원`
    case 'cars': return `${n0(v)}만 대`
    case 'cpi': return `${n0(Math.round(v / 100) * 100)}원`
    default: return n0(v)
  }
}

export function formatChange(c: Change): string {
  if (!Number.isFinite(c.ratio)) return c.kind === 'up' ? '늘었어요' : '비슷해요'
  if (c.kind === 'same') return '비슷해요'
  if (c.kind === 'up') return c.ratio >= 10 ? `${Math.round(c.ratio)}배` : `${c.ratio.toFixed(1)}배`
  return `${Math.round((1 - c.ratio) * 100)}% 줄었어요`
}
