import { compare, firstYear, latestYear, valueAt } from './compare'
import type { CardId, Change, SeriesBundle, Source } from './types'

export type CardKind = 'spark' | 'pictogram' | 'gauge'

type Def = { id: CardId; label: string; color: string; kind: CardKind; gauge?: [number, number] }

/** 화면에 나오는 순서: 와닿는 돈 → 사람 → 생활 */
export const CARD_DEFS: Def[] = [
  { id: 'jjajang', label: '짜장면 한 그릇', color: '#f4a261', kind: 'spark' },
  { id: 'minWage', label: '최저시급', color: '#e9c46a', kind: 'spark' },
  { id: 'cpi', label: '그해 1만 원은 지금', color: '#e9c46a', kind: 'spark' },
  { id: 'usd', label: '1달러는 몇 원', color: '#e9c46a', kind: 'spark' },
  { id: 'births', label: '그해 태어난 아기', color: '#7aa7f7', kind: 'pictogram' },
  { id: 'population', label: '총인구', color: '#7aa7f7', kind: 'spark' },
  { id: 'cars', label: '자동차 등록 대수', color: '#b39dff', kind: 'spark' },
  { id: 'lifeExp', label: '기대수명', color: '#4fd1c5', kind: 'gauge', gauge: [55, 90] },
  { id: 'tfr', label: '합계출산율', color: '#7aa7f7', kind: 'pictogram' },
  { id: 'marriages', label: '혼인 건수', color: '#f78fb3', kind: 'pictogram' },
  { id: 'firstMarriage', label: '첫 결혼 나이 (남·여)', color: '#f78fb3', kind: 'gauge', gauge: [20, 40] },
  { id: 'elderly', label: '65세 이상 비율', color: '#4fd1c5', kind: 'spark' },
]

export type Card = {
  id: CardId
  label: string
  color: string
  kind: CardKind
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
}

export type Missing = { id: CardId; label: string; from: number | null }

/** 물가 카드는 "그해 1만 원"이 몇 원이 됐는지로 바꾼다 */
function cpiWon(values: number[]): number[] {
  const base = values[0]
  return values.map((v) => (10000 * v) / base)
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
      missing.push({ id: d.id, label: d.label, from: null })
      continue
    }
    const s = entry.series
    const nowYear = latestYear(s, maxYear)
    if (valueAt(s, thenYear) === null || nowYear === null || nowYear < thenYear) {
      missing.push({ id: d.id, label: d.label, from: firstYear(s) })
      continue
    }
    let values = window(s, thenYear, nowYear)
    if (d.id === 'cpi') values = cpiWon(values)
    const years = values.map((_, i) => thenYear + i)
    const w = d.id === 'firstMarriage' ? bundle.firstMarriageW : undefined
    const values2 = w ? window(w.series, thenYear, nowYear) : undefined
    const change = compare(values[0], values[values.length - 1])
    // 아이콘 그림은 "줄어든 것"에만 어울린다. 늘었으면 꺾은선으로
    const kind: CardKind = d.kind === 'pictogram' && change.kind === 'up' ? 'spark' : d.kind
    cards.push({
      id: d.id, label: d.label, color: d.color, kind, gauge: d.gauge,
      thenYear, nowYear, years, values, values2, change,
      source: entry.source, estimate: entry.estimate ?? false,
    })
  }
  return { cards, missing }
}

/** 재생 진행(0~1)일 때 이 카드가 보여줄 위치(0..values.length-1). 카드의 마지막 해에서 멈춘다 */
export function indexAt(card: Card, year: number): number {
  return Math.max(0, Math.min(card.values.length - 1, year - card.thenYear))
}
