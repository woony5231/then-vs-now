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
    return new Response(JSON.stringify(ecos731Y004))
  }
  const tbl = u.searchParams.get('tblId')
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
  it('카드 자료 13개를 한 번에 돌려준다', async () => {
    const res = await onRequestGet(ctx())
    const body = await res.json()
    expect(body.maxYear).toBe(2025)
    expect(body.failed).toEqual([])
    expect(Object.keys(body.bundle).sort()).toEqual(
      ['births', 'cars', 'cpi', 'elderly', 'firstMarriage', 'firstMarriageW', 'jjajang', 'lifeExp', 'marriages', 'minWage', 'population', 'tfr', 'usd'],
    )
    expect(body.bundle.births.series['1985']).toBe(655489)
    expect(body.bundle.usd.series['1985']).toBe(870.02)
    expect(body.bundle.jjajang.estimate).toBe(true)
    expect(body.bundle.jjajang.series['2025']).toBe(7500)
  })

  it('maxYear 이후(추계) 값은 빠진다', async () => {
    const body = await (await onRequestGet(ctx())).json()
    expect(body.bundle.population.series['2026']).toBeUndefined()
    expect(body.bundle.population.series['2025']).toBeGreaterThan(5e7)
  })

  it('ECOS가 실패해도 나머지는 돌려준다', async () => {
    fetchMock.mockImplementation(async (url: string) => respond(url, true))
    const body = await (await onRequestGet(ctx())).json()
    expect(body.failed).toEqual(['usd'])
    expect(body.bundle.births).toBeDefined()
    expect(body.bundle.usd).toBeUndefined()
  })

  it('KOSIS 오류 본문({err})은 실패로 처리하고 캐시하지 않는다', async () => {
    fetchMock.mockImplementation(async (url: string) =>
      url.includes('DT_1J22003') ? new Response('{"err":"31","errMsg":"40,000셀 초과"}') : respond(url))
    const c = ctx()
    const body = await (await onRequestGet(c)).json()
    await Promise.all(c.pending)
    expect(body.failed).toContain('cpi')
    expect([...cache.store.keys()].some((k) => k.includes('DT_1J22003'))).toBe(false)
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
    expect(body.failed).toEqual(['usd'])
  })
})
