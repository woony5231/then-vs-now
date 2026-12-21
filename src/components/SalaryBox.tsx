import { useState } from 'react'
import type { Card } from '../lib/cards'
import { salaryView } from '../lib/extras'
import { useCountUp } from '../hooks/useCountUp'

const n0 = (v: number) => Math.round(v).toLocaleString('ko-KR')

/** 한 줄: 숫자가 올라가는 큰 값 + 설명 */
function Line({ value, unit, text, reduced }: { value: number; unit: string; text: string; reduced: boolean }) {
  const v = useCountUp(value, reduced)
  return (
    <li>
      <b>{n0(v)}</b>
      <span className="unit">{unit}</span>
      <span className="what">{text}</span>
    </li>
  )
}

/** 내 월급을 그해 물가로 바꿔 본다. 입력값은 저장하지 않고 화면에서만 계산한다 */
export function SalaryBox({ cards, year, reduced }: { cards: Card[]; year: number; reduced: boolean }) {
  const [text, setText] = useState('')
  const man = Number(text.replace(/[^\d]/g, ''))
  const ok = man > 0 && man < 100000
  const s = ok ? salaryView(cards, man) : null
  const maxBowls = s ? Math.max(s.bowlsNow ?? 0, s.bowlsThen ?? 0, 1) : 1
  return (
    <section className="salary" aria-label="내 월급으로 환산">
      <h2>내 월급으로 환산해 보기</h2>
      <label className="salary-in">
        한 달 월급
        <input inputMode="numeric" maxLength={6} placeholder="300" value={text} onChange={(e) => setText(e.target.value)} aria-label="한 달 월급(만 원)" />
        만 원
      </label>
      <p className="salary-note">입력한 월급은 저장하지 않고 이 화면에서만 계산해요</p>
      {s && (
        <>
          <ul className="salary-lines">
            {s.thenMoney !== null && <Line value={s.thenMoney / 10000} unit="만 원" text={`${year}년 돈으로 치면`} reduced={reduced} />}
            {s.hours !== null && <Line value={s.hours} unit="시간" text="지금 최저시급으로 일하면" reduced={reduced} />}
          </ul>
          {s.bowlsNow !== null && (
            <div className="bowls" aria-label="짜장면 그릇 수 비교">
              <p className="bowls-title">짜장면으로 바꾸면 🍜</p>
              {s.bowlsThen !== null && (
                <div className="bowl-row">
                  <span className="who">{year}년 가격</span>
                  <span className="track"><i className="then" style={{ width: `${(s.bowlsThen / maxBowls) * 100}%` }} /></span>
                  <Count value={s.bowlsThen} reduced={reduced} />
                </div>
              )}
              <div className="bowl-row">
                <span className="who">지금 가격</span>
                <span className="track"><i className="now" style={{ width: `${(s.bowlsNow / maxBowls) * 100}%` }} /></span>
                <Count value={s.bowlsNow} reduced={reduced} />
              </div>
            </div>
          )}
        </>
      )}
    </section>
  )
}

function Count({ value, reduced }: { value: number; reduced: boolean }) {
  const v = useCountUp(value, reduced)
  return <span className="cnt">{n0(v)}그릇</span>
}
