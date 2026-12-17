import { useEffect, useRef } from 'react'
import { echarts } from './echarts'
import type { Card } from '../lib/cards'
import { formatValue } from '../lib/format'

/** 맨 위 큰 영역 그래프: 재생에 맞춰 왼쪽부터 그려진다 */
export function HeroChart({ card, year }: { card: Card; year: number }) {
  const el = useRef<HTMLDivElement>(null)
  const chart = useRef<ReturnType<typeof echarts.init> | null>(null)

  useEffect(() => {
    if (!el.current) return
    const c = echarts.init(el.current, undefined, { renderer: 'canvas' })
    chart.current = c
    const onResize = () => c.resize()
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      c.dispose()
    }
  }, [])

  useEffect(() => {
    const c = chart.current
    if (!c) return
    const n = Math.max(1, Math.min(card.values.length, year - card.thenYear + 1))
    const axis = { axisLine: { lineStyle: { color: '#2a3370' } }, axisLabel: { color: '#9aa3c7', fontSize: 11 }, splitLine: { lineStyle: { color: '#161d45' } } }
    c.setOption({
      animation: false,
      grid: { left: 52, right: 16, top: 18, bottom: 26 },
      tooltip: { trigger: 'axis', valueFormatter: (v: number) => formatValue(card.id, v) },
      xAxis: { type: 'category', data: card.years.map(String), boundaryGap: false, ...axis },
      yAxis: { type: 'value', min: 0, max: Math.ceil(Math.max(...card.values) * 1.08), ...axis,
        axisLabel: { ...axis.axisLabel, formatter: (v: number) => (v >= 10000 ? `${Math.round(v / 10000)}만` : String(v)) } },
      series: [{
        type: 'line', data: card.values.slice(0, n), smooth: true, symbol: 'none',
        lineStyle: { width: 3, color: '#9fb8ff', shadowBlur: 12, shadowColor: 'rgba(122,140,255,.55)' },
        areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(122,140,255,.5)' }, { offset: 1, color: 'rgba(122,140,255,0)' }]) },
      }],
    })
  }, [card, year])

  return (
    <section className="hero-chart" aria-label={`${card.label} 그래프`}>
      <h2>{card.thenYear}년부터 지금까지, {card.label}</h2>
      <div ref={el} className="hero-canvas" />
    </section>
  )
}
