import { buildCards, type Card } from './cards'
import { formatCardChange, formatChange, formatValue } from './format'
import type { SeriesBundle } from './types'

// ── 첫 화면 예시 ──────────────────────────────────────────
export type Teaser = { year: number; parts: string[] }

const SHORT: Record<string, string> = { jjajang: '짜장면', minWage: '최저시급', births: '출생아' }

/** 표본 연도마다 "짜장면 5.9배 · 최저시급 15배" 같은 예시를 만든다 */
export function buildTeasers(bundle: SeriesBundle, maxYear: number, years = [1980, 1990, 2000]): Teaser[] {
  return years.flatMap((y) => {
    if (y > maxYear) return []
    const { cards } = buildCards(bundle, y, maxYear)
    const parts = Object.keys(SHORT)
      .map((id) => cards.find((c) => c.id === id && !c.lateStart))
      .filter((c): c is Card => !!c)
      .map((c) => `${SHORT[c.id]} ${formatChange(c.change)}`)
    return parts.length ? [{ year: y, parts }] : []
  })
}

// ── 내 인생 물가 타임라인 ─────────────────────────────────
export type Milestone = { label: string; year: number; age: number; value: number; text: string }

const STEPS: [number, string][] = [
  [0, '태어난 해'], [8, '초등학교 입학'], [20, '스무 살'], [30, '서른 살'], [40, '마흔 살'], [50, '쉰 살'], [60, '환갑'],
]

/** 태어난 해 기준 나이마다 그 카드 값. 마지막은 '지금'. 카드 자료가 있는 해만 */
export function lifeMilestones(card: Card, birthYear: number): Milestone[] {
  const at = (year: number) => card.values[year - card.thenYear]
  const out: Milestone[] = STEPS.map(([age, label]) => ({ age, label, year: birthYear + age }))
    .filter((m) => m.year >= card.thenYear && m.year <= card.nowYear)
    .map((m) => ({ ...m, value: at(m.year), text: formatValue(card.id, at(m.year)) }))
  const last = out[out.length - 1]
  if (!last || last.year < card.nowYear) {
    const v = at(card.nowYear)
    out.push({ label: '지금', year: card.nowYear, age: card.nowYear - birthYear, value: v, text: formatValue(card.id, v) })
  } else {
    last.label = `${last.label} · 지금`
  }
  return out
}

// ── 맞혀 보기 퀴즈 ────────────────────────────────────────
export type Quiz = { question: string; options: string[]; answer: number; reveal: string }

const Q: Record<string, string> = { jjajang: '짜장면 한 그릇은', bus: '시내버스 요금은', minWage: '최저시급은' }

/** 태어난 해 값 하나 + 틀린 보기 둘. 보기 순서는 연도로 정해서 새로고침해도 같다 */
export function buildQuiz(cards: Card[], birthYear: number): Quiz | null {
  const c = Object.keys(Q).map((id) => cards.find((x) => x.id === id && !x.lateStart)).find((x): x is Card => !!x)
  if (!c) return null
  const fmt = (v: number) => formatValue(c.id, v)
  const v = c.values[0]
  let wrong = [fmt(v * 0.5), fmt(v * 1.8)]
  if (new Set([fmt(v), ...wrong]).size < 3) wrong = [fmt(v * 0.3), fmt(v * 2.5)]
  const pool = [fmt(v), ...wrong]
  const shift = birthYear % 3
  const options = pool.map((_, i) => pool[(i + shift) % 3])
  return {
    question: `${birthYear}년 ${Q[c.id]} 얼마였을까요?`,
    options,
    answer: options.indexOf(fmt(v)),
    reveal: `${birthYear}년에는 ${fmt(v)}, 지금은 ${fmt(c.values[c.values.length - 1])}이에요.`,
  }
}

// ── 월급 환산 ─────────────────────────────────────────────
export type Salary = {
  /** 지금 월급이 태어난 해 돈으로 얼마인지 (원) */
  thenMoney: number | null
  /** 지금 짜장면값으로 몇 그릇 */
  bowlsNow: number | null
  /** 태어난 해 짜장면값으로 몇 그릇 */
  bowlsThen: number | null
  /** 지금 최저시급으로 몇 시간 일한 돈인지 */
  hours: number | null
}

const lastOf = (c: Card) => c.values[c.values.length - 1]

/** 월급(만 원)을 그해·지금 물가로 바꿔 본다. 태어난 해 자료가 없는 카드는 '그해' 계산에 쓰지 않는다 */
export function salaryView(cards: Card[], man: number): Salary {
  const won = man * 10000
  const by = (id: string) => cards.find((c) => c.id === id)
  const cpi = by('cpi')
  const jj = by('jjajang')
  const mw = by('minWage')
  return {
    thenMoney: cpi && !cpi.lateStart ? (won * cpi.values[0]) / lastOf(cpi) : null,
    bowlsNow: jj ? Math.floor(won / lastOf(jj)) : null,
    bowlsThen: jj && !jj.lateStart ? Math.floor(won / jj.values[0]) : null,
    hours: mw ? won / lastOf(mw) : null,
  }
}

// ── 친구와 비교 ───────────────────────────────────────────
export type FriendRow = { id: string; label: string; mine: string; theirs: string; mineScore: number; theirsScore: number; color: string }

const score = (c: Card) => (Number.isFinite(c.change.ratio) && c.change.ratio > 0 ? Math.abs(Math.log(c.change.ratio)) : 0)

/** 두 사람 모두 그해 자료가 있는 카드만 나란히 놓는다. 차이가 큰 순서 */
export function friendRows(mine: Card[], theirs: Card[]): FriendRow[] {
  return mine
    .filter((c) => !c.lateStart)
    .flatMap((a) => {
      const b = theirs.find((x) => x.id === a.id && !x.lateStart)
      if (!b) return []
      const fmt = (c: Card) => formatCardChange(c.id, c.values[0], lastOf(c), c.change)
      return [{ id: a.id, label: a.label.replace(/ \(.*\)$/, ''), mine: fmt(a), theirs: fmt(b), mineScore: score(a), theirsScore: score(b), color: a.color }]
    })
    .sort((x, y) => Math.abs(y.mineScore - y.theirsScore) - Math.abs(x.mineScore - x.theirsScore))
}
