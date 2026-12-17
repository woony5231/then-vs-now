import { describe, expect, it } from 'vitest'
import { compare, latestYear, valueAt } from '../src/lib/compare'
import { formatChange, formatValue } from '../src/lib/format'

describe('latestYear', () => {
  it('maxYear 이하 중 가장 큰 연도를 고른다 (추계·미래 연도 제외)', () => {
    expect(latestYear({ '2024': 1, '2025': 2, '2026': 3 }, 2025)).toBe(2025)
  })
  it('자료가 없으면 null', () => {
    expect(latestYear({}, 2025)).toBeNull()
  })
})

describe('valueAt', () => {
  it('없는 연도는 null', () => {
    expect(valueAt({ '1990': 5 }, 1985)).toBeNull()
    expect(valueAt({ '1990': 5 }, 1990)).toBe(5)
  })
})

describe('compare / formatChange', () => {
  it('같으면 same, "올해와 같아요"', () => {
    expect(compare(100, 100).kind).toBe('same')
    expect(formatChange(compare(100, 100))).toBe('비슷해요')
  })
  it('늘어난 값은 배수', () => {
    expect(formatChange(compare(29.555, 116.61))).toBe('3.9배')
    expect(formatChange(compare(111, 2630))).toBe('24배')
  })
  it('줄어든 값은 퍼센트', () => {
    expect(formatChange(compare(655489, 254341))).toBe('61% 줄었어요')
  })
  it('그해가 0이면 배수를 계산하지 않는다', () => {
    expect(compare(0, 5).kind).toBe('up')
    expect(formatChange(compare(0, 5))).toBe('늘었어요')
  })
})

describe('formatValue', () => {
  it('사람 수는 만·천 단위', () => {
    expect(formatValue('births', 655489)).toBe('65만 5천 명')
    expect(formatValue('births', 254341)).toBe('25만 4천 명')
    expect(formatValue('births', 1006645)).toBe('100만 7천 명')
  })
  it('총인구는 만 명', () => {
    expect(formatValue('population', 40805744)).toBe('4,081만 명')
  })
  it('나이·비율·출산율', () => {
    expect(formatValue('lifeExp', 68.9)).toBe('68.9세')
    expect(formatValue('elderly', 4.3)).toBe('4.3%')
    expect(formatValue('tfr', 0.799)).toBe('0.80명')
  })
  it('돈', () => {
    expect(formatValue('minWage', 462.5)).toBe('462.5원')
    expect(formatValue('minWage', 10030)).toBe('10,030원')
    expect(formatValue('usd', 1421.97)).toBe('1,422원')
    expect(formatValue('jjajang', 723)).toBe('약 720원')
  })
  it('자동차는 만 대', () => {
    expect(formatValue('cars', 2630)).toBe('2,630만 대')
  })
  it('혼인은 건', () => {
    expect(formatValue('marriages', 384686)).toBe('38만 5천 건')
  })
})
