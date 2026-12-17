/** Pages Functions 공통: 환경변수, 캐시, 응답 */

export type Env = { KOSIS_KEY?: string; ECOS_KEY?: string }

export type Ctx = {
  request: Request
  env: Env
  waitUntil: (p: Promise<unknown>) => void
}

export const TTL_SECONDS = 86400

export class UpstreamError extends Error {}

export const jsonResponse = (body: unknown, status = 200, maxAge = 0) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': maxAge > 0 ? `public, max-age=${maxAge}` : 'no-store',
    },
  })

type EdgeCache = {
  match(key: Request | string): Promise<Response | undefined>
  put(key: Request | string, res: Response): Promise<void>
}

function edgeCache(): EdgeCache | undefined {
  return (globalThis as { caches?: { default?: EdgeCache } }).caches?.default
}

/**
 * url을 불러 본문 글자를 돌려준다.
 * - 캐시 키(cacheKey)에는 인증키를 넣지 않는다. url에만 키가 들어간다.
 * - check가 throw하지 않은 성공 응답만 ttl초 캐시한다.
 * - 오류 메시지에 url(=키)을 남기지 않는다.
 */
export async function cachedText(
  url: string,
  cacheKey: string,
  ctx: Ctx,
  check: (text: string) => void,
  ttl = TTL_SECONDS,
): Promise<string> {
  const cache = edgeCache()
  const hit = await cache?.match(cacheKey)
  if (hit) return hit.text()

  let res: Response
  try {
    res = await fetch(url, { headers: { Accept: 'application/json' } })
  } catch {
    throw new UpstreamError(`network: ${cacheKey}`)
  }
  if (!res.ok) throw new UpstreamError(`http ${res.status}: ${cacheKey}`)
  const text = await res.text()
  check(text)

  if (cache) {
    const stored = new Response(text, {
      headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${ttl}` },
    })
    ctx.waitUntil(cache.put(cacheKey, stored))
  }
  return text
}

/** 서울 기준 올해 - 1 (실측 자료가 있는 마지막 해로 본다) */
export function lastFullYear(now = new Date()): number {
  const seoul = new Date(now.getTime() + 9 * 3600 * 1000)
  return seoul.getUTCFullYear() - 1
}
