/**
 * 구·시별 아파트 실거래가 수집 (PC에서 직접 실행, 사이트는 결과 파일만 쓴다)
 *   node scripts/apt-collect.ts            ← 받을 만큼 받고, 하루 한도에 걸리면 멈춘다. 다시 실행하면 이어서
 *   node scripts/apt-collect.ts --build    ← 받은 것만으로 shared/data/apt-regions.json 만들기
 * 키는 .dev.vars 의 MOLIT_KEY 에서만 읽고 화면·파일에 남기지 않는다.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { ApiError, parsePage, yearly84, type Deal } from './apt-agg.ts'
import { REGION_DEFS } from './apt-regions.ts'

const START = 2006
const CACHE = '.cache/apt'
const OUT = 'shared/data/apt-regions.json'
// 활용신청한 서비스에 따라 둘 중 하나가 열린다: 기본 자료 / 상세 자료
const ENDPOINTS = [
  'https://apis.data.go.kr/1613000/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade',
  'https://apis.data.go.kr/1613000/RTMSDataSvcAptTradeDev/getRTMSDataSvcAptTradeDev',
]
let URL_BASE = ENDPOINTS[0]

function readKey(): string {
  const txt = existsSync('.dev.vars') ? readFileSync('.dev.vars', 'utf8') : ''
  const k = txt.match(/^\s*MOLIT_KEY\s*=\s*"?([^"\r\n]+)"?/m)?.[1]?.trim()
  if (!k || k.includes('실제')) throw new Error('.dev.vars 에 MOLIT_KEY 가 없어요')
  return k
}

/** 다 끝난 달인지 (이번 달은 아직 신고가 들어오는 중이라 매번 다시 받는다) */
function months(): string[] {
  const now = new Date()
  const last = now.getFullYear() * 12 + now.getMonth() - 1 // 지난달까지
  const out: string[] = []
  for (let m = START * 12; m <= last; m++) out.push(`${Math.floor(m / 12)}${String((m % 12) + 1).padStart(2, '0')}`)
  return out
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function fetchMonth(key: string, code: string, ym: string): Promise<Deal[]> {
  const deals: Deal[] = []
  for (let page = 1; page < 50; page++) {
    const q = new URLSearchParams({ LAWD_CD: code, DEAL_YMD: ym, pageNo: String(page), numOfRows: '1000' })
    let xml = ''
    for (let t = 0; t < 6; t++) {
      try {
        const r = await fetch(`${URL_BASE}?serviceKey=${encodeURIComponent(key)}&${q}`)
        xml = await r.text()
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        break
      } catch (e) {
        if (t === 5) throw new Error(`요청 실패 ${code} ${ym}: ${(e as Error).message.replaceAll(key, '***')}`)
        await sleep(Math.min(30000, 1000 * 2 ** t))
      }
    }
    const p = parsePage(xml)
    deals.push(...p.deals)
    if (page * 1000 >= p.total) break
  }
  return deals
}

async function collect() {
  const key = readKey()
  mkdirSync(CACHE, { recursive: true })
  // 어느 서비스가 열려 있는지 강남구 한 달로 먼저 확인
  let ok = false
  for (const ep of ENDPOINTS) {
    URL_BASE = ep
    try { await fetchMonth(key, '11680', '202401'); ok = true; break } catch (e) { console.log(`${ep.split('/')[4]}: ${(e as Error).message}`) }
  }
  if (!ok) throw new Error('두 서비스 모두 열리지 않았어요. 활용신청 승인과 키를 확인해 주세요')
  console.log(`사용: ${URL_BASE.split('/')[4]}`)
  if (process.argv.includes('--probe')) {
    const d = await fetchMonth(key, '11680', '202401')
    console.log(`확인: 강남구 2024년 1월 거래 ${d.length}건`)
    return false
  }
  const codes = [...new Set(REGION_DEFS.flatMap((r) => r.codes))]
  const todo = codes.flatMap((c) => months().map((ym) => [c, ym] as const)).filter(([c, ym]) => !existsSync(`${CACHE}/${c}-${ym}.json`))
  console.log(`남은 요청 ${todo.length}건 (지역코드 ${codes.length}개, ${START}년~지난달)`)
  let done = 0
  let failStreak = 0
  let skipped = 0
  for (const [c, ym] of todo) {
    try {
      const deals = await fetchMonth(key, c, ym)
      writeFileSync(`${CACHE}/${c}-${ym}.json`, JSON.stringify(deals.map((d) => [d.year, d.area, d.price])))
    } catch (e) {
      if (e instanceof ApiError && e.limited) { console.log(`오늘 요청 한도에 걸렸어요. 내일 다시 실행하면 이어서 받아요. (이번에 ${done}건)`); return false }
      // 네트워크가 잠깐 끊긴 건 건너뛰고 다음 실행 때 다시 받는다. 연달아 많이 실패하면 멈춘다
      console.log(`건너뜀: ${(e as Error).message}`)
      if (++failStreak >= 20) { console.log('연달아 20번 실패해서 멈췄어요. 인터넷 연결을 확인한 뒤 다시 실행하면 이어서 받아요.'); return false }
      skipped++
      continue
    }
    failStreak = 0
    if (++done % 200 === 0) console.log(`${done}/${todo.length}`)
    await sleep(60)
  }
  if (skipped) { console.log(`받은 ${done}건, 건너뛴 ${skipped}건. 다시 실행하면 건너뛴 것만 받아요.`); return false }
  console.log(`다 받았어요 (${done}건)`)
  return true
}

function build() {
  const ms = months()
  const load = (c: string): Deal[] =>
    ms.flatMap((ym) => {
      const f = `${CACHE}/${c}-${ym}.json`
      return existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as [number, number, number][]).map(([year, area, price]) => ({ year, area, price })) : []
    })
  const regions = REGION_DEFS.map((r) => ({ id: r.id, sido: r.sido, name: r.name, series: yearly84(r.codes.flatMap(load)) }))
  const all = (sido: string) => yearly84(REGION_DEFS.filter((r) => r.sido === sido).flatMap((r) => r.codes.flatMap(load)))
  const body = {
    note: '국토교통부 아파트 매매 실거래가. 연도별 전용 ㎡당 중위 거래가 × 84㎡ (원). 해제 거래 제외, 거래 30건 미만인 해는 뺌',
    source: { name: '국토교통부 아파트 매매 실거래가 (공공데이터포털)', url: 'https://www.data.go.kr/data/15126469/openapi.do' },
    updated: new Date().toISOString().slice(0, 10),
    totals: { 서울: all('서울'), 경기: all('경기') },
    regions: regions.filter((r) => Object.keys(r.series).length > 0),
  }
  writeFileSync(OUT, JSON.stringify(body))
  console.log(`${OUT} 저장: 지역 ${body.regions.length}곳`)
}

const onlyBuild = process.argv.includes('--build')
if (onlyBuild || (await collect())) build()
