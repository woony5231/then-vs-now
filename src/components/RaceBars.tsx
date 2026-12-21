import { useEffect, useMemo, useRef } from 'react'
import { echarts } from './echarts'
import type { Card } from '../lib/cards'
import { formatCardChange } from '../lib/format'

/** 재생이 끝나면 "가장 많이 변한 것" 순위가 막대로 자란다 */
export function RaceBars({ cards, reduced }: { cards: Card[]; reduced: boolean }) {
  const el = useRef<HTMLDivElement>(null)
  const rows = useMemo(
    () =>
      cards
        .filter((c) => Number.isFinite(c.change.ratio) && c.change.ratio > 0)
        .map((c) => ({ c, score: Math.abs(Math.log(c.change.ratio)) }))
        .sort((a, b) => a.score - b.score),
    [cards],
  )

  useEffect(() => {
    if (!el.current || rows.length === 0) return
    const chart = echarts.init(el.current)
    chart.setOption({
      animationDuration: reduced ? 0 : 1800,
      animationDelay: (i: number) => (reduced ? 0 : (rows.length - i) * 140),
      animationEasing: 'cubicOut',
      // containLabel: 긴 이름이 왼쪽에서 잘리지 않게 이름 폭만큼 자리를 잡는다
      grid: { left: 4, right: 90, top: 4, bottom: 4, containLabel: true },
      xAxis: { type: 'value', show: false },
      yAxis: { type: 'category', data: rows.map((r) => r.c.label.replace(/ \(.*\)$/, '')), axisLine: { show: false }, axisTick: { show: false },
        axisLabel: { color: '#c9d0f5', fontSize: 12 } },
      series: [{
        type: 'bar', barWidth: 14,
        data: rows.map((r) => ({
          value: r.score,
          itemStyle: { borderRadius: [0, 7, 7, 0], color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: 'rgba(255,255,255,.06)' }, { offset: 1, color: r.c.color }]) },
        })),
        label: { show: true, position: 'right', color: '#fff', fontSize: 12,
          formatter: (p: { dataIndex: number }) => {
            const c = rows[p.dataIndex].c
            return formatCardChange(c.id, c.values[0], c.values[c.values.length - 1], c.change)
          } },
      }],
    })
    const onResize = () => chart.resize()
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      chart.dispose()
    }
  }, [rows, reduced])

  if (rows.length === 0) return null
  return (
    <section className="race" aria-label="가장 많이 변한 것 순위">
      <h2>가장 많이 변한 것</h2>
      <div ref={el} style={{ height: rows.length * 30 + 10 }} />
    </section>
  )
}
