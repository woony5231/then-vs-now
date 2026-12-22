/** 국토부 아파트 매매 실거래가 XML을 읽고, 지역·연도별 "전용 84㎡로 바꾼 중위 가격"을 만든다 */

export type Deal = { year: number; area: number; price: number } // price: 만 원
export type Page = { deals: Deal[]; total: number }

const tag = (xml: string, name: string) => xml.match(new RegExp(`<${name}>\\s*([^<]*?)\\s*</${name}>`))?.[1]

/** 응답 한 쪽. 해제(취소)된 거래는 뺀다. 오류면 코드와 짧은 메시지로 던진다(키·주소는 넣지 않음) */
/** kind 'rent' = 전월세 자료: 월세 없는 전세만, 보증금을 가격으로 본다 */
export function parsePage(xml: string, kind: 'trade' | 'rent' = 'trade'): Page {
  const code = tag(xml, 'resultCode') ?? tag(xml, 'returnReasonCode')
  if (code && !/^0+$/.test(code)) {
    const msg = tag(xml, 'resultMsg') ?? tag(xml, 'returnAuthMsg') ?? ''
    throw new ApiError(code, msg.slice(0, 80))
  }
  const deals: Deal[] = []
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const it = m[1]
    if ((tag(it, 'cdealType') ?? '').trim() === 'O') continue
    if (kind === 'rent' && Number((tag(it, 'monthlyRent') ?? '0').replace(/,/g, '')) > 0) continue
    const price = Number((tag(it, kind === 'rent' ? 'deposit' : 'dealAmount') ?? '').replace(/,/g, ''))
    const area = Number(tag(it, 'excluUseAr'))
    const year = Number(tag(it, 'dealYear'))
    if (price > 0 && area > 10 && year > 1990) deals.push({ year, area, price })
  }
  return { deals, total: Number(tag(xml, 'totalCount') ?? deals.length) }
}

export class ApiError extends Error {
  code: string
  constructor(code: string, msg: string) {
    super(`API 오류 ${code} ${msg}`)
    this.code = code
  }
  /** 하루 한도 초과 */
  get limited() { return this.code === '22' || /LIMITED/i.test(this.message) }
}

export function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export const MIN_DEALS = 30

/** 연도별 ㎡당 중위 가격 × 84 (원). 거래가 너무 적은 해는 빼서 튀지 않게 한다 */
export function yearly84(deals: Deal[]): Record<string, number> {
  const by: Record<number, number[]> = {}
  for (const d of deals) (by[d.year] ??= []).push((d.price * 10000) / d.area)
  const out: Record<string, number> = {}
  for (const [y, v] of Object.entries(by)) if (v.length >= MIN_DEALS) out[y] = Math.round((median(v) * 84) / 1e6) * 1e6
  return out
}
