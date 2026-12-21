import { describe, expect, it } from 'vitest'
import type { Card } from '../src/lib/cards'
import { compare } from '../src/lib/compare'
import { buildQuiz, lifeMilestones } from '../src/lib/extras'
import { formatValue } from '../src/lib/format'

const src = { name: 't', url: 'https://example.com' }
function card(id: Card['id'], thenYear: number, values: number[], lateStart = false): Card {
  return {
    id, label: id, color: '#fff', kind: 'spark', group: 'money', thenYear, nowYear: thenYear + values.length - 1,
    years: values.map((_, i) => thenYear + i), values, change: compare(values[0], values[values.length - 1]),
    source: src, estimate: false, lateStart,
  }
}

describe('formatValue gni', () => {
  it('1만 원보다 작은 국민소득은 원 단위로', () => {
    expect(formatValue('gni', 0.53)).toBe('약 5,300원')
    expect(formatValue('gni', 1.4)).toBe('1.4만 원')
    expect(formatValue('gni', 5257)).toBe('5,257만 원')
  })
})

describe('lifeMilestones', () => {
  it('나이마다 값을 보여주고 마지막은 지금', () => {
    const c = card('jjajang', 1990, Array.from({ length: 36 }, (_, i) => 1000 + i * 100))
    const m = lifeMilestones(c, 1990)
    expect(m.map((x) => x.label)).toEqual(['태어난 해', '초등학교 입학', '스무 살', '서른 살', '지금'])
    expect(m[1].year).toBe(1998)
    expect(m[4].year).toBe(2025)
  })
  it('카드 자료가 시작하기 전 나이는 뺀다', () => {
    const c = card('jjajang', 1975, Array.from({ length: 51 }, () => 1000), true)
    expect(lifeMilestones(c, 1955)[0].label).toBe('스무 살')
  })
})

describe('buildQuiz', () => {
  it('정답 하나와 틀린 보기 둘', () => {
    const q = buildQuiz([card('jjajang', 1990, [1280, 7500])], 1990)!
    expect(q.options).toHaveLength(3)
    expect(new Set(q.options).size).toBe(3)
    expect(q.options[q.answer]).toBe('약 1,280원')
    expect(q.question).toBe('1990년 짜장면 한 그릇은 얼마였을까요?')
  })
  it('태어난 해보다 뒤에 시작하는 카드로는 내지 않는다', () => {
    expect(buildQuiz([card('jjajang', 1975, [160, 7500], true)], 1955)).toBeNull()
  })
})
