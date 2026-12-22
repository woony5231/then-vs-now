import { describe, expect, it } from 'vitest'
import { ApiError, median, parsePage, yearly84 } from '../scripts/apt-agg'
import { REGION_DEFS } from '../scripts/apt-regions'

const item = (p: string, a: string, cancel = '') =>
  `<item><dealAmount>${p}</dealAmount><dealYear>2024</dealYear><excluUseAr>${a}</excluUseAr><cdealType>${cancel}</cdealType></item>`

describe('parsePage', () => {
  it('거래를 읽고 해제 거래는 뺀다', () => {
    const xml = `<response><header><resultCode>000</resultCode></header><body><items>${item('84,000', '84.97')}${item('50,000', '59.9', 'O')}</items><totalCount>2</totalCount></body></response>`
    const p = parsePage(xml)
    expect(p.deals).toEqual([{ year: 2024, area: 84.97, price: 84000 }])
    expect(p.total).toBe(2)
  })
  it('하루 한도 오류를 알아본다', () => {
    try {
      parsePage('<OpenAPI_ServiceResponse><cmmMsgHeader><returnAuthMsg>LIMITED_NUMBER_OF_SERVICE_REQUESTS_EXCEEDS_ERROR</returnAuthMsg><returnReasonCode>22</returnReasonCode></cmmMsgHeader></OpenAPI_ServiceResponse>')
      throw new Error('안 던짐')
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError)
      expect((e as ApiError).limited).toBe(true)
    }
  })
})

describe('yearly84', () => {
  it('㎡당 중위 가격 × 84, 거래 적은 해는 뺀다', () => {
    const deals = [
      ...Array.from({ length: 31 }, () => ({ year: 2024, area: 84, price: 100000 })),
      ...Array.from({ length: 5 }, () => ({ year: 2023, area: 84, price: 90000 })),
    ]
    expect(yearly84(deals)).toEqual({ '2024': 1_000_000_000 })
    expect(median([3, 1, 2, 4])).toBe(2.5)
  })
})

describe('REGION_DEFS', () => {
  it('서울 25개 구, 경기 시, 코드 중복 없음', () => {
    expect(REGION_DEFS.filter((r) => r.sido === '서울')).toHaveLength(25)
    const codes = REGION_DEFS.flatMap((r) => r.codes)
    expect(new Set(codes).size).toBe(codes.length)
  })
})

describe('전세 자료', () => {
  it('월세 있는 계약은 빼고 보증금을 가격으로', () => {
    const xml = `<response><header><resultCode>000</resultCode></header><body><items>
      <item><deposit>50,000</deposit><monthlyRent>0</monthlyRent><excluUseAr>84.9</excluUseAr><dealYear>2024</dealYear></item>
      <item><deposit>10,000</deposit><monthlyRent>150</monthlyRent><excluUseAr>84.9</excluUseAr><dealYear>2024</dealYear></item>
    </items><totalCount>2</totalCount></body></response>`
    const p = parsePage(xml, 'rent')
    expect(p.deals).toEqual([{ year: 2024, area: 84.9, price: 50000 }])
  })
})
