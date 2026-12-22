import { lazy, Suspense, useState } from 'react'
import type { Card } from '../lib/cards'
import { initialRegion, REGION_DATA as DATA } from '../lib/aptRegion'
import { APT_REF, aptRace, aptView, incomeYears, regionBars, rentView, TOP, type RegionKey, yearsToBuy } from '../lib/apt'
import { lifeMilestones } from '../lib/extras'
import { formatValue } from '../lib/format'
import type { SeriesBundle } from '../lib/types'
import { useCountUp } from '../hooks/useCountUp'

const CapitalMap = lazy(() => import('./CapitalMap').then((m) => ({ default: m.CapitalMap })))
const eokText = (v: number) => formatValue('apt', v)
const fx = (v: number) => (v >= 10 ? Math.round(v).toLocaleString('ko-KR') : v.toFixed(1))

function Big({ value, reduced }: { value: number; reduced: boolean }) {
  return <>{eokText(useCountUp(value, reduced, 1200))}</>
}

/** 아파트값 그때 vs 지금: 지역 고르기, 집 사려면 몇 년, 다른 물가와 경주, 내 나이별 값 */
export function AptSection({ bundle, cards, birthYear, maxYear, salaryMan, reduced }: {
  bundle: SeriesBundle
  cards: Card[]
  birthYear: number
  maxYear: number
  salaryMan: number
  reduced: boolean
}) {
  const [top, setTopState] = useState<RegionKey>(() => initialRegion().top)
  const [sub, setSubState] = useState<RegionKey>(() => initialRegion().sub)
  // 고른 지역은 주소(?r=)에 남겨서 링크로 공유해도 그대로 보이게 한다
  const remember = (key: RegionKey) => {
    const u = new URL(window.location.href)
    if (key === 'seoul') u.searchParams.delete('r')
    else u.searchParams.set('r', key)
    window.history.replaceState(null, '', u)
  }
  const setSub = (k: RegionKey) => { setSubState(k); remember(k || top) }
  const region = sub || top
  const v = aptView(bundle, region, birthYear, maxYear, DATA)
  if (!aptView(bundle, 'seoul', birthYear, maxYear) && !aptView(bundle, 'all', birthYear, maxYear)) return null
  const tops = TOP.filter((t) => t.id !== 'gg' || !!DATA?.totals['경기'])
  const sido = TOP.find((t) => t.id === top)?.sido
  const subs = DATA && sido ? DATA.regions.filter((r) => r.sido === sido) : []
  const bars = regionBars(DATA, region, maxYear)
  const rent = rentView(DATA, region, maxYear)
  const barMax = Math.max(1, ...bars.map((b) => b.value))
  const gni = cards.find((c) => c.id === 'gni')
  const inc = v ? incomeYears(v, gni) : null
  const nowPrice = v ? v.values[v.values.length - 1] : 0
  const mine = v?.priced && salaryMan > 0 ? yearsToBuy(nowPrice, salaryMan * 10000 * 12) : null
  const race = v ? aptRace(v, cards) : []
  const raceTop = Math.max(1, ...race.map((r) => r.ratio))
  const lifeCard: Card | null = v
    ? { id: 'apt', label: '아파트', color: '#ff7aa2', kind: 'spark', group: 'money', thenYear: v.start, nowYear: v.now, years: v.years, values: v.values,
        change: { ratio: v.ratio, diffPct: (v.ratio - 1) * 100, kind: 'up' }, source: APT_REF.source, estimate: true }
    : null
  const life = lifeCard ? lifeMilestones(lifeCard, birthYear) : []
  const lifeMax = Math.max(1, ...life.map((m) => m.value))
  const yMax = Math.max(1, inc?.before ?? 0, inc?.now ?? 0, mine ?? 0)

  return (
    <section className="apt" aria-label="아파트값 그때 vs 지금">
      <div className="apt-head">
        <h2>🏠 아파트값 그때 vs 지금</h2>
        <div className="apt-regions" role="tablist" aria-label="지역">
          {tops.map((r) => (
            <button key={r.id} type="button" role="tab" aria-selected={top === r.id} className={top === r.id ? 'chip on' : 'chip'} onClick={() => { setTopState(r.id); setSubState(''); remember(r.id) }}>
              {r.label}
            </button>
          ))}
        </div>
      </div>
      {subs.length > 0 && (
        <label className="apt-sub">
          <span>{sido === '서울' ? '구' : '시'} 고르기</span>
          <select value={sub} onChange={(e) => setSub(e.target.value)} aria-label={`${sido} ${sido === '서울' ? '구' : '시'} 고르기`}>
            <option value="">{sido} 전체</option>
            {subs.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </label>
      )}
      {!v ? (
        <p className="apt-note">이 지역은 자료가 없어요</p>
      ) : (
        <>
          <div className="apt-hero" key={region}>
            <div>
              <p className="apt-y">{v.start}년{v.lateStart && <span className="tag">{v.start}년부터 자료</span>}</p>
              <p className="apt-v then">{eokText(v.values[0])}</p>
            </div>
            <span className="apt-arrow" aria-hidden="true">→</span>
            <div>
              <p className="apt-y">지금 ({v.now}년)</p>
              <p className="apt-v now"><Big value={nowPrice} reduced={reduced} /></p>
            </div>
            <span className="apt-x">{fx(v.ratio)}배</span>
          </div>
          <p className="apt-note">
            {v.kind === 'kb'
              ? `서울 아파트 평균 매매가 추정 · ${APT_REF.year}년 12월 KB 평균 15억 810만 원에 지수를 거꾸로 곱한 값`
              : v.kind === 'deal'
                ? `전용 84㎡(34평)로 맞춘 실거래 중위 가격 · ${v.firstReal}년부터는 국토부 실거래가${v.start < (v.firstReal ?? 0) ? `, 그 전은 ${v.label.startsWith('서울') ? '서울' : '전국'} 지수로 거꾸로 계산한 추정` : ''}`
                : `전국은 실제 가격 대신 "그해 1억짜리 아파트가 지금은 얼마"로 보여 드려요`}
          </p>

          {v.priced && (inc || mine) && (
            <div className="apt-block">
              <h3>⏳ 월급을 한 푼도 안 쓰고 모으면 몇 년?</h3>
              {inc && (
                <>
                  <Row label={`${v.start}년 평균 소득`} years={inc.before} max={yMax} cls="then" reduced={reduced} />
                  <Row label="지금 평균 소득" years={inc.now} max={yMax} cls="now" reduced={reduced} />
                </>
              )}
              {mine !== null ? (
                <Row label={`내 월급 ${salaryMan.toLocaleString('ko-KR')}만 원`} years={mine} max={yMax} cls="mine" reduced={reduced} />
              ) : (
                <p className="apt-note">위 "내 월급으로 환산해 보기"에 월급을 넣으면 내 기준도 보여 드려요</p>
              )}
              <p className="apt-note">평균 소득은 1인당 국민총소득(1년)이에요</p>
            </div>
          )}

          {DATA && (
            <div className="apt-block">
              <h3>🗺️ 서울·경기 34평 아파트값 지도</h3>
              <Suspense fallback={<div className="cmap-wait" aria-hidden="true" />}>
                <CapitalMap
                  data={DATA}
                  selected={sub}
                  maxYear={maxYear}
                  reduced={reduced}
                  onPick={(id) => {
                    const r = DATA!.regions.find((x) => x.id === id)!
                    const t = r.sido === '서울' ? 'seoul' : 'gg'
                    setTopState(t)
                    setSubState(id)
                    remember(id)
                  }}
                />
              </Suspense>
            </div>
          )}
          {race.length > 1 && (
            <div className="apt-block">
              <h3>🏁 {v.start}년부터 지금까지 몇 배 올랐나</h3>
              <ul className="apt-race">
                {race.map((r, i) => (
                  <li key={r.id} className={r.id === 'apt' ? 'me' : ''} style={{ animationDelay: `${i * 0.08}s` }}>
                    <span className="ar-label">{r.label}</span>
                    <span className="ar-track"><i style={{ width: `${(r.ratio / raceTop) * 100}%`, background: r.color, animationDelay: `${i * 0.08}s` }} /></span>
                    <b>{fx(r.ratio)}배</b>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {life.length > 1 && (
            <div className="apt-block">
              <h3>🎂 내 나이로 본 {v.label} 아파트값</h3>
              <ol className="life-steps">
                {life.map((m, i) => (
                  <li key={m.year} style={{ animationDelay: `${i * 0.12}s` }}>
                    <span className="life-v">{eokText(m.value).replace(' 원', '')}</span>
                    <span className="life-bar" aria-hidden="true">
                      <i style={{ height: `${Math.max(6, (m.value / lifeMax) * 100)}%`, background: 'linear-gradient(180deg, #ff9ec0, #ff7aa2)', animationDelay: `${i * 0.12}s` }} />
                    </span>
                    <span className="life-label">{m.label}</span>
                    <span className="life-year">{m.year}{m.age > 0 ? ` · ${m.age}살` : ''}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {bars.length > 1 && (
            <div className="apt-block">
              <h3>📍 같은 34평이면 어디가 얼마? ({maxYear}년)</h3>
              <ul className="apt-race">
                {bars.map((b, i) => (
                  <li key={b.label} className={b.me ? 'me' : ''} style={{ animationDelay: `${i * 0.08}s` }}>
                    <span className="ar-label">{b.label}</span>
                    <span className="ar-track"><i style={{ width: `${(b.value / barMax) * 100}%`, background: b.me ? '#ff7aa2' : '#7aa7f7', animationDelay: `${i * 0.08}s` }} /></span>
                    <b>{eokText(b.value).replace(' 원', '').replace('약 ', '')}</b>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {rent && (
            <div className="apt-block">
              <h3>🔑 사지 않고 전세로 살면? ({rent.label}, 34평)</h3>
              <div className="rent-grid">
                <div><span>{rent.firstYear}년 전세</span><b>{eokText(rent.first).replace(' 원', '')}</b></div>
                <div className="now"><span>{rent.year}년 전세</span><b>{eokText(rent.now).replace(' 원', '')}</b></div>
                {rent.pct !== null && (
                  <div><span>매매가의</span><b>{rent.pct}%</b></div>
                )}
              </div>
              {rent.pct !== null && (
                <div className="rent-bar" aria-hidden="true">
                  <i style={{ width: `${Math.min(100, rent.pct)}%` }} />
                  <span>전세 {rent.pct}%</span>
                </div>
              )}
              <p className="apt-note">
                {rent.firstYear}년보다 {(rent.now / rent.first).toFixed(1)}배가 됐어요.
                {rent.firstPct !== null && rent.pct !== null && ` 전세가율(매매가 대비 전세 비율)은 ${rent.firstPct}% → ${rent.pct}%예요.`}
                {' '}월세 없는 전세 계약만, 전용 84㎡로 맞춘 중위 보증금이에요.
              </p>
            </div>
          )}
          <a className="card-src" href={v.kind === 'deal' ? DATA!.source.url : v.kind === 'kb' ? APT_REF.source.url : 'https://ecos.bok.or.kr'} target="_blank" rel="noreferrer">
            출처: {v.kind === 'deal' ? `${DATA!.source.name}${rent && DATA!.rentSource ? ` · ${DATA!.rentSource.name}` : ''} · 한국은행 ECOS 주택매매가격지수(KB)` : `한국은행 ECOS 주택매매가격지수(KB)${v.kind === 'kb' ? ` × ${APT_REF.source.name}` : ''}`}
          </a>
        </>
      )}
    </section>
  )
}

function Row({ label, years, max, cls, reduced }: { label: string; years: number; max: number; cls: string; reduced: boolean }) {
  const y = useCountUp(years, reduced, 1000)
  return (
    <div className="apt-row">
      <span className="who">{label}</span>
      <span className="track"><i className={cls} style={{ width: `${(years / max) * 100}%` }} /></span>
      <b>{y.toFixed(1)}년</b>
    </div>
  )
}
