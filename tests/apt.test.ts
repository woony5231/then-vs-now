import { describe, expect, it } from 'vitest'
import type { Card } from '../src/lib/cards'
import { compare } from '../src/lib/compare'
import { APT_REF, aptRace, aptView, incomeYears, regionBars, rentView, type RegionData } from '../src/lib/apt'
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

describe('구·시별', () => {
  const data: RegionData = {
    source: src, updated: '2026-12-21',
    totals: { 서울: ser(2006, Array.from({ length: 20 }, (_, i) => 500_000_000 + i * 40_000_000)), 경기: ser(2006, Array.from({ length: 20 }, () => 400_000_000)) },
    regions: [{ id: '11680', sido: '서울', name: '강남구', series: ser(2006, Array.from({ length: 20 }, (_, i) => 1_000_000_000 + i * 100_000_000)) }],
  }
  it('2006년 전은 서울 지수로 이어 붙인다', () => {
    const v = aptView(bundle, '11680', 1990, 2025, data)!
    expect(v.label).toBe('서울 강남구')
    expect(v.firstReal).toBe(2006)
    expect(v.start).toBe(1990)
    // 1990 = 2006 값 × 지수(1990)/지수(2006)
    expect(v.values[0]).toBeCloseTo((1_000_000_000 * 20) / 60)
  })
  it('경기 전체는 전국 지수로 잇는다', () => {
    const v = aptView(bundle, 'gg', 2000, 2025, data)!
    expect(v.values[0]).toBeCloseTo((400_000_000 * 34) / 40)
  })
  it('거래가 적어 빠진 해는 앞뒤로 채운다', () => {
    const gap: RegionData = { ...data, regions: [{ id: 'x', sido: '경기', name: '과천시', series: { 2006: 100, 2008: 300, 2025: 500 } }] }
    const v = aptView(bundle, 'x', 2006, 2025, gap)!
    expect(v.years.slice(0, 3)).toEqual([2006, 2007, 2008])
    expect(v.values[1]).toBe(200)
  })
  it('우리 구 vs 서울 vs 경기', () => {
    expect(regionBars(data, '11680').map((r) => r.label)).toEqual(['강남구', '서울 전체', '경기 전체'])
    expect(regionBars(null, '11680')).toEqual([])
  })
})

describe('rentView', () => {
  const d: RegionData = {
    source: { name: 's', url: 'https://x' },
    updated: '2026-12-22',
    totals: { 서울: { 2011: 500, 2025: 1000 } },
    rentTotals: { 서울: { 2011: 250, 2025: 600 } },
    regions: [{ id: '11680', sido: '서울', name: '강남구', series: { 2011: 1000, 2025: 2000 }, rent: { 2011: 600, 2025: 1000 } }],
  }
  it('구: 처음 해 → 최근 해, 전세가율', () => {
    expect(rentView(d, '11680', 2025)).toEqual({ label: '강남구', firstYear: 2011, first: 600, year: 2025, now: 1000, sale: 2000, pct: 50, firstPct: 60 })
  })
  it('서울 전체, 전세 자료가 없으면 null', () => {
    expect(rentView(d, 'seoul', 2025)?.pct).toBe(60)
    expect(rentView(d, 'all', 2025)).toBeNull()
    expect(rentView({ ...d, rentTotals: undefined }, '11680', 2025)).toBeNull()
  })
})
