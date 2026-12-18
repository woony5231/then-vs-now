// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { SeriesResponse } from '../src/lib/types'

vi.mock('../src/components/HeroChart', () => ({ HeroChart: ({ card }: { card: { label: string } }) => <div>큰그래프:{card.label}</div> }))
vi.mock('../src/components/RaceBars', () => ({ RaceBars: () => <div>막대경주</div> }))

const src = { name: 'KOSIS', url: 'https://kosis.kr' }
const data: SeriesResponse = {
  maxYear: 2025,
  failed: [],
  bundle: {
    births: { series: { '1985': 655489, '2025': 254341 }, source: src },
    cpi: { series: { '1985': 29.555, '2025': 116.61 }, source: src },
    cars: { series: { '1985': 111, '2024': 2630 }, source: src },
    minWage: { series: { '1988': 462.5, '2025': 10030 }, source: src },
    firstMarriage: { series: { '1990': 27.79, '2025': 33.85 }, source: src },
    firstMarriageW: { series: { '1990': 24.78, '2025': 31.62 }, source: src },
    jjajang: { series: { '1985': 723, '2025': 7500 }, source: src, estimate: true },
    soju: { series: { '1985': 21.801, '2025': 108.48 }, source: src },
    bus: { series: { '1985': 134, '2025': 1500 }, source: src, estimate: true },
  },
}

function mockMatchMedia(reduce: boolean) {
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: q.includes('reduce') ? reduce : false,
    media: q, addEventListener: () => {}, removeEventListener: () => {},
  }))
  window.matchMedia = globalThis.matchMedia as typeof window.matchMedia
}

beforeEach(() => {
  mockMatchMedia(true)
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(data))))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  window.history.replaceState(null, '', '/')
})

async function renderAt(path: string) {
  window.history.replaceState(null, '', path)
  const { default: App } = await import('../src/App')
  render(<App />)
}

describe('묶음 탭', () => {
  it('전체가 기본이고, 생활을 누르면 생활 카드만 남는다', async () => {
    await renderAt('/?y=1985')
    await screen.findByRole('article', { name: '그해 1만 원은 지금' })
    expect(screen.getByRole('tab', { name: '전체' }).getAttribute('aria-selected')).toBe('true')
    fireEvent.click(screen.getByRole('tab', { name: '생활' }))
    expect(screen.getByRole('tab', { name: '생활' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByRole('article', { name: '시내버스 요금' })).toBeTruthy()
    expect(screen.getByRole('article', { name: '자동차 등록 대수' })).toBeTruthy()
    expect(screen.queryByRole('article', { name: '그해 1만 원은 지금' })).toBeNull()
  })
  it('소주는 그해 1천 원 기준으로 보여준다', async () => {
    await renderAt('/?y=1985')
    const soju = await screen.findByRole('article', { name: '소주값 (그해 1천 원이면)' })
    expect(within(soju).getByText('1985년 1천 원')).toBeTruthy()
    expect(within(soju).getByText('약 4,980원')).toBeTruthy()
  })
})

describe('메인 보드', () => {
  it('?y=1985 → 카드와 변화가 보인다 (동작 줄이기면 바로 끝값)', async () => {
    await renderAt('/?y=1985')
    const cpi = await screen.findByRole('article', { name: '그해 1만 원은 지금' })
    expect(within(cpi).getByText('39,500원')).toBeTruthy()
    expect(within(cpi).getByText('물가 3.9배')).toBeTruthy()
    const births = screen.getByRole('article', { name: '그해 태어난 아기' })
    expect(within(births).getByText('61% 줄었어요')).toBeTruthy()
    expect(within(births).getByRole('img', { name: '그해 100명이라면 지금은 39명' })).toBeTruthy()
    expect(screen.getByText('2025')).toBeTruthy()
    expect(screen.getByText('40살이 되던 해')).toBeTruthy()
    expect(await screen.findByText('큰그래프:그해 태어난 아기')).toBeTruthy()
    expect(await screen.findByText('막대경주')).toBeTruthy()
  })

  it('자료가 없는 카드는 시작 연도와 함께 알린다', async () => {
    await renderAt('/?y=1985')
    expect(await screen.findByText(/최저시급\(1988년부터\)/)).toBeTruthy()
    expect(screen.getByText(/첫 결혼 나이 \(남·여\)\(1990년부터\)/)).toBeTruthy()
  })

  it('자동차는 2024년 자료가 마지막이라고 알린다', async () => {
    await renderAt('/?y=1985')
    const cars = await screen.findByRole('article', { name: '자동차 등록 대수' })
    expect(within(cars).getByText(/2024년 자료가 마지막/)).toBeTruthy()
  })

  it('짜장면은 추정 표시', async () => {
    await renderAt('/?y=1985')
    const jj = await screen.findByRole('article', { name: /짜장면/ })
    expect(within(jj).getByText('추정')).toBeTruthy()
    expect(within(jj).getByText('약 7,500원')).toBeTruthy()
  })

  it('이상한 주소 값은 안내만 하고 카드를 그리지 않는다', async () => {
    await renderAt('/?y=2099')
    expect(await screen.findByText('1950년부터 2025년 사이로 입력해 주세요')).toBeTruthy()
    expect(screen.queryByRole('article')).toBeNull()
  })

  it('입력칸 검사: 숫자가 아니면 안내', async () => {
    await renderAt('/')
    fireEvent.change(screen.getByLabelText('태어난 해'), { target: { value: 'abc' } })
    fireEvent.click(screen.getByRole('button', { name: '비교하기' }))
    expect(screen.getByRole('alert').textContent).toBe('숫자 네 자리로 입력해 주세요')
  })

  it('칩을 누르면 그 연도로 바뀌고 주소도 바뀐다', async () => {
    await renderAt('/')
    fireEvent.click(await screen.findByRole('button', { name: '1990년생' }))
    expect(window.location.search).toBe('?y=1990')
    const fm = await screen.findByRole('article', { name: '첫 결혼 나이 (남·여)' })
    expect(within(fm).getByText('33.9·31.6세')).toBeTruthy()
  })

  it('API 실패면 안내 문구', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('x', { status: 500 })))
    await renderAt('/?y=1985')
    expect(await screen.findByText(/통계를 불러오지 못했어요/)).toBeTruthy()
  })

  it('일부 실패면 알린다', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ ...data, failed: ['usd'] }))))
    await renderAt('/?y=1985')
    expect(await screen.findByText(/일부 자료를 불러오지 못했어요/)).toBeTruthy()
  })
})

describe('인스타용 스토리', () => {
  it('버튼을 누르면 스토리가 열리고 Esc로 닫힌다', async () => {
    await renderAt('/?y=1985')
    fireEvent.click(await screen.findByRole('button', { name: '인스타용 스토리 만들기' }))
    const dlg = await screen.findByRole('dialog', { name: '인스타용 스토리' })
    expect(within(dlg).getByText('1985년생 당신')).toBeTruthy()
    fireEvent.click(within(dlg).getByRole('button', { name: '다음 장' }))
    expect(within(dlg).getByText('그때 짜장면 한 그릇')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
