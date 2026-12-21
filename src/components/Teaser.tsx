import { useEffect, useState } from 'react'
import type { Teaser as T } from '../lib/extras'

/** 연도를 넣기 전 첫 화면: 예시가 3초마다 바뀐다. 누르면 그 연도로 바로 본다 */
export function Teaser({ items, reduced, onPick }: { items: T[]; reduced: boolean; onPick: (y: number) => void }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (reduced || items.length < 2) return
    const t = setInterval(() => setI((n) => (n + 1) % items.length), 3000)
    return () => clearInterval(t)
  }, [items.length, reduced])
  if (items.length === 0) return null
  const it = items[i % items.length]
  return (
    <button type="button" className="teaser" onClick={() => onPick(it.year)} aria-label={`${it.year}년생 결과 보기`}>
      <span key={it.year} className="teaser-in">
        <b>{it.year}년생</b>이면 {it.parts.join(' · ')}
      </span>
      <small>눌러서 보기 →</small>
    </button>
  )
}
