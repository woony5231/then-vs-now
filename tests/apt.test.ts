import { describe, expect, it } from 'vitest'
import type { Card } from '../src/lib/cards'
import { compare } from '../src/lib/compare'
import { APT_REF, aptRace, aptView, incomeYears } from '../src/lib/apt'
import type { SeriesBundle } from '../src/lib/types'

const src = { name: 't', url: 'https://example.com' }
const ser = (from: number, vals: number[]) => Object.fromEntries(vals.map((v, i) => [String(from + i), v]))
function card(id: Card['id'], thenYear: number, values: number[]): Card {
  return { id, label: id, color: '#fff', kind: 'spark', group: 'money', thenYear, nowYear: thenYear + values.length - 1,
    years: values.map((_, i) => thenYear + i), values, change: compare(values[0], values[values.length - 1]), source: src, estimate: false }
}
const bundle: SeriesBundle = {
  apt: { series: ser(1986, Array.from({ length: 40 }, (_, i) => 10 + i * 2.5)), source: src },
  aptDec: { series: { [APT_REF.year]: 100 }, source: src },
  aptAll: { series: ser(1986, Array.from({ length: 40 }, (_, i) => 20 + i)), source: src },
}

describe('aptView', () => {
  it('서울은 기준 가격으로 원 단위 추정', () => {
    const v = aptView(bundle, 'seoul', 1990, 2025)!
    expect(v.start).toBe(1990)
    expect(v.priced).toBe(true)
    expect(v.values[v.values.length - 1]).toBeCloseTo(APT_REF.price * (107.5 / 100))
    expect(v.ratio).toBeCloseTo(107.5 / 20)
  })
  it('전국은 그해 1억 기준, 자료 전 해는 1986년부터', () => {
    const v = aptView(bundle, 'all', 1970, 2025)!
    expect(v.start).toBe(1986)
    expect(v.lateStart).toBe(true)
    expect(v.priced).toBe(false)
    expect(v.values[0]).toBe(100_000_000)
  })
  it('자료가 없으면 null', () => {
    expect(aptView({}, 'seoul', 1990, 2025)).toBeNull()
  })
})

describe('incomeYears·aptRace', () => {
  const v = aptView(bundle, 'seoul', 1990, 2025)!
  const gni = card('gni', 1990, Array.from({ length: 36 }, (_, i) => 500 + i * 100))
  it('국민소득으로 몇 년', () => {
    const y = incomeYears(v, gni)!
    expect(y.before).toBeCloseTo(v.values[0] / 5_000_000)
    expect(y.now).toBeCloseTo(v.values[v.values.length - 1] / 40_000_000)
  })
  it('많이 오른 순서', () => {
    const rows = aptRace(v, [gni, card('jjajang', 1990, [1000, 7500])])
    expect(rows.map((r) => r.id)).toEqual(['gni', 'jjajang', 'apt'])
  })
})
