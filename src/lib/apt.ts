import type { Card } from './cards'
import type { Series, SeriesBundle } from './types'

/** 구·시별 실거래가 자료 (scripts/apt-collect.ts 가 만든다) */
export type RegionData = {
  source: { name: string; url: string }
  updated: string
  totals: Record<string, Series>
  regions: { id: string; sido: string; name: string; series: Series; rent?: Series }[]
  /** 전세 보증금 (84㎡ 환산). 전월세 자료를 받았을 때만 */
  rentTotals?: Record<string, Series>
  rentSource?: { name: string; url: string }
}

/** 'seoul' | 'all' | 'gg'(경기 전체) | 구·시 id */
export type RegionKey = string
export const TOP: { id: RegionKey; label: string; sido?: string }[] = [
  { id: 'seoul', label: '서울', sido: '서울' },
  { id: 'gg', label: '경기', sido: '경기' },
  { id: 'all', label: '전국' },
]

/** 실제 가격 기준점: 이 달의 서울 아파트 평균 매매가. 다른 해는 지수 비율로 거꾸로 계산한다(추정) */
export const APT_REF = {
  year: 2025,
  price: 1_508_100_000,
  source: { name: 'KB부동산 월간 주택가격동향 (2025년 12월 서울 아파트 평균 매매가 15억 810만 원)', url: 'https://kbthink.com/realestate/issue/data-260102.html' },
}

type Resolved = { s: Series; priced: boolean; label: string; firstReal: number | null; kind: 'kb' | 'index' | 'deal' }

const yrs = (s: Series) => Object.keys(s).map(Number)
const first = (s: Series) => Math.min(...yrs(s))

/** 실거래 값(real) 앞쪽 빈 해를 지수(idx)로 거꾸로 이어 붙인다 */
export function chain(real: Series, idx: Series | undefined): { s: Series; firstReal: number } | null {
  const ys = yrs(real)
  if (ys.length === 0) return null
  const base = Math.min(...ys)
  const out: Series = { ...real }
  if (idx?.[base]) for (const y of yrs(idx)) if (y < base) out[y] = (real[base] * idx[y]) / idx[base]
  return { s: out, firstReal: base }
}

export function resolveRegion(bundle: SeriesBundle, data: RegionData | null, key: RegionKey): Resolved | null {
  const apt = bundle.apt?.series
  const all = bundle.aptAll?.series
  if (key === 'seoul') {
    const dec = bundle.aptDec?.series[APT_REF.year]
    if (!apt) return null
    if (!dec) return { s: apt, priced: false, label: '서울', firstReal: null, kind: 'index' }
    const s: Series = {}
    for (const y of yrs(apt)) s[y] = (apt[y] * APT_REF.price) / dec
    return { s, priced: true, label: '서울', firstReal: null, kind: 'kb' }
  }
  if (key === 'all') return all ? { s: all, priced: false, label: '전국', firstReal: null, kind: 'index' } : null
  if (key === 'gg') {
    const c = data?.totals['경기'] ? chain(data.totals['경기'], all) : null
    return c ? { ...c, priced: true, label: '경기', kind: 'deal' } : null
  }
  const r = data?.regions.find((x) => x.id === key)
  if (!r) return null
  const c = chain(r.series, r.sido === '서울' ? apt : all)
  return c ? { ...c, priced: true, label: `${r.sido} ${r.name}`, kind: 'deal' } : null
}

export type AptView = {
  key: RegionKey
  label: string
  kind: Resolved['kind']
  start: number
  now: number
  lateStart: boolean
  ratio: number
  /** 연도별 값. 가격이 있으면 추정 가격(원), 없으면 "그해 1억이면"(원) */
  years: number[]
  values: number[]
  priced: boolean
  /** 이 해 전은 지수로 거꾸로 계산한 값 */
  firstReal: number | null
}

