import { describe, expect, it } from 'vitest'
import { buildCards, indexAt } from '../src/lib/cards'
import { ease, yearAt } from '../src/lib/playback'
import type { SeriesBundle } from '../src/lib/types'

const src = { name: 't', url: 'https://x' }
const bundle: SeriesBundle = {
  births: { series: { '1985': 655489, '2025': 254341 }, source: src },
  cpi: { series: { '1985': 29.555, '2025': 116.61 }, source: src },
  marriages: { series: { '1970': 295137, '1985': 384686, '2025': 240326 }, source: src },
  firstMarriage: { series: { '1990': 27.79, '2025': 33.85 }, source: src },
  firstMarriageW: { series: { '1990': 24.78, '2025': 31.62 }, source: src },
  cars: { series: { '1985': 111, '2024': 2630 }, source: src },
  jjajang: { series: { '1985': 723, '2025': 7500 }, source: src, estimate: true },
}

describe('buildCards', () => {
  it('자료가 있는 카드만 만들고, 없는 카드는 시작 연도와 함께 알린다', () => {
    const { cards, missing } = buildCards(bundle, 1985, 2025)
    expect(cards.map((c) => c.id)).toEqual(['jjajang', 'cpi', 'births', 'cars', 'marriages'])
    expect(missing.find((m) => m.id === 'firstMarriage')?.from).toBe(1990)
    expect(missing.find((m) => m.id === 'usd')?.from).toBeNull()
  })
  it('빈 해는 앞 값으로 채운다', () => {
    const births = buildCards(bundle, 1985, 2025).cards.find((c) => c.id === 'births')!
    expect(births.values.length).toBe(41)
    expect(births.values[10]).toBe(655489)
    expect(births.values[40]).toBe(254341)
  })
  it('물가 카드는 그해 1만 원이 지금 몇 원인지로 바뀐다', () => {
    const cpi = buildCards(bundle, 1985, 2025).cards.find((c) => c.id === 'cpi')!
    expect(cpi.values[0]).toBe(10000)
    expect(Math.round(cpi.values[40])).toBe(39455)
  })
  it('자동차는 마지막 자료 연도(2024)가 지금', () => {
    const cars = buildCards(bundle, 1985, 2025).cards.find((c) => c.id === 'cars')!
    expect(cars.nowYear).toBe(2024)
    expect(indexAt(cars, 2025)).toBe(cars.values.length - 1)
  })
  it('줄어든 출생아는 아이콘 그림, 늘어난 혼인(1970→2025는 줄어듦)도 확인', () => {
    const { cards } = buildCards(bundle, 1985, 2025)
    expect(cards.find((c) => c.id === 'births')!.kind).toBe('pictogram')
  })
  it('첫 결혼 나이는 남녀를 함께 담는다', () => {
    const fm = buildCards(bundle, 1990, 2025).cards.find((c) => c.id === 'firstMarriage')!
    expect(fm.values[0]).toBe(27.79)
    expect(fm.values2?.[0]).toBe(24.78)
  })
})

describe('playback', () => {
  it('처음과 끝은 0과 1', () => {
    expect(ease(0)).toBe(0)
    expect(ease(1)).toBe(1)
    expect(ease(2)).toBe(1)
  })
  it('연도는 반올림한 정수', () => {
    expect(yearAt(1985, 2025, 0)).toBe(1985)
    expect(yearAt(1985, 2025, 0.5)).toBe(2005)
    expect(yearAt(1985, 2025, 1)).toBe(2025)
  })
})
