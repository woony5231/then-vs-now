/** KOSIS·ECOS 응답을 { "연도": 값 } 으로 바꾼다 */

export type Series = Record<string, number>

export type KosisRow = {
  PRD_DE?: string
  DT?: string
  ITM_NM?: string
  C1_NM?: string
  C2_NM?: string
  [k: string]: unknown
}

function num(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v !== 'string') return null
  const t = v.replace(/,/g, '').trim()
  if (t === '' || t === '-') return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

/** KOSIS 응답 본문 → 행 목록. 키에 따옴표가 없는 JS 스타일도 읽고, {err} 응답은 throw */
export function readKosisBody(text: string): KosisRow[] {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    data = JSON.parse(text.replace(/([{,])\s*([A-Za-z_][A-Za-z0-9_]*)\s*:/g, '$1"$2":'))
  }
  if (Array.isArray(data)) return data as KosisRow[]
  const e = data as { err?: string; errMsg?: string }
  throw new Error(`KOSIS 오류 ${e.err ?? '?'}: ${e.errMsg ?? '알 수 없는 응답'}`)
}

export function parseKosis(rows: KosisRow[], pick: (r: KosisRow) => boolean): Series {
  const out: Series = {}
  for (const r of rows) {
    if (!pick(r)) continue
    const y = r.PRD_DE
    const v = num(r.DT)
    if (y && /^\d{4}$/.test(y) && v !== null) out[y] = v
  }
  return out
}

type EcosRow = { TIME?: string; DATA_VALUE?: string; ITEM_CODE1?: string; ITEM_CODE2?: string | null }

/** ECOS 응답 → { 시점: 값 }. 연간은 "1985", 월간은 "198501" */
export function parseEcos(json: unknown, pick: { item1: string; item2?: string }, cycle: 'A' | 'M' = 'A'): Series {
  const j = json as { StatisticSearch?: { row?: EcosRow[] }; RESULT?: { CODE?: string; MESSAGE?: string } }
  const rows = j.StatisticSearch?.row
  if (!rows) throw new Error(`ECOS 오류 ${j.RESULT?.CODE ?? '?'}: ${j.RESULT?.MESSAGE ?? '알 수 없는 응답'}`)
  const out: Series = {}
  for (const r of rows) {
    if (r.ITEM_CODE1 !== pick.item1) continue
    if (pick.item2 && r.ITEM_CODE2 !== pick.item2) continue
    const v = num(r.DATA_VALUE)
    const ok = cycle === 'A' ? /^\d{4}$/ : /^\d{6}$/
    if (r.TIME && ok.test(r.TIME) && v !== null) out[r.TIME] = v
  }
  return out
}
