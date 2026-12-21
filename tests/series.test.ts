import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { onRequestGet } from '../functions/api/series'
import type { Ctx } from '../functions/_shared/http'

const fixtureText = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf-8')

const KOSIS_KEY = 'kosis-secret-123'
const ECOS_KEY = 'ecos-secret-456'

const ecos731Y004 = {
  StatisticSearch: {
    list_total_count: 3,
    row: [
      { TIME: '1964', ITEM_CODE1: '0000001', ITEM_CODE2: '0000100', DATA_VALUE: '214.31' },
      { TIME: '1985', ITEM_CODE1: '0000001', ITEM_CODE2: '0000100', DATA_VALUE: '870.02' },
      { TIME: '2025', ITEM_CODE1: '0000001', ITEM_CODE2: '0000100', DATA_VALUE: '1421.97' },
    ],
  },
}

const ecos200Y101 = JSON.parse(fixtureText('ecos-200Y101.json'))

/** 서울 아파트 지수: 1986년은 12달 모두 10, 2025년은 12달 모두 100, 2026년은 1달만 */
const ecos901Y062 = {
  StatisticSearch: {
    row: [
      ...Array.from({ length: 12 }, (_, i) => ({ TIME: `1986${String(i + 1).padStart(2, '0')}`, ITEM_CODE1: 'P63ACA', DATA_VALUE: i < 6 ? '9' : '11' })),
      ...Array.from({ length: 12 }, (_, i) => ({ TIME: `2025${String(i + 1).padStart(2, '0')}`, ITEM_CODE1: 'P63ACA', DATA_VALUE: '100' })),
      ...Array.from({ length: 12 }, (_, i) => ({ TIME: `2025${String(i + 1).padStart(2, '0')}`, ITEM_CODE1: 'P63AC', DATA_VALUE: '100' })),
    ],
  },
}

const ecos121Y002 = { StatisticSearch: { row: [
  { TIME: '1996', ITEM_CODE1: 'BEABAA211', DATA_VALUE: '10.84' },
  { TIME: '2000', ITEM_CODE1: 'BEABAA211', DATA_VALUE: '7.08' },
  { TIME: '2025', ITEM_CODE1: 'BEABAA211', DATA_VALUE: '2.71' },
] } }

function fakeCache() {
  const store = new Map<string, Response>()
  return {
    store,
    match: vi.fn(async (k: Request | string) => store.get(typeof k === 'string' ? k : k.url)?.clone()),
    put: vi.fn(async (k: Request | string, res: Response) => void store.set(typeof k === 'string' ? k : k.url, res.clone())),
  }
}

function ctx(env = { KOSIS_KEY, ECOS_KEY }): Ctx & { pending: Promise<unknown>[] } {
  const pending: Promise<unknown>[] = []
  return { request: new Request('https://then-vs-now.test/api/series'), env, waitUntil: (p) => void pending.push(p), pending }
}

function respond(url: string, failEcos = false): Response {
  const u = new URL(url)
  if (u.hostname === 'ecos.bok.or.kr') {
    if (failEcos) return new Response('down', { status: 503 })
    if (u.pathname.includes('/200Y101/')) return new Response(JSON.stringify(ecos200Y101))
    if (u.pathname.includes('/121Y002/')) return new Response(JSON.stringify(ecos121Y002))
    if (u.pathname.includes('/901Y062/')) return new Response(JSON.stringify(ecos901Y062))
    return new Response(JSON.stringify(ecos731Y004))
  }
  const tbl = u.searchParams.get('tblId')
  const item = u.searchParams.get('objL2')
  if (tbl === 'DT_1B04006') {
    expect(u.searchParams.get('prdSe')).toBe('M')
    expect(u.searchParams.get('endPrdDe')).toBe('202512')
  }
  if (tbl === 'DT_1J22112' && u.searchParams.get('objL1') === 'T10') return new Response(fixtureText(`kosis-${tbl}-${item}.json`))
  return new Response(fixtureText(`kosis-${tbl}.json`))
}

