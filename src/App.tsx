import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import { getSeries } from './api/client'
import { StarField } from './components/StarField'
import { StatCard } from './components/StatCard'
import { Timeline } from './components/Timeline'
import { YearInput } from './components/YearInput'
import { usePlayback } from './hooks/usePlayback'
import { useReducedMotion } from './hooks/useReducedMotion'
import { buildCards, GROUPS, type Group } from './lib/cards'
import { buildStory } from './lib/story'
import type { SeriesResponse } from './lib/types'

// 차트 라이브러리(ECharts)는 무거워서 카드가 뜬 뒤에 따로 불러온다
const HeroChart = lazy(() => import('./components/HeroChart').then((m) => ({ default: m.HeroChart })))
const StoryViewer = lazy(() => import('./components/StoryViewer').then((m) => ({ default: m.StoryViewer })))
const RaceBars = lazy(() => import('./components/RaceBars').then((m) => ({ default: m.RaceBars })))

const MIN_YEAR = 1950

function yearFromUrl(): number | null {
  const y = new URLSearchParams(window.location.search).get('y')
  return y && /^\d{4}$/.test(y) ? Number(y) : null
}

export default function App() {
  const reduced = useReducedMotion()
  const [data, setData] = useState<SeriesResponse | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [year, setYear] = useState<number | null>(yearFromUrl())
  const [storyOpen, setStoryOpen] = useState(false)
  const [tab, setTab] = useState<Group | 'all'>('all')

  useEffect(() => {
    getSeries()
      .then((d) => {
        setData(d)
        setStatus('ready')
      })
      .catch(() => setStatus('error'))
  }, [])

  const maxYear = data?.maxYear ?? new Date().getFullYear() - 1
  const valid = year !== null && year >= MIN_YEAR && year <= maxYear
  const built = useMemo(
    () => (data && valid ? buildCards(data.bundle, year!, data.maxYear) : null),
    [data, valid, year],
  )
  const play = usePlayback(valid ? year! : maxYear, maxYear, reduced)

  // 재생이 끝까지 가면 꽃가루를 한 번 터뜨린다 (동작 줄이기면 생략, 라이브러리는 그때 불러옴)
  const wasPlaying = useRef(false)
  const showing = !!built && valid
  useEffect(() => {
    if (!showing) return
    if (!play.done) {
      wasPlaying.current = true
      return
    }
    if (!wasPlaying.current || reduced) return
    wasPlaying.current = false
    import('canvas-confetti').then(({ default: confetti }) => {
      const colors = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#ffffff']
      confetti({ particleCount: 90, spread: 70, origin: { x: 0.2, y: 0.35 }, angle: 60, colors, disableForReducedMotion: true })
      confetti({ particleCount: 90, spread: 70, origin: { x: 0.8, y: 0.35 }, angle: 120, colors, disableForReducedMotion: true })
    })
  }, [play.done, showing, reduced])

  const pick = (y: number) => {
    setYear(y)
    const u = new URL(window.location.href)
    u.searchParams.set('y', String(y))
    window.history.replaceState(null, '', u)
  }

  const hero = built?.cards.find((c) => c.id === 'births') ?? built?.cards.find((c) => c.id === 'population')
  const badYear = year !== null && !valid
  const shown = built ? (tab === 'all' ? built.cards : built.cards.filter((c) => c.group === tab)) : []
  const gone = built ? (tab === 'all' ? built.missing : built.missing.filter((m) => m.group === tab)) : []
  const tabs: { id: Group | 'all'; label: string }[] = [{ id: 'all', label: '전체' }, ...GROUPS]

  return (
    <div className="app">
      <StarField reducedMotion={reduced} />
      <header className="top">
        <h1>그때 vs 지금</h1>
        <p className="lead">태어난 해를 넣으면, 그해와 지금을 숫자로 비교해 드려요</p>
        <YearInput min={MIN_YEAR} max={maxYear} value={valid ? year : null} onPick={pick} />
        {badYear && <p className="notice">{MIN_YEAR}년부터 {maxYear}년 사이로 입력해 주세요</p>}
      </header>

      {status === 'loading' && valid && <p className="notice">통계를 불러오고 있어요…</p>}
      {status === 'error' && <p className="notice">통계를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.</p>}
      {data && data.failed.length > 0 && <p className="notice">일부 자료를 불러오지 못했어요. 나머지 카드만 보여 드려요.</p>}

      {built && valid && (
        <main className="board">
          <Timeline from={year!} year={play.year} progress={play.progress} done={play.done} onReplay={play.replay} />
          <button type="button" className="story-open" onClick={() => setStoryOpen(true)}>
            인스타용 스토리 만들기
          </button>
          {hero && (
            <Suspense fallback={<div className="hero-chart hero-wait" />}>
              <HeroChart card={hero} year={play.year} />
            </Suspense>
          )}
          <div className="tabs" role="tablist" aria-label="카드 묶음">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={tab === t.id ? 'tab on' : 'tab'}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="cards">
            {shown.map((c, i) => (
              <StatCard key={`${year}-${c.id}`} card={c} year={play.year} yearF={play.yearF} order={i} />
            ))}
          </div>
          {gone.length > 0 && (
            <p className="missing">
              {year}년에는 자료가 없는 카드:{' '}
              {gone.map((m) => (m.from ? `${m.label}(${m.from}년부터)` : m.label)).join(', ')}
            </p>
          )}
          {play.done && (
            <Suspense fallback={null}>
              <RaceBars cards={shown} reduced={reduced} />
            </Suspense>
          )}
        </main>
      )}

      {storyOpen && built && valid && (
        <Suspense fallback={null}>
          <StoryViewer slides={buildStory(built.cards, year!)} year={year!} reduced={reduced} onClose={() => setStoryOpen(false)} />
        </Suspense>
      )}

      <footer className="foot">
        자료: 통계청 KOSIS(국가통계포털), 한국은행 ECOS, 최저임금위원회, 국토교통부, 한국소비자원 참가격, 영화진흥위원회 · '추정' 표시 카드는 물가지수에 지금 가격을 곱해 거꾸로 계산한 값이에요
      </footer>
    </div>
  )
}
