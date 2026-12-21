import { compare, firstYear, latestYear, valueAt } from './compare'
import type { CardId, Change, SeriesBundle, Source } from './types'

export type CardKind = 'spark' | 'pictogram' | 'gauge'

export type Group = 'money' | 'people' | 'life'

export const GROUPS: { id: Group; label: string }[] = [
  { id: 'money', label: '돈' },
  { id: 'people', label: '사람' },
  { id: 'life', label: '생활' },
]

/** base: 첫해 값을 이 금액으로 맞춰 "그해 N원이면 지금은"으로 보여준다 (지수 카드) */
type Def = { id: CardId; label: string; color: string; kind: CardKind; group: Group; gauge?: [number, number]; base?: number }

/** 화면에 나오는 순서: 돈 → 사람 → 생활 */
export const CARD_DEFS: Def[] = [
  { id: 'jjajang', label: '짜장면 한 그릇', color: '#f4a261', kind: 'spark', group: 'money' },
  { id: 'ramen', label: '라면 한 봉지 (신라면 기준)', color: '#f4a261', kind: 'spark', group: 'money' },
  { id: 'soju', label: '소주값 (그해 1천 원이면)', color: '#f4a261', kind: 'spark', group: 'money', base: 1000 },
  { id: 'minWage', label: '최저시급', color: '#e9c46a', kind: 'spark', group: 'money' },
  { id: 'gni', label: '1인당 국민소득 (1년)', color: '#e9c46a', kind: 'spark', group: 'money' },
  { id: 'deposit', label: '1억을 1년 맡기면 이자 (정기예금)', color: '#e9c46a', kind: 'spark', group: 'money' },
  { id: 'apt', label: '서울 아파트값 (그해 1억이면)', color: '#e9c46a', kind: 'spark', group: 'money', base: 100_000_000 },
  { id: 'cpi', label: '그해 1만 원은 지금', color: '#e9c46a', kind: 'spark', group: 'money', base: 10000 },
  { id: 'usd', label: '1달러는 몇 원', color: '#e9c46a', kind: 'spark', group: 'money' },
  { id: 'births', label: '그해 태어난 아기', color: '#7aa7f7', kind: 'pictogram', group: 'people' },
  { id: 'peers', label: '나와 같은 해 태어난 사람 (지금은)', color: '#7aa7f7', kind: 'pictogram', group: 'people' },
  { id: 'population', label: '총인구', color: '#7aa7f7', kind: 'spark', group: 'people' },
  { id: 'tfr', label: '합계출산율', color: '#7aa7f7', kind: 'pictogram', group: 'people' },
  { id: 'marriages', label: '혼인 건수', color: '#f78fb3', kind: 'pictogram', group: 'people' },
  { id: 'divorces', label: '이혼 건수', color: '#f78fb3', kind: 'spark', group: 'people' },
  { id: 'firstMarriage', label: '첫 결혼 나이 (남·여)', color: '#f78fb3', kind: 'gauge', group: 'people', gauge: [20, 40] },
  { id: 'lifeExp', label: '기대수명', color: '#4fd1c5', kind: 'gauge', group: 'people', gauge: [55, 90] },
  { id: 'elderly', label: '65세 이상 비율', color: '#4fd1c5', kind: 'spark', group: 'people' },
  { id: 'bus', label: '시내버스 요금', color: '#b39dff', kind: 'spark', group: 'life' },
  { id: 'movie', label: '영화 관람료', color: '#b39dff', kind: 'spark', group: 'life' },
  { id: 'cars', label: '자동차 등록 대수', color: '#b39dff', kind: 'spark', group: 'life' },
]

export type Card = {
  id: CardId
  label: string
  color: string
  kind: CardKind
  group: Group
  gauge?: [number, number]
  thenYear: number
  nowYear: number
  /** thenYear..nowYear 연도별 값 (빈 해는 앞 값으로 채움) */
  years: number[]
  values: number[]
  /** 첫 결혼 나이의 여자 값 */
  values2?: number[]
  change: Change
  source: Source
  estimate: boolean
  /** 태어난 해 자료가 없어 더 뒤 해(thenYear)부터 비교하는 카드 */
  lateStart?: boolean
}

export type Missing = { id: CardId; label: string; group: Group; from: number | null }

/** 지수 카드는 "그해 base원"이 몇 원이 됐는지로 바꾼다 */
function rebase(values: number[], base: number): number[] {
  const first = values[0]
  return values.map((v) => (v / first) * base)
}