let cache: ReturnType<typeof fakeCache>
let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-17T06:00:00Z'))
  cache = fakeCache()
  vi.stubGlobal('caches', { default: cache })
  fetchMock = vi.fn(async (url: string) => respond(url))
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('/api/series', () => {
  it('카드 자료 24개를 한 번에 돌려준다', async () => {
    const res = await onRequestGet(ctx())
    const body = await res.json()
    expect(body.maxYear).toBe(2025)
    expect(body.failed).toEqual([])
    expect(Object.keys(body.bundle).sort()).toEqual(
      ['apt', 'aptAll', 'aptDec', 'births', 'bus', 'cars', 'cpi', 'deposit', 'divorces', 'elderly', 'firstMarriage', 'firstMarriageW', 'gni', 'jjajang', 'lifeExp',
        'marriages', 'minWage', 'movie', 'peers', 'population', 'ramen', 'soju', 'tfr', 'usd'],
    )
    expect(body.bundle.births.series['1985']).toBe(655489)
    expect(body.bundle.usd.series['1985']).toBe(870.02)
    expect(body.bundle.jjajang.estimate).toBe(true)
    expect(body.bundle.jjajang.series['2025']).toBe(7500)
  })

  it('2차 카드: 물가 4종, 이혼, 국민소득, 서울 아파트', async () => {
    const { bundle } = await (await onRequestGet(ctx())).json()
    expect(bundle.ramen.series['2025']).toBe(1000)
    expect(bundle.ramen.series['1985']).toBe(268) // 1000 × 33.184 / 123.77
    expect(bundle.bus.series['2025']).toBe(1500)
    expect(bundle.movie.series['2025']).toBe(9869)
    expect(bundle.soju.series['1985']).toBe(21.801) // 지수 그대로 (기준 가격 없음)
    expect([bundle.ramen.estimate, bundle.bus.estimate, bundle.movie.estimate, bundle.soju.estimate]).toEqual([true, true, true, undefined])
    expect(bundle.divorces.series['1985']).toBe(38187)
    expect(bundle.gni.series['1985']).toBe(216.5)
    // 동갑: 2025년 12월 만 35세 = 1990년생. 2024년 12월 자료가 아니라 가장 최근 12월을 쓴다
    expect(bundle.peers.asOf).toBe(2025)
    expect(bundle.peers.series['1990']).toBe(638635)
    expect(bundle.peers.series['1985']).toBe(649453)
    expect(bundle.peers.series['2025']).toBe(252212)
    expect(Object.keys(bundle.peers.series).sort()).toEqual(['1970', '1985', '1990', '2025']) // 계·100세 이상은 뺌
    expect(bundle.deposit.series).toEqual({ '1996': 10.84, '2000': 7.08, '2025': 2.71 })
    expect(bundle.apt.series).toEqual({ '1986': 10, '2025': 100 }) // 연평균, 12달 안 찬 해는 뺌
  })

  it('maxYear 이후(추계) 값은 빠진다', async () => {
    const body = await (await onRequestGet(ctx())).json()
    expect(body.bundle.population.series['2026']).toBeUndefined()
    expect(body.bundle.population.series['2025']).toBeGreaterThan(5e7)
  })

  it('ECOS가 실패해도 나머지는 돌려준다', async () => {
    fetchMock.mockImplementation(async (url: string) => respond(url, true))
    const body = await (await onRequestGet(ctx())).json()
    expect(body.failed).toEqual(['usd', 'deposit', 'gni', 'apt', 'aptDec', 'aptAll'])
    expect(body.errors.usd).toBe('http 503')
    expect(body.bundle.births).toBeDefined()
    expect(body.bundle.usd).toBeUndefined()
  })

  it('KOSIS 오류 본문({err})은 실패로 처리하고 캐시하지 않는다', async () => {
    fetchMock.mockImplementation(async (url: string) =>
      url.includes('DT_1B83A05') ? new Response('{"err":"31","errMsg":"40,000셀 초과"}') : respond(url))
    const c = ctx()
    const body = await (await onRequestGet(c)).json()
    await Promise.all(c.pending)
    expect(body.failed).toEqual(['firstMarriage', 'firstMarriageW'])
    expect(body.errors.firstMarriage).toBe('KOSIS 오류 31')
    expect([...cache.store.keys()].some((k) => k.includes('DT_1B83A05'))).toBe(false)
  })

  it('물가 표가 사라져도(오류 21) 저장본으로 물가 카드 6개를 보여준다', async () => {
    fetchMock.mockImplementation(async (url: string) =>
      url.includes('DT_1J221') || url.includes('DT_1J22003') ? new Response('{"err":"21","errMsg":"해당 통계표가 존재하지 않습니다."}') : respond(url))
    const c = ctx()
    const res = await onRequestGet(c)
    const body = await res.json()
    await Promise.all(c.pending)
    expect(body.failed).toEqual([])
    expect(body.fromSnapshot.sort()).toEqual(['bus', 'cpi', 'jjajang', 'movie', 'ramen', 'soju'])
    expect(body.bundle.jjajang.series['1985']).toBe(723)
    expect(body.bundle.ramen.series['1985']).toBe(268)
    expect(body.bundle.cpi.series['1985']).toBe(29.555)
    expect(res.headers.get('cache-control')).toBe('no-store') // 저장본을 쓴 응답은 오래 캐시하지 않는다
    expect([...cache.store.keys()].some((k) => k.includes('DT_1J22'))).toBe(false)
  })

  it('응답과 캐시 키에 인증키가 들어가지 않는다', async () => {
    const c = ctx()
    const text = await (await onRequestGet(c)).text()
    await Promise.all(c.pending)
    expect(text).not.toContain(KOSIS_KEY)
    expect(text).not.toContain(ECOS_KEY)
    for (const k of cache.store.keys()) {
      expect(k).not.toContain(KOSIS_KEY)
      expect(k).not.toContain(ECOS_KEY)
    }
  })

  it('품목 물가는 하나씩 차례로 부르고, 하나가 실패해도 나머지는 받는다', async () => {
    let open = 0
    let most = 0
    fetchMock.mockImplementation(async (url: string) => {
      const item = new URL(url).searchParams.get('objL2') ?? ''
      if (!item.startsWith('B01') && !item.startsWith('E01') && !item.startsWith('F02')) return respond(url)
      open++
      most = Math.max(most, open)
      await Promise.resolve()
      open--
      return item === 'B01B01101' ? new Response('{"err":"20","errMsg":"x"}') : respond(url)
    })
    const body = await (await onRequestGet(ctx())).json()
    expect(most).toBe(1)
    expect(body.fromSnapshot).toEqual(['soju']) // 실패한 소주만 저장본
    expect(body.bundle.soju.series['1985']).toBe(21.801)
    expect(body.bundle.bus.series['2025']).toBe(1500)
  })

  it('두 번째 호출은 캐시를 쓴다', async () => {
    const c = ctx()
    await onRequestGet(c)
    await Promise.all(c.pending)
    const calls = fetchMock.mock.calls.length
    await onRequestGet(ctx())
    expect(fetchMock.mock.calls.length).toBe(calls)
  })

  it('키가 없으면 해당 카드만 실패', async () => {
    const body = await (await onRequestGet(ctx({ KOSIS_KEY, ECOS_KEY: '' }))).json()
    expect(body.failed).toEqual(['usd', 'deposit', 'gni', 'apt', 'aptDec', 'aptAll'])
  })
})
