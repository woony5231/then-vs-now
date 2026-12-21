import { indexAt, valueAtYear, type Card } from '../lib/cards'
import { compare } from '../lib/compare'
import { formatCardChange, formatChange, formatValue } from '../lib/format'
import { Gauge } from './charts/Gauge'
import { Pictogram } from './charts/Pictogram'
import { Sparkline } from './charts/Sparkline'

const UNIT: Record<string, string> = { births: '명', tfr: '명', marriages: '쌍', peers: '명' }

/** year: 지금 보여주는 연도(정수), yearF: 재생 중 부드럽게 흐르는 연도(소수) */
export function StatCard({ card, year, yearF = year, order }: { card: Card; year: number; yearF?: number; order: number }) {
  const i = indexAt(card, year)
  const { pos, v } = valueAtYear(card, yearF)
  const v0 = card.values[0]
  const f = card.values.length > 1 ? pos / (card.values.length - 1) : 1
  const ch = compare(v0, v)
  const fmt = (x: number) => formatValue(card.id, x)
  const now = card.id === 'firstMarriage' && card.values2 ? `${v.toFixed(1)}·${card.values2[i].toFixed(1)}세` : fmt(v)
  const then = card.id === 'cpi' ? '1만 원' : card.id === 'soju' ? '1천 원' : card.id === 'firstMarriage' && card.values2 ? `${v0.toFixed(1)}·${card.values2[0].toFixed(1)}세` : fmt(v0)

  return (
    <article className="card" style={{ animationDelay: `${order * 0.08}s` }} aria-label={card.label}>
      <h3 className="card-label">
        {card.label}
        {card.estimate && <span className="tag">추정</span>}
        {card.lateStart && <span className="tag">{card.thenYear}년부터</span>}
      </h3>
      <p className="card-now">
        <span className="v">{now}</span>
        {i > 0 && <span className={`chg ${ch.kind}`}>{card.id === 'cpi' ? `물가 ${formatChange(ch)}` : formatCardChange(card.id, v0, v, ch)}</span>}
      </p>
      <p className="card-then">
        {card.thenYear}년 {then}
        {card.nowYear < year && ` · ${card.nowYear}년 자료가 마지막`}
      </p>
      {card.kind === 'spark' && <Sparkline values={card.values} f={f} color={card.color} />}
      {card.kind === 'pictogram' && <Pictogram ratio={v / v0} color={card.color} unit={UNIT[card.id] ?? ''} />}
      {card.kind === 'gauge' && card.gauge && (
        <Gauge min={card.gauge[0]} max={card.gauge[1]} from={v0} value={v} color={card.color} />
      )}
      <a className="card-src" href={card.source.url} target="_blank" rel="noreferrer">
        출처: {card.source.name}
      </a>
    </article>
  )
}
