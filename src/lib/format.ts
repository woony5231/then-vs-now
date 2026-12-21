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

/** 1억 → '1억 원', 7억 3천만 → '약 7억 3천만 원' */
function eok(v: number): string {
  const r = Math.round(v / 10_000_000) * 10_000_000
  const e = Math.floor(r / 100_000_000)
  const c = Math.round((r % 100_000_000) / 10_000_000)
  const head = e && c ? `${e.toLocaleString('ko-KR')}억 ${c}천만` : e ? `${e.toLocaleString('ko-KR')}억` : `${c}천만`
  return `${r === v ? '' : '약 '}${head} 원`
}

export function formatValue(id: string, v: number): string {
  switch (id) {
    case 'births':
    case 'peers': return `${manCheon(v)} 명`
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
    case 'ramen':
    case 'bus':
    case 'soju': return `약 ${n0(Math.round(v / 10) * 10)}원`
    case 'movie': return `약 ${n0(Math.round(v / 100) * 100)}원`
    case 'divorces': return `${manCheon(v)} 건`
    // 1만 원보다 작은 옛날 값은 원 단위로 (예: 1955년 약 5,300원)
    case 'gni': return v < 1 ? `약 ${n0(Math.round(v * 100) * 100)}원` : v < 10 ? `${v.toFixed(1)}만 원` : `${n0(v)}만 원`
    case 'deposit': return `${n0(Math.round(v * 100))}만 원`
    case 'apt': return eok(v)
    default: return n0(v)
  }
}

export function formatChange(c: Change): string {
  if (!Number.isFinite(c.ratio)) return c.kind === 'up' ? '늘었어요' : '비슷해요'
  if (c.kind === 'same') return '비슷해요'
  if (c.kind === 'up') return c.ratio >= 10 ? `${Math.round(c.ratio)}배` : `${c.ratio.toFixed(1)}배`
  return `${Math.round((1 - c.ratio) * 100)}% 줄었어요`
}

/** 나이 카드: "1.2배" 대신 몇 살 늘었는지 */
const AGE_IDS = new Set(['lifeExp', 'firstMarriage'])

export function formatCardChange(id: string, then: number, now: number, c: Change): string {
  if (!AGE_IDS.has(id)) return formatChange(c)
  const d = now - then
  if (Math.abs(d) < 0.05) return '비슷해요'
  return `${d > 0 ? '+' : '-'}${Math.abs(d).toFixed(1)}세`
}