/** 태어난 해부터 지금까지 아파트값. 자료가 늦게 시작하면 그 해부터 */
export function aptView(bundle: SeriesBundle, key: RegionKey, birthYear: number, maxYear: number, data: RegionData | null = null): AptView | null {
  const r = resolveRegion(bundle, data, key)
  if (!r || Object.keys(r.s).length === 0) return null
  const s = r.s
  const now = Math.min(maxYear, Math.max(...yrs(s)))
  const start = Math.max(birthYear, first(s))
  if (start >= now) return null
  // 거래가 적어 빠진 해는 앞뒤 해로 이어 채운다 (나이별 막대가 해마다 한 칸씩이라)
  const years: number[] = []
  const filled: Series = {}
  for (let y = start; y <= now; y++) {
    if (s[y] !== undefined) filled[y] = s[y]
    else {
      let a = y - 1
      while (a >= start && s[a] === undefined) a--
      let b = y + 1
      while (b <= now && s[b] === undefined) b++
      if (a < start || b > now) continue
      filled[y] = s[a] + ((s[b] - s[a]) * (y - a)) / (b - a)
    }
    years.push(y)
  }
  const scale = r.priced ? 1 : 100_000_000 / s[start]
  const values = years.map((y) => filled[y] * scale)
  return { key, label: r.label, kind: r.kind, start, now, lateStart: start !== birthYear, ratio: s[now] / s[start], years, values, priced: r.priced, firstReal: r.firstReal }
}

/** 같은 해 84㎡ 값으로 우리 지역 vs 서울 vs 경기 (실거래 자료가 있을 때만) */
export function regionBars(data: RegionData | null, key: RegionKey, maxYear = Infinity): { label: string; value: number; me: boolean }[] {
  if (!data) return []
  const r = data.regions.find((x) => x.id === key)
  const year = Math.max(...[r?.series, data.totals['서울'], data.totals['경기']].flatMap((s) => (s ? yrs(s).filter((y) => y <= maxYear) : [])))
  if (!Number.isFinite(year)) return []
  const rows = [
    ...(r ? [{ label: r.name, value: r.series[year], me: true }] : []),
    { label: '서울 전체', value: data.totals['서울']?.[year], me: key === 'seoul' },
    { label: '경기 전체', value: data.totals['경기']?.[year], me: key === 'gg' },
  ]
  return rows.filter((x): x is { label: string; value: number; me: boolean } => typeof x.value === 'number')
}

export type RentView = { label: string; firstYear: number; first: number; year: number; now: number; sale: number | null; pct: number | null; firstPct: number | null }

/** 전세: 2011년쯤 → 최근 해, 같은 해 매매가 대비 % (전세가율) */
export function rentView(data: RegionData | null, key: RegionKey, maxYear: number): RentView | null {
  if (!data?.rentTotals) return null
  const r = data.regions.find((x) => x.id === key)
  const pair: [string, Series | undefined, Series | undefined] | null = r
    ? [r.name, r.rent, r.series]
    : key === 'seoul' ? ['서울 전체', data.rentTotals['서울'], data.totals['서울']]
    : key === 'gg' ? ['경기 전체', data.rentTotals['경기'], data.totals['경기']]
    : null
  if (!pair || !pair[1]) return null
  const [label, rent, sale] = pair
  const ys = yrs(rent).filter((y) => y <= maxYear)
  if (ys.length < 2) return null
  const firstYear = ys[0]
  const year = ys[ys.length - 1]
  const pctOf = (y: number) => (sale?.[y] ? Math.round((rent[y] / sale[y]) * 100) : null)
  return { label, firstYear, first: rent[firstYear], year, now: rent[year], sale: sale?.[year] ?? null, pct: pctOf(year), firstPct: pctOf(firstYear) }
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
  const rows: RaceRow[] = [{ id: 'apt', label: `${v.label} 아파트`, ratio: v.ratio, color: '#ff7aa2' }]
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
