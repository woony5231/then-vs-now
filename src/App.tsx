import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import { getSeries } from './api/client'
import { AptSection } from './components/AptSection'
import { CardDeck } from './components/CardDeck'
import { FriendCompare } from './components/FriendCompare'
import { LifeTimeline } from './components/LifeTimeline'
import { QuizBox } from './components/QuizBox'
import { SalaryBox } from './components/SalaryBox'
import { StarField } from './components/StarField'
import { StatCard } from './components/StatCard'
import { Teaser } from './components/Teaser'
import { Timeline } from './components/Timeline'
import { YearInput } from './components/YearInput'
import { usePlayback } from './hooks/usePlayback'
import { useReducedMotion } from './hooks/useReducedMotion'
import { buildCards, GROUPS, type Group } from './lib/cards'
import { burst } from './lib/confetti'
import { buildQuiz, buildTeasers } from './lib/extras'
import { storyApt } from './lib/aptRegion'
import { buildStory } from './lib/story'
import type { SeriesResponse } from './lib/types'

// 차트 라이브러리(ECharts)는 무거워서 카드가 뜬 뒤에 따로 불러온다
const HeroChart = lazy(() => import('./components/HeroChart').then((m) => ({ default: m.HeroChart })))
const StoryViewer = lazy(() => import('./components/StoryViewer').then((m) => ({ default: m.StoryViewer })))
const RaceBars = lazy(() => import('./components/RaceBars').then((m) => ({ default: m.RaceBars })))

const MIN_YEAR = 1950

function yearFromUrl(key = 'y'): number | null {
  const y = new URLSearchParams(window.location.search).get(key)
  return y && /^\d{1,6}$/.test(y) ? Number(y) : null
}

