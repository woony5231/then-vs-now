import { describe, expect, it } from 'vitest'
import { parseEcos, parseKosis, readKosisBody } from '../functions/_shared/parse'
import births from './fixtures/kosis-DT_1B8000F.json'
import pop from './fixtures/kosis-DT_1BPA002.json'
import fm from './fixtures/kosis-DT_1B83A05.json'
import cpi from './fixtures/kosis-DT_1J22003.json'
import ecos from './fixtures/ecos-731Y006.json'

describe('parseKosis', () => {
  it('출생아 수를 연도별로 꺼낸다', () => {
    const s = parseKosis(births, (r) => r.C1_NM === '출생아수(명)')
    expect(s['1985']).toBe(655489)
    expect(s['2025']).toBe(254341)
  })
  it('총인구는 중위 추계에서 꺼낸다', () => {
    const s = parseKosis(pop, (r) => r.C2_NM === '총인구(명)' && (r.C1_NM ?? '').startsWith('중위'))
    expect(s['1985']).toBe(40805744)
  })
  it('첫 결혼 나이는 전국·남편', () => {
    const s = parseKosis(fm, (r) => r.C1_NM === '전국' && r.ITM_NM === '남편')
    expect(s['1990']).toBe(27.79)
    expect(s['1985']).toBeUndefined()
  })
  it('물가 전국 총지수', () => {
    const s = parseKosis(cpi, (r) => r.C1_NM === '전국')
    expect(s['1985']).toBe(29.555)
  })
  it('"-"나 빈 값은 건너뛴다', () => {
    const rows = [
      { PRD_DE: '2000', DT: '-' },
      { PRD_DE: '2001', DT: '' },
      { PRD_DE: '2002', DT: '1,234' },
    ]
    expect(parseKosis(rows, () => true)).toEqual({ '2002': 1234 })
  })
})

describe('readKosisBody', () => {
  it('따옴표 없는 키(JS 스타일) 응답도 읽는다', () => {
    expect(readKosisBody('[{PRD_DE:"1985",DT:"1"}]')).toEqual([{ PRD_DE: '1985', DT: '1' }])
  })
  it('오류 응답은 throw', () => {
    expect(() => readKosisBody('{"err":"31","errMsg":"40,000셀 초과"}')).toThrow(/31/)
  })
})

describe('parseEcos', () => {
  it('항목 코드로 연간 값을 꺼낸다', () => {
    const s = parseEcos(ecos, { item1: '0000003', item2: '0000100' })
    expect(s['1997']).toBe(953.58)
    expect(s['2025']).toBe(1421.97)
  })
  it('오류 응답은 throw', () => {
    expect(() => parseEcos({ RESULT: { CODE: 'INFO-200', MESSAGE: '해당하는 데이터가 없습니다.' } }, { item1: 'x' })).toThrow(/INFO-200/)
  })
})
