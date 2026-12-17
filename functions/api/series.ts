import cars from '../../shared/data/cars.json'
import minWage from '../../shared/data/minimum-wage.json'
import anchor from '../../shared/data/jjajang-anchor.json'
import { cachedText, jsonResponse, lastFullYear, type Ctx } from '../_shared/http'
import { parseEcos, parseKosis, readKosisBody, type KosisRow, type Series } from '../_shared/parse'
import { priceFromIndex, SOURCES, upTo } from '../_shared/sources'

type Entry = { series: Series; source: { name: string; url: string }; estimate?: boolean }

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

async function ecosUsd(ctx: Ctx, to: number): Promise<Series> {
  const key = ctx.env.ECOS_KEY
  if (!key) throw new Error('ECOS_KEY 없음')
  const path = `731Y004/A/1960/${to}/0000001/0000100`
  const url = `https://ecos.bok.or.kr/api/StatisticSearch/${encodeURIComponent(key)}/json/kr/1/1000/${path}`
  const pick = { item1: '0000001', item2: '0000100' }
  const text = await cachedText(url, `https://cache.then-vs-now/ecos/${path}`, ctx, (t) => void parseEcos(JSON.parse(t), pick))
  return parseEcos(JSON.parse(text), pick)
}

/** GET /api/series → { bundle, failed, maxYear } */
export const onRequestGet = async (ctx: Ctx) => {
  const maxYear = lastFullYear()
  const bundle: Record<string, Entry> = {}
  const failed: string[] = []

  const jobs: [string[], () => Promise<Record<string, Series>>][] = [
    [['births', 'lifeExp', 'tfr', 'marriages'], async () => {
      const rows = await kosis(ctx, 'DT_1B8000F', { objL1: 'ALL' }, 1960, maxYear)
      return {
        births: parseKosis(rows, (r) => r.C1_NM === '출생아수(명)'),
        lifeExp: parseKosis(rows, (r) => r.C1_NM === '기대수명(출생시 기대여명)(년)'),
        tfr: parseKosis(rows, (r) => r.C1_NM === '합계출산율(명)'),
        marriages: parseKosis(rows, (r) => r.C1_NM === '혼인건수(건)'),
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
      const rows = await kosis(ctx, 'DT_1J22003', { objL1: 'ALL' }, 1965, maxYear)
      return { cpi: parseKosis(rows, (r) => r.C1_NM === '전국') }
    }],
    [['jjajang'], async () => {
      const rows = await kosis(ctx, 'DT_1J22112', { objL1: 'T11', objL2: 'F01K01119' }, 1975, maxYear)
      return { jjajang: priceFromIndex(parseKosis(rows, () => true), anchor) }
    }],
    [['usd'], async () => ({ usd: await ecosUsd(ctx, maxYear) })],
  ]

  const results = await Promise.allSettled(jobs.map(([, run]) => run()))
  results.forEach((r, i) => {
    const ids = jobs[i][0]
    if (r.status === 'rejected') {
      console.error('series job failed:', ids.join(','), r.reason instanceof Error ? r.reason.message.split(':')[0] : '')
      failed.push(...ids)
      return
    }
    for (const id of ids) {
      const s = upTo(r.value[id] ?? {}, maxYear)
      if (Object.keys(s).length === 0) { failed.push(id); continue }
      bundle[id] = { series: s, source: SOURCES[id as keyof typeof SOURCES], ...(id === 'jjajang' ? { estimate: true } : {}) }
    }
  })

  bundle.minWage = { series: upTo(minWage.values, maxYear), source: minWage.source }
  bundle.cars = { series: upTo(cars.values, maxYear), source: cars.source }

  return jsonResponse({ bundle, failed, maxYear }, 200, failed.length ? 0 : 3600)
}
