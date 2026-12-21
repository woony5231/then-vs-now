import cars from '../../shared/data/cars.json'
import minWage from '../../shared/data/minimum-wage.json'
import anchor from '../../shared/data/jjajang-anchor.json'
import anchors from '../../shared/data/price-anchors.json'
import snapshot from '../../shared/data/cpi-snapshot.json'
import { cachedText, jsonResponse, lastFullYear, type Ctx } from '../_shared/http'
import { parseEcos, parseKosis, readKosisBody, type KosisRow, type Series } from '../_shared/parse'
import { priceFromIndex, SOURCES, upTo, yearlyAverage } from '../_shared/sources'

type Entry = { series: Series; source: { name: string; url: string }; estimate?: boolean; asOf?: number }

const KOSIS = 'https://kosis.kr/openapi/Param/statisticsParameterData.do'

function kosisUrl(key: string, tbl: string, objs: Record<string, string>, from: number, to: number) {
  const u = new URL(KOSIS)
  const p = {
    method: 'getList', apiKey: key, itmId: 'ALL', objL1: '', objL2: '', objL3: '',
    format: 'json', jsonVD: 'Y', prdSe: 'Y', startPrdDe: String(from), endPrdDe: String(to), orgId: '101', tblId: tbl,
    ...objs,
  }
  for (const [k, v] of Object.entries(p)) u.searchParams.set(k, v)
  return u.toString()
}

const kosisKey = (tbl: string, objs: Record<string, string>, from: number, to: number) =>
  `https://cache.then-vs-now/kosis/${tbl}?${new URLSearchParams({ ...objs, from: String(from), to: String(to) })}`

async function kosis(ctx: Ctx, tbl: string, objs: Record<string, string>, from: number, to: number): Promise<KosisRow[]> {
  const key = ctx.env.KOSIS_KEY
  if (!key) throw new Error('KOSIS_KEY 없음')
  const text = await cachedText(kosisUrl(key, tbl, objs, from, to), kosisKey(tbl, objs, from, to), ctx, (t) => void readKosisBody(t))
  return readKosisBody(text)
}

/** ECOS 통계 하나. path 예: 731Y004/A/1960/2025/0000001/0000100 */
async function ecos(ctx: Ctx, path: string, pick: { item1: string; item2?: string }, cycle: 'A' | 'M' = 'A'): Promise<Series> {
  const key = ctx.env.ECOS_KEY
  if (!key) throw new Error('ECOS_KEY 없음')
  const url = `https://ecos.bok.or.kr/api/StatisticSearch/${encodeURIComponent(key)}/json/kr/1/1000/${path}`
  const text = await cachedText(url, `https://cache.then-vs-now/ecos/${path}`, ctx, (t) => void parseEcos(JSON.parse(t), pick, cycle))
  return parseEcos(JSON.parse(text), pick, cycle)
}

/** 품목별 소비자물가지수(전국) 한 품목. 같은 표를 한꺼번에 부르지 않게 하나씩 차례로 부른다 */
function itemIndexer(ctx: Ctx, maxYear: number) {
  let queue: Promise<unknown> = Promise.resolve()
  return (code: string): Promise<Series> => {
    const run = queue.then(async () => {
      const rows = await kosis(ctx, 'DT_1J22112', { objL1: 'T10', objL2: code }, 1975, maxYear)
      return parseKosis(rows, () => true)
    })
    queue = run.catch(() => undefined)
    return run
  }
}

/** 오류를 화면에 보여도 안전한 짧은 이유로 (주소·키 없이) */
const reason = (e: unknown) => (e instanceof Error ? e.message.split(':')[0].slice(0, 60) : '알 수 없음')

type SnapKey = 'cpi' | 'jjajang' | 'ramen' | 'soju' | 'bus' | 'movie'

/**
 * 물가지수는 KOSIS를 먼저 부르고, 실패하면 저장본(shared/data/cpi-snapshot.json)을 쓴다.
 * 2026-12-18 KOSIS가 물가 표를 내려 오류 21이 났던 일 때문에 둔 대비책.
 */
