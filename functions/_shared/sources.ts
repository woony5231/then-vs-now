import type { Series } from './parse'

/** 카드 id → 출처 표시 */
export const SOURCES = {
  births: { name: 'KOSIS 인구동향조사', url: 'https://kosis.kr/statHtml/statHtml.do?orgId=101&tblId=DT_1B8000F' },
  lifeExp: { name: 'KOSIS 인구동향조사', url: 'https://kosis.kr/statHtml/statHtml.do?orgId=101&tblId=DT_1B8000F' },
  tfr: { name: 'KOSIS 인구동향조사', url: 'https://kosis.kr/statHtml/statHtml.do?orgId=101&tblId=DT_1B8000F' },
  marriages: { name: 'KOSIS 인구동향조사', url: 'https://kosis.kr/statHtml/statHtml.do?orgId=101&tblId=DT_1B8000F' },
  population: { name: 'KOSIS 장래인구추계', url: 'https://kosis.kr/statHtml/statHtml.do?orgId=101&tblId=DT_1BPA002' },
  elderly: { name: 'KOSIS 장래인구추계', url: 'https://kosis.kr/statHtml/statHtml.do?orgId=101&tblId=DT_1BPA002' },
  firstMarriage: { name: 'KOSIS 혼인통계', url: 'https://kosis.kr/statHtml/statHtml.do?orgId=101&tblId=DT_1B83A05' },
  firstMarriageW: { name: 'KOSIS 혼인통계', url: 'https://kosis.kr/statHtml/statHtml.do?orgId=101&tblId=DT_1B83A05' },
  cpi: { name: 'KOSIS 소비자물가지수', url: 'https://kosis.kr/statHtml/statHtml.do?orgId=101&tblId=DT_1J22003' },
  usd: { name: '한국은행 경제통계시스템(ECOS)', url: 'https://ecos.bok.or.kr' },
  jjajang: { name: 'KOSIS 품목별 소비자물가지수 × 한국소비자원 참가격', url: 'https://kosis.kr/statHtml/statHtml.do?orgId=101&tblId=DT_1J22112' },
} as const

/** 1년 이후(maxYear 초과) 값은 지운다: 추계값이 섞이지 않게 */
export function upTo(s: Series, maxYear: number): Series {
  const out: Series = {}
  for (const [y, v] of Object.entries(s)) if (Number(y) <= maxYear) out[y] = v
  return out
}

/** 품목 지수 × 기준 가격 → 연도별 추정 가격 (원) */
export function priceFromIndex(index: Series, anchor: { price: number; year: number }): Series {
  const base = index[String(anchor.year)]
  if (!base) throw new Error(`기준 연도 ${anchor.year} 지수가 없어요`)
  const out: Series = {}
  for (const [y, v] of Object.entries(index)) out[y] = Math.round((anchor.price * v) / base)
  return out
}
