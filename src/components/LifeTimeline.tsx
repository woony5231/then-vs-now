import type { Card } from '../lib/cards'
import { lifeMilestones } from '../lib/extras'

const TITLE: Record<string, string> = { jjajang: '짜장면 한 그릇', minWage: '최저시급', cpi: '그해 1만 원의 값' }

/** 내 나이마다 값이 얼마였는지 막대로 보여준다 */
export function LifeTimeline({ card, birthYear }: { card: Card; birthYear: number }) {
  const steps = lifeMilestones(card, birthYear)
  if (steps.length < 2) return null
  const max = Math.max(...steps.map((s) => s.value))
  return (
    <section className="life" aria-label={`내 나이로 본 ${TITLE[card.id] ?? card.label}`}>
      <h2>내 나이로 본 {TITLE[card.id] ?? card.label}</h2>
      <ol className="life-steps">
        {steps.map((s, i) => (
          <li key={s.year} style={{ animationDelay: `${i * 0.12}s` }}>
            <span className="life-v">{s.text}</span>
            <span className="life-bar" aria-hidden="true">
              <i style={{ height: `${Math.max(6, (s.value / max) * 100)}%`, background: card.color, animationDelay: `${i * 0.12}s` }} />
            </span>
            <span className="life-label">{s.label}</span>
            <span className="life-year">{s.year}{s.age > 0 ? ` · ${s.age}살` : ''}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
