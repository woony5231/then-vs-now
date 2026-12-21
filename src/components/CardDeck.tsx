import { useEffect, useRef, useState, type ReactNode } from 'react'

/** 카드를 한 장씩 옆으로 넘겨 본다. 가운데 카드만 크게, 아래 점과 화살표로 위치 표시 */
export function CardDeck({ items, reduced }: { items: { key: string; node: ReactNode }[]; reduced: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  useEffect(() => {
    setAt(0)
    ref.current?.scrollTo({ left: 0 })
  }, [items.length])
  const onScroll = () => {
    const el = ref.current
    if (!el) return
    const mid = el.scrollLeft + el.clientWidth / 2
    let best = 0
    let dist = Infinity
    Array.from(el.children).forEach((c, i) => {
      const h = c as HTMLElement
      const d = Math.abs(h.offsetLeft + h.offsetWidth / 2 - mid)
      if (d < dist) { dist = d; best = i }
    })
    setAt(best)
  }
  const go = (i: number) => {
    const el = ref.current
    const c = el?.children[Math.max(0, Math.min(items.length - 1, i))] as HTMLElement | undefined
    if (!el || !c) return
    el.scrollTo({ left: c.offsetLeft - (el.clientWidth - c.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' })
  }
  return (
    <>
      <div className="cards swipe" ref={ref} onScroll={onScroll} aria-roledescription="넘겨 보기">
        {items.map((it, i) => (
          <div key={it.key} className={i === at ? 'slot is-active' : 'slot'} aria-hidden={i !== at}>
            {it.node}
          </div>
        ))}
      </div>
      <div className="swipe-nav">
        <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="이전 카드">‹</button>
        <span className="swipe-bar" aria-hidden="true"><i style={{ width: `${((at + 1) / items.length) * 100}%` }} /></span>
        <span className="swipe-count">{at + 1} / {items.length}</span>
        <button type="button" onClick={() => go(at + 1)} disabled={at === items.length - 1} aria-label="다음 카드">›</button>
      </div>
    </>
  )
}