export default function App() {
  const reduced = useReducedMotion()
  const [data, setData] = useState<SeriesResponse | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [year, setYear] = useState<number | null>(yearFromUrl())
  const [storyOpen, setStoryOpen] = useState(false)
  const [tab, setTab] = useState<Group | 'all'>('all')
  const [salaryText, setSalaryText] = useState('')
  const [friend, setFriend] = useState<number | null>(yearFromUrl('f'))
  // 폰처럼 좁은 화면은 처음부터 한 장씩 넘겨 보기
  const [deck, setDeck] = useState(() => window.matchMedia?.('(max-width: 600px)').matches ?? false)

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
    burst()
  }, [play.done, showing, reduced])

  const pick = (y: number) => {
    setYear(y)
    const u = new URL(window.location.href)
    u.searchParams.set('y', String(y))
    window.history.replaceState(null, '', u)
  }

  const pickFriend = (y: number | null) => {
    setFriend(y)
    const u = new URL(window.location.href)
    if (y) u.searchParams.set('f', String(y))
    else u.searchParams.delete('f')
    window.history.replaceState(null, '', u)
  }
  const friendOk = friend !== null && friend >= MIN_YEAR && friend <= maxYear
  const friendBuilt = useMemo(
    () => (data && friendOk ? buildCards(data.bundle, friend!, data.maxYear) : null),
    [data, friendOk, friend],
  )

  const teasers = useMemo(() => (data ? buildTeasers(data.bundle, data.maxYear) : []), [data])
  // 최근 2년 안에 태어났으면 비교할 시간이 짧다: 퀴즈는 빼고 안내
  const tooRecent = valid && year! >= maxYear - 1
  const quiz = useMemo(() => (built && valid && !tooRecent ? buildQuiz(built.cards, year!) : null), [built, valid, year, tooRecent])
  // 내 나이 타임라인: 짜장면 → 최저시급 → 물가 순으로 자료가 있는 것
  const lifeCard = built ? ['jjajang', 'minWage', 'cpi'].map((id) => built.cards.find((c) => c.id === id)).find((c) => !!c) : undefined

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
        {!valid && !badYear && <Teaser items={teasers} reduced={reduced} onPick={pick} />}
      </header>

      {status === 'loading' && valid && <p className="notice">통계를 불러오고 있어요…</p>}
      {status === 'error' && <p className="notice">통계를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.</p>}
      {data && data.failed.length > 0 && <p className="notice">일부 자료를 불러오지 못했어요. 나머지 카드만 보여 드려요.</p>}

      {built && valid && (
        <main className="board">
          {tooRecent && (
            <p className="recent-note">
              👶 {year}년생은 아직 비교할 시간이 짧아요. 부모님이나 형제의 태어난 해를 넣으면 훨씬 큰 변화를 볼 수 있어요.
              <span className="recent-chips">
                {[1965, 1975, 1985, 1995].map((y) => (
                  <button key={y} type="button" className="chip" onClick={() => pick(y)}>{y}년생으로 보기</button>
                ))}
              </span>
            </p>
          )}
          <nav className="jump" aria-label="바로가기">
            {[['.cards', '🃏 카드'], ['.salary', '💸 월급'], ['.apt', '🏠 아파트'], ['.friend', '👫 친구'], ['.race', '🏁 순위']].map(([sel, label]) => (
              <button key={sel} type="button" className="chip" onClick={() => document.querySelector(sel)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })}>{label}</button>
            ))}
          </nav>
          {quiz && <QuizBox key={year} quiz={quiz} reduced={reduced} />}
          <Timeline from={year!} year={play.year} progress={play.progress} done={play.done} onReplay={play.replay} />
          <button type="button" className="story-open" onClick={() => setStoryOpen(true)}>
            인스타용 스토리 만들기
          </button>
          {hero && (
            <Suspense fallback={<div className="hero-chart hero-wait" />}>
              <HeroChart card={hero} year={play.year} />
            </Suspense>
          )}
          {lifeCard && <LifeTimeline card={lifeCard} birthYear={year!} />}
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
          <div className="view-toggle">
            <button type="button" aria-pressed={deck} onClick={() => setDeck((d) => !d)}>
              {deck ? '▦ 한눈에 모아 보기' : '🃏 한 장씩 넘겨 보기'}
            </button>
          </div>
          {deck ? (
            <CardDeck
              reduced={reduced}
              items={shown.map((c, i) => ({
                key: `${year}-${tab}-${c.id}`,
                node: <StatCard card={c} year={play.year} yearF={play.yearF} order={i} />,
              }))}
            />
          ) : (
            <div className="cards">
              {shown.map((c, i) => (
                <StatCard key={`${year}-${c.id}`} card={c} year={play.year} yearF={play.yearF} order={i} />
              ))}
            </div>
          )}
          {gone.length > 0 && (
            <p className="missing">
              {year}년에는 자료가 없는 카드:{' '}
              {gone.map((m) => (m.from ? `${m.label}(${m.from}년부터)` : m.label)).join(', ')}
            </p>
          )}
          <SalaryBox cards={built.cards} year={year!} reduced={reduced} text={salaryText} setText={setSalaryText} />
          <AptSection
            bundle={data!.bundle}
            cards={built.cards}
            birthYear={year!}
            maxYear={maxYear}
            salaryMan={Math.min(99999, Number(salaryText.replace(/[^\d]/g, '')))}
            reduced={reduced}
          />
          <FriendCompare
            mine={built.cards}
            myYear={year!}
            friendYear={friendOk ? friend : null}
            friendCards={friendBuilt?.cards ?? null}
            min={MIN_YEAR}
            max={maxYear}
            onFriend={pickFriend}
          />
          {play.done && (
            <Suspense fallback={null}>
              <RaceBars cards={shown} reduced={reduced} />
            </Suspense>
          )}
        </main>
      )}

      {storyOpen && built && valid && (
        <Suspense fallback={null}>
          <StoryViewer slides={buildStory(built.cards, year!, data ? storyApt(data.bundle, year!, data.maxYear) : null)} year={year!} reduced={reduced} onClose={() => setStoryOpen(false)} />
        </Suspense>
      )}

      <footer className="foot">
        자료: 통계청 KOSIS(국가통계포털), 한국은행 ECOS, 최저임금위원회, 국토교통부, 한국소비자원 참가격, 영화진흥위원회 · '추정' 표시 카드는 물가지수에 지금 가격을 곱해 거꾸로 계산한 값이에요
      </footer>
    </div>
  )
}
