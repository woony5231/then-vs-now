import { describe, expect, it } from 'vitest'
import { buildCards } from '../src/lib/cards'
import { buildStory, peoplePerCar, wrapText } from '../src/lib/story'
import type { SeriesBundle } from '../src/lib/types'

const src = { name: 't', url: 'https://x' }
const bundle: SeriesBundle = {
  births: { series: { '1985': 655489, '2025': 254341 }, source: src },
  jjajang: { series: { '1985': 723, '2025': 7500 }, source: src, estimate: true },
  cars: { series: { '1985': 111, '2024': 2630 }, source: src },
  population: { series: { '1985': 40805744, '2025': 51820724 }, source: src },
  lifeExp: { series: { '1985': 68.9, '2025': 84.0 }, source: src },
}

describe('buildStory', () => {
  it('1985년생 → 5장, 숫자로 확인된 문장만', () => {
    const { cards } = buildCards(bundle, 1985, 2025)
    const s = buildStory(cards, 1985)
    expect(s).toHaveLength(5)
    expect(s[0].big).toBe('1985')
    expect(s[0].body).toContain('65만 5천 명')
    expect(s[1].big).toBe('약 720원')
    expect(s[1].body).toBe('지금은 약 7,500원. 10배가 됐어요.')
    expect(s[2].big).toBe('25만 명')
    expect(s[2].body).toBe('당신 때의 39%예요. 61% 줄었어요.')
    expect(s[3].body).toContain('약 2명에 한 대꼴')
    expect(s[4].body).toBe('당신이 태어날 땐 68.9세였어요. 15.1년이 늘었어요.')
  })
  it('아파트 장면은 짜장면 다음에, 2006년 전 실거래는 추정 표시', () => {
    const { cards } = buildCards(bundle, 1985, 2025)
    const s = buildStory(cards, 1985, { label: '서울 강남구 아파트', from: 3.2e8, to: 2.6e9, ratio: 8.1, lateStart: false, kind: 'deal' })
    expect(s).toHaveLength(6)
    expect(s[2].kicker).toBe('그때 서울 강남구 아파트 (34평)')
    expect(s[2].big).toBe('3.2억')
    expect(s[2].body).toBe('지금은 약 26억. 8.1배가 됐어요. (2006년 전은 추정)')
  })
  it('자료가 없는 카드는 문장에서 빠진다', () => {
    const { cards } = buildCards({ births: bundle.births }, 1985, 2025)
    const s = buildStory(cards, 1985)
    expect(s.map((x) => x.kicker)).toEqual(['1985년생 당신', '지금 한 해에 태어나는 아기'])
  })
})

describe('peoplePerCar', () => {
  it('인구 ÷ 자동차', () => {
    expect(peoplePerCar(51820724, 2630)).toBe(2)
    expect(peoplePerCar(40805744, 111)).toBe(36.8)
  })
})

describe('wrapText', () => {
  const measure = (s: string) => s.length
  it('띄어쓰기 기준으로 줄을 나눈다', () => {
    expect(wrapText('가나 다라 마바', 5, measure)).toEqual(['가나 다라', '마바'])
  })
  it('너무 긴 단어는 글자 단위로 자른다', () => {
    expect(wrapText('가나다라마바사', 3, measure)).toEqual(['가나다', '라마바', '사'])
  })
})