function window(series: Record<string, number>, from: number, to: number): number[] {
  const out: number[] = []
  let last = valueAt(series, from) ?? 0
  for (let y = from; y <= to; y++) {
    const v = valueAt(series, y)
    if (v !== null) last = v
    out.push(last)
  }
  return out
}

export function buildCards(bundle: SeriesBundle, thenYear: number, maxYear: number): { cards: Card[]; missing: Missing[] } {
  const cards: Card[] = []
  const missing: Missing[] = []
  for (const d of CARD_DEFS) {
    const entry = bundle[d.id]
    if (!entry) {
      missing.push({ id: d.id, label: d.label, group: d.group, from: null })
      continue
    }
    if (d.id === 'peers') {
      const card = peersCard(d, bundle, thenYear)
      if (card) cards.push(card)
      else missing.push({ id: d.id, label: d.label, group: d.group, from: firstYear(bundle.births?.series ?? {}) })
      continue
    }
    const s = entry.series
    const nowYear = latestYear(s, maxYear)
    // 그해 자료가 없고 자료가 더 뒤에 시작하면, 자료가 있는 첫 해부터 비교한다 (예: 1950년생 → 1970년부터)
    const first = firstYear(s)
    const start = valueAt(s, thenYear) === null && first !== null && first > thenYear ? first : thenYear
    if (valueAt(s, start) === null || nowYear === null || nowYear < start) {
      missing.push({ id: d.id, label: d.label, group: d.group, from: first })
      continue
    }
    let values = window(s, start, nowYear)
    if (d.base) values = rebase(values, d.base)
    const years = values.map((_, i) => start + i)
    const w = d.id === 'firstMarriage' ? bundle.firstMarriageW : undefined
    const values2 = w ? window(w.series, start, nowYear) : undefined
    const change = compare(values[0], values[values.length - 1])
    // 아이콘 그림은 "줄어든 것"에만 어울린다. 늘었으면 꺾은선으로
    const kind: CardKind = d.kind === 'pictogram' && change.kind === 'up' ? 'spark' : d.kind
    cards.push({
      id: d.id, label: d.label, color: d.color, kind, group: d.group, gauge: d.gauge,
      thenYear: start, nowYear, years, values, values2, change,
      source: entry.source, estimate: entry.estimate ?? false, lateStart: start !== thenYear,
    })
  }
  return { cards, missing }
}

/**
 * 동갑 카드: 그해 출생아 수 → 지금 같은 나이 주민등록인구.
 * 해마다 값이 있는 자료가 아니라서 두 값 사이를 고르게 이어 재생에 맞춘다.
 * 차이에는 사망뿐 아니라 이민·귀화도 섞여 있다.
 */
function peersCard(d: Def, bundle: SeriesBundle, thenYear: number): Card | null {
  const peers = bundle.peers
  const born = bundle.births ? valueAt(bundle.births.series, thenYear) : null
  const now = peers ? valueAt(peers.series, thenYear) : null
  const asOf = peers?.asOf
  if (!peers || born === null || now === null || !asOf || asOf <= thenYear) return null
  const n = asOf - thenYear
  const years = Array.from({ length: n + 1 }, (_, i) => thenYear + i)
  const values = years.map((_, i) => born + ((now - born) * i) / n)
  const change = compare(born, now)
  const kind: CardKind = change.kind === 'up' ? 'spark' : 'pictogram'
  return {
    id: d.id, label: d.label, color: d.color, kind, group: d.group,
    thenYear, nowYear: asOf, years, values, change, source: peers.source, estimate: false,
  }
}

/** 재생 진행(0~1)일 때 이 카드가 보여줄 위치(0..values.length-1). 카드의 마지막 해에서 멈춘다 */
export function indexAt(card: Card, year: number): number {
  return Math.max(0, Math.min(card.values.length - 1, year - card.thenYear))
}

/** 재생 중 연도(소수 가능)에 맞춰 카드 값을 부드럽게 잇는다. pos = 값 배열 안의 위치(소수) */
export function valueAtYear(card: Card, year: number): { pos: number; v: number } {
  const last = card.values.length - 1
  const pos = Math.max(0, Math.min(last, year - card.thenYear))
  const i = Math.floor(pos)
  const t = pos - i
  const v = i >= last ? card.values[last] : card.values[i] + (card.values[i + 1] - card.values[i]) * t
  return { pos, v }
}
