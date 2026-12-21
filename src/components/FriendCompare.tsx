import { useState } from 'react'
import type { Card } from '../lib/cards'
import { friendRows } from '../lib/extras'

/** 친구 태어난 해를 넣으면 같은 카드를 나란히 비교한다 */
export function FriendCompare({ mine, myYear, friendYear, friendCards, min, max, onFriend }: {
  mine: Card[]
  myYear: number
  friendYear: number | null
  friendCards: Card[] | null
  min: number
  max: number
  onFriend: (y: number | null) => void
}) {
  const [text, setText] = useState(friendYear ? String(friendYear) : '')
  const [err, setErr] = useState('')
  const rows = friendCards ? friendRows(mine, friendCards).slice(0, 8) : []
  const top = Math.max(0.01, ...rows.flatMap((r) => [r.mineScore, r.theirsScore]))
  const submit = () => {
    const y = Number(text)
    if (!/^\d{4}$/.test(text) || y < min || y > max) return setErr(`${min}~${max} 사이 네 자리로 넣어 주세요`)
    setErr('')
    onFriend(y)
  }
  return (
    <section className="friend" aria-label="친구와 비교">
      <h2>친구와 비교</h2>
      <form className="friend-in" onSubmit={(e) => { e.preventDefault(); submit() }}>
        <input inputMode="numeric" maxLength={4} placeholder="친구는 몇 년생?" value={text} onChange={(e) => setText(e.target.value)} aria-label="친구 태어난 해" />
        <button type="submit">비교</button>
        {friendYear && <button type="button" className="ghost" onClick={() => { setText(''); onFriend(null) }}>지우기</button>}
      </form>
      <p className="friend-err" role="alert">{err}</p>
      {friendYear && rows.length > 0 && (
        <>
          <p className="friend-legend"><span className="me">● 나 {myYear}년생</span><span className="you">● 친구 {friendYear}년생</span></p>
          <ul className="friend-rows">
            {rows.map((r, i) => (
              <li key={r.id} style={{ animationDelay: `${i * 0.06}s` }}>
                <span className="fr-label">{r.label}</span>
                <span className="fr-bars">
                  <span className="fr-bar me"><span className="fr-track"><i style={{ width: `${(r.mineScore / top) * 100}%` }} /></span><em>{r.mine}</em></span>
                  <span className="fr-bar you"><span className="fr-track"><i style={{ width: `${(r.theirsScore / top) * 100}%` }} /></span><em>{r.theirs}</em></span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {friendYear && rows.length === 0 && <p className="friend-err">두 해 모두 자료가 있는 카드가 없어요</p>}
    </section>
  )
}
