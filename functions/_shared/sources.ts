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
  ramen: { name: 'KOSIS 품목별 소비자물가지수(라면) × 신라면 소매가', url: 'https://kosis.kr/statHtml/statHtml.do?orgId=101&tblId=DT_1J22112' },
  soju: { name: 'KOSIS 품목별 소비자물가지수(소주)', url: 'https://kosis.kr/statHtml/statHtml.do?orgId=101&tblId=DT_1J22112' },
  bus: { name: 'KOSIS 품목별 소비자물가지수(시내버스료) × 서울 버스요금', url: 'https://kosis.kr/statHtml/statHtml.do?orgId=101&tblId=DT_1J22112' },
  movie: { name: 'KOSIS 품목별 소비자물가지수(영화관람료) × 영진위 평균 관람요금', url: 'https://kosis.kr/statHtml/statHtml.do?orgId=101&tblId=DT_1J22112' },
  divorces: { name: 'KOSIS 인구동향조사', url: 'https://kosis.kr/statHtml/statHtml.do?orgId=101&tblId=DT_1B8000F' },
  peers: { name: 'KOSIS 1세별 주민등록인구(행정안전부) · 인구동향조사', url: 'https://kosis.kr/statHtml/statHtml.do?orgId=101&tblId=DT_1B04006' },
  deposit: { name: '한국은행 ECOS 예금은행 정기예금 금리(신규취급액)', url: 'https://ecos.bok.or.kr' },
  gni: { name: '한국은행 ECOS 1인당 국민총소득', url: 'https://ecos.bok.or.kr' },
  apt: { name: '한국은행 ECOS 주택매매가격지수(KB, 서울 아파트)', url: 'https://ecos.bok.or.kr' },
  aptDec: { name: '한국은행 ECOS 주택매매가격지수(KB, 서울 아파트) 12월', url: 'https://ecos.bok.or.kr' },
  aptAll: { name: '한국은행 ECOS 주택매매가격지수(KB, 전국 아파트)', url: 'https://ecos.bok.or.kr' },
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

/** 월별 값({ "198601": v }) → 연평균. 12달이 다 있는 해만 남긴다 */
export function yearlyAverage(monthly: Record<string, number>): Series {
  const sums: Record<string, { sum: number; n: number }> = {}
  for (const [ym, v] of Object.entries(monthly)) {
    if (!/^\d{6}$/.test(ym)) continue
    const y = ym.slice(0, 4)
    const a = (sums[y] ??= { sum: 0, n: 0 })
    a.sum += v
    a.n += 1
  }
  const out: Series = {}
  for (const [y, a] of Object.entries(sums)) if (a.n === 12) out[y] = Math.round((a.sum / 12) * 1000) / 1000
  return out
}
