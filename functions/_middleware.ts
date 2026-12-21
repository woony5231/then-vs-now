// 링크 미리보기: ?y=1990 주소를 공유하면 미리보기 제목을 "1990년생 당신의 그때 vs 지금"으로 바꾼다.
// HTML 응답에만 적용하고, 나머지(이미지·API)는 그대로 넘긴다.

type El = { setAttribute(name: string, value: string): void; setInnerContent(content: string): void }
interface Rewriter {
  on(selector: string, handler: { element(e: El): void }): Rewriter
  transform(res: Response): Response
}
declare const HTMLRewriter: { new (): Rewriter }

type MwCtx = { request: Request; next: () => Promise<Response> }

export const onRequest = async ({ request, next }: MwCtx): Promise<Response> => {
  const res = await next()
  const url = new URL(request.url)
  const y = url.searchParams.get('y')
  const isHtml = (res.headers.get('content-type') ?? '').includes('text/html')
  if (!isHtml || !y || !/^(19[5-9]\d|20\d\d)$/.test(y)) return res
  const title = `${y}년생 당신의 그때 vs 지금`
  const desc = `${y}년과 지금, 짜장면값·최저시급·출생아 수가 얼마나 달라졌는지 숫자로 비교해 봐요`
  const pageUrl = `${url.origin}/?y=${y}`
  const set = (value: string) => ({ element: (e: El) => e.setAttribute('content', value) })
  return new HTMLRewriter()
    .on('title', { element: (e) => e.setInnerContent(title) })
    .on('meta[property="og:title"]', set(title))
    .on('meta[name="twitter:title"]', set(title))
    .on('meta[property="og:description"]', set(desc))
    .on('meta[property="og:url"]', set(pageUrl))
    .transform(res)
}