async function withSnapshot(key: SnapKey, run: () => Promise<Series>, used: string[]): Promise<Series> {
  try {
    return await run()
  } catch (e) {
    const saved = snapshot[key] as Series | undefined
    if (!saved || Object.keys(saved).length === 0) throw e
    console.error('snapshot used:', key, reason(e))
    used.push(key)
    return { ...saved }
  }
}

/**
 * 동갑 인구: 1세별 주민등록인구(월별)의 가장 최근 12월 자료 → { 태어난 해: 지금 인원 }.
 * 12월 말 만 나이 N세 = 그해 − N년생. 100세 이상 묶음은 뺀다.
 */
export function peersFromRows(rows: KosisRow[]): { series: Series; asOf: number } | null {
  const decs = rows.filter((r) => /^\d{4}12$/.test(r.PRD_DE ?? '') && r.ITM_ID === 'T2')
  if (decs.length === 0) return null
  const month = decs.map((r) => r.PRD_DE as string).sort().at(-1) as string
  const asOf = Number(month.slice(0, 4))
  const series: Series = {}
  for (const r of decs) {
    if (r.PRD_DE !== month) continue
    const m = /^(\d+)세$/.exec(r.C2_NM ?? '')
    const v = Number(String(r.DT ?? '').replace(/,/g, ''))
    if (m && Number.isFinite(v)) series[String(asOf - Number(m[1]))] = v
  }
  return Object.keys(series).length ? { series, asOf } : null
}

/** 물가지수 × 기준 가격으로 계산한 카드 */
const ESTIMATES = new Set(['jjajang', 'ramen', 'bus', 'movie'])

