import { useEffect, useMemo, useState } from 'react'
import type { RegionData } from '../lib/apt'

type Shape = { name: string; sido: string; d: string; cx: number; cy: number }
type MapData = { w: number; h: number; shapes: Shape[] }

const eok = (v: number) => `${(v / 1e8).toFixed(v >= 1e9 ? 0 : 1)}억`

/** 값(로그)을 0~1로 놓고 남색 → 보라 → 분홍 → 노랑으로 */
function color(t: number): string {
  const stops = [[30, 40, 110], [120, 90, 230], [255, 110, 160], [255, 214, 102]]
  const x = Math.max(0, Math.min(0.999, t)) * (stops.length - 1)
  const i = Math.floor(x)
  const f = x - i
  const c = stops[i].map((v, j) => Math.round(v + (stops[i + 1][j] - v) * f))
  return `rgb(${c.join(',')})`
}

/** 서울 구·경기 시를 34평 값으로 칠한 지도. 연도 막대로 2006년부터 색이 바뀐다. 누르면 그 지역을 고른다 */
export function CapitalMap({ data, selected, maxYear, reduced, onPick }: { data: RegionData; selected: string; maxYear: number; reduced: boolean; onPick: (id: string) => void }) {
  const [map, setMap] = useState<MapData | null>(null)
  const years = useMemo(() => {
    const ys = new Set<number>()
    data.regions.forEach((r) => Object.keys(r.series).forEach((y) => Number(y) <= maxYear && ys.add(Number(y))))
    return [...ys].sort((a, b) => a - b)
  }, [data, maxYear])
  const [year, setYear] = useState(years[years.length - 1])
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    import('../../shared/data/capital-map.json').then((m) => setMap(m.default as MapData))
  }, [])
  useEffect(() => {
    if (!playing) return
    if (year >= years[years.length - 1]) { setPlaying(false); return }
    const t = setTimeout(() => setYear((y) => years[years.indexOf(y) + 1] ?? y), 450)
    return () => clearTimeout(t)
  }, [playing, year, years])

  const byName = useMemo(() => new Map(data.regions.map((r) => [`${r.sido}:${r.name}`, r])), [data])
  // 색 기준은 모든 해의 최소·최대로 고정해서, 해가 지날수록 지도가 점점 뜨거워지게 보인다
  const [lo, hi] = useMemo(() => {
    const all = data.regions.flatMap((r) => Object.values(r.series))
    return [Math.log(Math.min(...all)), Math.log(Math.max(...all))]
  }, [data])
  if (!map) return <div className="cmap-wait" aria-hidden="true" />
  const sel = data.regions.find((r) => r.id === selected)
  const selShape = sel && map.shapes.find((s) => s.sido === sel.sido && s.name === sel.name)

  return (
    <div className="cmap">
      <svg viewBox={`0 0 ${map.w} ${map.h}`} role="img" aria-label={`${year}년 서울·경기 34평 아파트값 지도`}>
        {[...map.shapes].sort((a, b) => Number(sel?.name === a.name && sel?.sido === a.sido) - Number(sel?.name === b.name && sel?.sido === b.sido)).map((s) => {
          const r = byName.get(`${s.sido}:${s.name}`)
          const v = r?.series[year]
          const isSel = r && r.id === selected
          return (
            <path
              key={s.sido + s.name}
              d={s.d}
              className={`cmap-area${r ? ' has' : ''}${isSel ? ' sel' : ''}`}
              style={{ fill: v ? color((Math.log(v) - lo) / (hi - lo)) : '#1b2250' }}
              onClick={() => r && onPick(r.id)}
              tabIndex={r ? 0 : undefined}
              role={r ? 'button' : undefined}
              aria-label={r ? `${s.name} ${v ? eok(v) : '자료 없음'}` : undefined}
              onKeyDown={(e) => { if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onPick(r.id) } }}
            >
              <title>{`${s.name} ${v ? eok(v) : '자료 없음'}`}</title>
            </path>
          )
        })}
        {selShape && sel?.series[year] && (
          <g className="cmap-pin" transform={`translate(${selShape.cx},${selShape.cy})`}>
            <rect x={-46} y={-40} width={92} height={30} rx={8} />
            <text y={-20}>{`${sel.name} ${eok(sel.series[year])}`}</text>
          </g>
        )}
      </svg>
      <div className="cmap-ctl">
        <button type="button" onClick={() => { if (year >= years[years.length - 1]) setYear(years[0]); setPlaying((p) => !p) }} disabled={reduced} aria-label={playing ? '멈춤' : '2006년부터 재생'}>
          {playing ? '⏸' : '▶'}
        </button>
        <input type="range" min={0} max={years.length - 1} value={years.indexOf(year)} onChange={(e) => { setPlaying(false); setYear(years[Number(e.target.value)]) }} aria-label="연도" />
        <b>{year}년</b>
      </div>
      <div className="cmap-legend" aria-hidden="true">
        <span>{eok(Math.exp(lo))}</span>
        <i />
        <span>{eok(Math.exp(hi))}</span>
      </div>
      <p className="apt-note">지역을 누르면 그 지역으로 바뀌어요 · 색은 2006년~{maxYear}년 전체 기준이라 해가 갈수록 뜨거워져요 · 지도: 통계청 SGIS(공공누리 1유형)</p>
    </div>
  )
}
