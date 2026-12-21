import { describe, expect, it } from 'vitest'
import { buildCards, indexAt } from '../src/lib/cards'
import { formatValue } from '../src/lib/format'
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
  it('자료가 있는 카드만 만들고, 자료가 아예 없는 카드는 알린다', () => {
    const { cards, missing } = buildCards(bundle, 1985, 2025)
    expect(cards.map((c) => c.id)).toEqual(['jjajang', 'cpi', 'births', 'marriages', 'firstMarriage', 'cars'])
    expect(missing.find((m) => m.id === 'usd')?.from).toBeNull()
  })
  it('태어난 해 자료가 없으면 자료가 있는 첫 해부터 비교한다', () => {
    const { cards } = buildCards(bundle, 1985, 2025)
    const fm = cards.find((c) => c.id === 'firstMarriage')!
    expect(fm.thenYear).toBe(1990)
    expect(fm.lateStart).toBe(true)
    expect(cards.find((c) => c.id === 'births')!.lateStart).toBe(false)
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

describe('2차 카드', () => {
  const b2: SeriesBundle = {
    soju: { series: { '1986': 21.801, '2025': 108.48 }, source: src },
    apt: { series: { '1986': 10, '2025': 73 }, source: src },
    gni: { series: { '1986': 216.5, '2025': 5257 }, source: src },
    bus: { series: { '1986': 134, '2025': 1500 }, source: src, estimate: true },
  }
  it('소주는 그해 1천 원, 아파트는 그해 1억 원으로 맞춘다', () => {
    const { cards } = buildCards(b2, 1986, 2025)
    const soju = cards.find((c) => c.id === 'soju')!
    const apt = cards.find((c) => c.id === 'apt')!
    expect(soju.values[0]).toBe(1000)
    expect(apt.values[0]).toBe(100_000_000)
    expect(Math.round(apt.values.at(-1)!)).toBe(730_000_000)
  })
  it('카드마다 묶음(돈·사람·생활)이 붙는다', () => {
    const { cards } = buildCards(b2, 1986, 2025)
    expect(Object.fromEntries(cards.map((c) => [c.id, c.group]))).toEqual({ soju: 'money', gni: 'money', apt: 'money', bus: 'life' })
  })
})

describe('formatValue 2차', () => {
  it('아파트·국민소득·버스·이혼', () => {
    expect(formatValue('apt', 100_000_000)).toBe('1억 원')
    expect(formatValue('apt', 731_234_567)).toBe('약 7억 3천만 원')
    expect(formatValue('apt', 72_000_000)).toBe('약 7천만 원')
    expect(formatValue('gni', 5257)).toBe('5,257만 원')
    expect(formatValue('bus', 1500)).toBe('약 1,500원')
    expect(formatValue('movie', 9869)).toBe('약 9,900원')
    expect(formatValue('divorces', 88130)).toBe('8만 8천 건')
    expect(formatValue('deposit', 7.08)).toBe('708만 원')
    expect(formatValue('deposit', 2.71)).toBe('271만 원')
  })
})

describe('동갑 카드', () => {
  const b3: SeriesBundle = {
    births: { series: { '1985': 655489, '2010': 470171 }, source: src },
    peers: { series: { '1985': 649453, '2010': 473708 }, source: src, asOf: 2025 },
  }
  it('그해 출생아 → 지금 같은 나이 인구, 사이는 고르게 잇는다', () => {
    const peers = buildCards(b3, 1985, 2025).cards.find((c) => c.id === 'peers')!
    expect(peers.kind).toBe('pictogram')
    expect(peers.nowYear).toBe(2025)
    expect(peers.values[0]).toBe(655489)
    expect(peers.values.at(-1)).toBe(649453)
    expect(peers.values).toHaveLength(41)
    expect(peers.change.kind).toBe('same') // 1% 차이
  })
  it('지금이 더 많으면(이민·귀화) 아이콘 대신 꺾은선', () => {
    const peers = buildCards({ ...b3, peers: { ...b3.peers!, series: { '2010': 520000 } } }, 2010, 2025).cards.find((c) => c.id === 'peers')!
    expect(peers.kind).toBe('spark')
  })
  it('출생아 자료가 없는 해는 빠진 카드로', () => {
    const { missing } = buildCards({ ...b3, peers: { ...b3.peers!, series: { '1965': 800000 } } }, 1965, 2025)
    expect(missing.find((m) => m.id === 'peers')?.from).toBe(1985)
  })
})

describe('부드러운 그래프', () => {
  it('재생 중 소수 연도는 두 해 값 사이를 잇는다', async () => {
    const { valueAtYear } = await import('../src/lib/cards')
    const gni: SeriesBundle = { gni: { series: { '1986': 216.5, '2025': 5257 }, source: src } }
    const card = buildCards(gni, 1986, 2025).cards.find((c) => c.id === 'gni')!
    expect(valueAtYear(card, 1986).v).toBe(216.5)
    expect(valueAtYear(card, 1986.5).pos).toBe(0.5)
    expect(valueAtYear(card, 2030).v).toBe(5257) // 끝에서 멈춤
  })
  it('곡선은 점들을 그대로 지나고, 오르기만 하는 값에서 위아래로 튀지 않는다', async () => {
    const { smoothPath } = await import('../src/components/charts/Sparkline')
    const pts: [number, number][] = [[0, 40], [50, 30], [100, 29], [150, 5], [200, 4]]
    const { d, at } = smoothPath(pts)
    expect(d.startsWith('M0.0 40.0 C')).toBe(true)
    expect(at(0)).toEqual([0, 40])
    expect(at(1)[1]).toBeCloseTo(4)
    expect(at(0.25)[1]).toBeCloseTo(30)
    let prev = Infinity
    for (let k = 0; k <= 100; k++) {
      const y = at(k / 100)[1]
      expect(y).toBeLessThanOrEqual(prev + 1e-9) // 계속 올라가는 선(화면 y는 줄어듦)
      prev = y
    }
  })
})

describe('formatCardChange', () => {
  it('나이 카드는 몇 살 늘었는지로 보여준다', async () => {
    const { formatCardChange } = await import('../src/lib/format')
    const { compare } = await import('../src/lib/compare')
    expect(formatCardChange('lifeExp', 71.7, 84.0, compare(71.7, 84.0))).toBe('+12.3세')
    expect(formatCardChange('cars', 339, 2630, compare(339, 2630))).toBe('7.8배')
  })
})