/** GET /api/series → { bundle, failed, maxYear } */
export const onRequestGet = async (ctx: Ctx) => {
  const maxYear = lastFullYear()
  const bundle: Record<string, Entry> = {}
  const failed: string[] = []
  const errors: Record<string, string> = {}
  const itemIndex = itemIndexer(ctx, maxYear)
  const fromSnapshot: string[] = []
  let peersAsOf: number | undefined
  const idx = (key: SnapKey, run: () => Promise<Series>) => withSnapshot(key, run, fromSnapshot)

  const jobs: [string[], () => Promise<Record<string, Series>>][] = [
    [['births', 'lifeExp', 'tfr', 'marriages', 'divorces'], async () => {
      const rows = await kosis(ctx, 'DT_1B8000F', { objL1: 'ALL' }, 1960, maxYear)
      return {
        births: parseKosis(rows, (r) => r.C1_NM === '출생아수(명)'),
        lifeExp: parseKosis(rows, (r) => r.C1_NM === '기대수명(출생시 기대여명)(년)'),
        tfr: parseKosis(rows, (r) => r.C1_NM === '합계출산율(명)'),
        marriages: parseKosis(rows, (r) => r.C1_NM === '혼인건수(건)'),
        divorces: parseKosis(rows, (r) => r.C1_NM === '이혼건수(건)'),
      }
    }],
    [['population', 'elderly'], async () => {
      const rows = await kosis(ctx, 'DT_1BPA002', { objL1: 'ALL', objL2: 'ALL' }, 1960, maxYear)
      const mid = (r: KosisRow) => (r.C1_NM ?? '').startsWith('중위')
      return {
        population: parseKosis(rows, (r) => mid(r) && r.C2_NM === '총인구(명)'),
        elderly: parseKosis(rows, (r) => mid(r) && r.C2_NM === '- 구성비(%): 65세 이상'),
      }
    }],
    [['firstMarriage', 'firstMarriageW'], async () => {
      const rows = await kosis(ctx, 'DT_1B83A05', { objL1: 'ALL' }, 1990, maxYear)
      return {
        firstMarriage: parseKosis(rows, (r) => r.C1_NM === '전국' && r.ITM_NM === '남편'),
        firstMarriageW: parseKosis(rows, (r) => r.C1_NM === '전국' && r.ITM_NM === '아내'),
      }
    }],
    [['cpi'], async () => {
      const cpi = await idx('cpi', async () => parseKosis(await kosis(ctx, 'DT_1J22003', { objL1: 'ALL' }, 1965, maxYear), (r) => r.C1_NM === '전국'))
      return { cpi }
    }],
    [['jjajang'], async () => {
      const index = await idx('jjajang', async () => parseKosis(await kosis(ctx, 'DT_1J22112', { objL1: 'T11', objL2: 'F01K01119' }, 1975, maxYear), () => true))
      return { jjajang: priceFromIndex(index, anchor) }
    }],
    [['ramen'], async () => ({ ramen: priceFromIndex(await idx('ramen', () => itemIndex('B01A01110')), anchors.ramen) })],
    [['soju'], async () => ({ soju: await idx('soju', () => itemIndex('B01B01101')) })],
    [['bus'], async () => ({ bus: priceFromIndex(await idx('bus', () => itemIndex('E01G03201')), anchors.bus) })],
    [['movie'], async () => ({ movie: priceFromIndex(await idx('movie', () => itemIndex('F02I04201')), anchors.movie) })],
    [['usd'], async () => ({ usd: await ecos(ctx, `731Y004/A/1960/${maxYear}/0000001/0000100`, { item1: '0000001', item2: '0000100' }) })],
    [['peers'], async () => {
      const rows = await kosis(ctx, 'DT_1B04006', { objL1: '00', objL2: 'ALL', prdSe: 'M' }, (maxYear - 1) * 100 + 12, maxYear * 100 + 12)
      const p = peersFromRows(rows)
      if (!p) throw new Error('동갑 인구 자료 없음')
      peersAsOf = p.asOf
      return { peers: p.series }
    }],
    [['deposit'], async () => ({ deposit: await ecos(ctx, `121Y002/A/1996/${maxYear}/BEABAA211`, { item1: 'BEABAA211' }) })],
    [['gni'], async () => ({ gni: await ecos(ctx, `200Y101/A/1953/${maxYear}/10106`, { item1: '10106' }) })],
    [['apt', 'aptDec'], async () => {
      const monthly = await ecos(ctx, `901Y062/M/198601/${maxYear}12/P63ACA`, { item1: 'P63ACA' }, 'M')
      // 12월 값: 실제 평균 매매가(기준 시점 12월)를 지수에 맞출 때 쓴다
      const dec: Series = {}
      for (const [ym, v] of Object.entries(monthly)) if (ym.endsWith('12')) dec[ym.slice(0, 4)] = v
      return { apt: yearlyAverage(monthly), aptDec: dec }
    }],
    [['aptAll'], async () => {
      const monthly = await ecos(ctx, `901Y062/M/198601/${maxYear}12/P63AC`, { item1: 'P63AC' }, 'M')
      return { aptAll: yearlyAverage(monthly) }
    }],
  ]

  const results = await Promise.allSettled(jobs.map(([, run]) => run()))
  results.forEach((r, i) => {
    const ids = jobs[i][0]
    if (r.status === 'rejected') {
      console.error('series job failed:', ids.join(','), reason(r.reason))
      failed.push(...ids)
      for (const id of ids) errors[id] = reason(r.reason)
      return
    }
    for (const id of ids) {
      const s = upTo(r.value[id] ?? {}, maxYear)
      if (Object.keys(s).length === 0) { failed.push(id); errors[id] = '자료 없음'; continue }
      bundle[id] = { series: s, source: SOURCES[id as keyof typeof SOURCES], ...(ESTIMATES.has(id) ? { estimate: true } : {}), ...(id === 'peers' && peersAsOf ? { asOf: peersAsOf } : {}) }
    }
  })

  bundle.minWage = { series: upTo(minWage.values, maxYear), source: minWage.source }
  bundle.cars = { series: upTo(cars.values, maxYear), source: cars.source }

  return jsonResponse({ bundle, failed, errors, fromSnapshot, maxYear }, 200, failed.length || fromSnapshot.length ? 0 : 3600)
}
