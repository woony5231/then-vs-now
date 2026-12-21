import type { Card } from './cards'
import type { Series, SeriesBundle } from './types'

export type Region = 'seoul' | 'all'
export const REGIONS: { id: Region; label: string }[] = [
  { id: 'seoul', label: '서울' },
  { id: 'all', label: '전국' },
]

/** 실제 가격 기준점: 이 달의 서울 아파트 평균 매매가. 다른 해는 지수 비율로 거꾸로 계산한다(추정) */
export const APT_REF = {
  year: 2025,
  price: 1_508_100_000,
  source: { name: 'KB부동산 월간 주택가격동향 (2025년 12월 서울 아파트 평균 매매가 15억 810만 원)', url: 'https://kbthink.com/realestate/issue/data-260102.html' },
}

export type AptView = {
  region: Region
  start: number
  now: number
  lateStart: boolean
  ratio: number
  /** 연도별 값. 서울은 추정 가격(원), 전국은 "그해 1억이면"(원) */
  years: number[]
  values: number[]
  /** 서울만: 실제 가격 추정이 되는지 */
  priced: boolean
}

const first = (s: Series) => Math.min(...Object.keys(s).map(Number))

/** 태어난 해부터 지금까지 아파트값. 지수 자료가 늦게 시작하면 그 해부터 */
export function aptView(bundle: SeriesBundle, region: Region, birthYear: number, maxYear: number): AptView | null {
  const s = (region === 'seoul' ? bundle.apt : bundle.aptAll)?.series
  if (!s || Object.keys(s).length === 0) return null
  const now = Math.min(maxYear, Math.max(...Object.keys(s).map(Number)))
  const start = Math.max(birthYear, first(s))
  if (start >= now) return null
  const years: number[] = []
  for (let y = start; y <= now; y++) if (s[y] !== undefined) years.push(y)
  const decRef = bundle.aptDec?.series[APT_REF.year]
  const priced = region === 'seoul' && !!decRef
  const scale = priced ? APT_REF.price / decRef! : 100_000_000 / s[start]
  const values = years.map((y) => s[y] * scale)
  return { region, start, now, lateStart: start !== birthYear, ratio: s[now] / s[start], years, values, priced }
}

/** 소득으로 집을 사려면 몇 년 (한 푼도 안 쓰고 모은다고 칠 때). 연 소득은 원 */
export const yearsToBuy = (price: number, yearlyIncome: number) => (yearlyIncome > 0 ? price / yearlyIncome : null)

/** 1인당 국민소득(만 원/년)으로 그해·지금 "몇 년" */
export function incomeYears(v: AptView, gni: Card | undefined) {
  if (!v.priced || !gni) return null
  const at = (y: number) => gni.values[y - gni.thenYear]
  const g0 = at(v.start)
  const g1 = at(Math.min(v.now, gni.nowYear))
  if (g0 === undefined || g1 === undefined) return null
  return { before: yearsToBuy(v.values[0], g0 * 10000)!, now: yearsToBuy(v.values[v.values.length - 1], g1 * 10000)! }
}

export type RaceRow = { id: string; label: string; ratio: number; color: string }

/** 같은 기간(아파트 시작 해~지금)에 다른 것들은 몇 배 올랐나 */
export function aptRace(v: AptView, cards: Card[]): RaceRow[] {
  const rows: RaceRow[] = [{ id: 'apt', label: `${v.region === 'seoul' ? '서울' : '전국'} 아파트`, ratio: v.ratio, color: '#ff7aa2' }]
  const pick: [string, string][] = [['jjajang', '짜장면'], ['minWage', '최저시급'], ['gni', '국민소득'], ['cpi', '물가 전체']]
  for (const [id, label] of pick) {
    const c = cards.find((x) => x.id === id)
    if (!c) continue
    const a = c.values[v.start - c.thenYear]
    const b = c.values[Math.min(v.now, c.nowYear) - c.thenYear]
    if (a === undefined || b === undefined || a <= 0) continue
    rows.push({ id, label, ratio: b / a, color: c.color })
  }
  return rows.sort((x, y) => y.ratio - x.ratio)
}
