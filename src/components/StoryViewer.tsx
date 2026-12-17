import { useCallback, useEffect, useRef, useState } from 'react'
import type { Slide } from '../lib/story'
import { slideBlob } from '../lib/storyImage'

const DUR = 3200

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** 인스타용 스토리: 휴대폰 화면 모양으로 장이 자동으로 넘어가고, 이미지로 저장·공유할 수 있다 */
export function StoryViewer({ slides, year, reduced, onClose }: { slides: Slide[]; year: number; reduced: boolean; onClose: () => void }) {
  const [cur, setCur] = useState(0)
  const [p, setP] = useState(0)
  const [msg, setMsg] = useState('')
  const t0 = useRef(0)
  const siteUrl = `${window.location.host}/?y=${year}`
  const fileName = (i: number) => `그때vs지금-${year}-${i + 1}.png`

  const go = useCallback((i: number) => {
    setCur(((i % slides.length) + slides.length) % slides.length)
    t0.current = performance.now()
    setP(0)
  }, [slides.length])

  useEffect(() => {
    if (reduced) return
    let raf = 0
    t0.current = performance.now()
    const tick = (t: number) => {
      const q = Math.min(1, (t - t0.current) / DUR)
      setP(q)
      if (q >= 1) {
        setCur((c) => (c + 1) % slides.length)
        t0.current = t
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [reduced, slides.length])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') go(cur + 1)
      if (e.key === 'ArrowLeft') go(cur - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [cur, go, onClose])

  const saveOne = async () => {
    const b = await slideBlob(slides[cur], cur, slides.length, siteUrl)
    if (b) download(b, fileName(cur))
  }
  const saveAll = async () => {
    for (let i = 0; i < slides.length; i++) {
      const b = await slideBlob(slides[i], i, slides.length, siteUrl)
      if (b) download(b, fileName(i))
    }
  }
  const share = async () => {
    const blobs = await Promise.all(slides.map((s, i) => slideBlob(s, i, slides.length, siteUrl)))
    const files = blobs.filter((b): b is Blob => !!b).map((b, i) => new File([b], fileName(i), { type: 'image/png' }))
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean }
    if (nav.share && nav.canShare?.({ files })) {
      try {
        await nav.share({ files, title: '그때 vs 지금', text: `${year}년생의 그때 vs 지금` })
      } catch {
        /* 사용자가 공유 창을 닫음 */
      }
    } else {
      setMsg('이 브라우저는 바로 공유를 지원하지 않아요. 이미지를 저장한 뒤 인스타에 올려 주세요.')
    }
  }

  const s = slides[cur]
  return (
    <div className="story-back" role="dialog" aria-modal="true" aria-label="인스타용 스토리" onClick={onClose}>
      <div className="story-wrap" onClick={(e) => e.stopPropagation()}>
        <div className="phone">
          <div className="story-bars" aria-hidden="true">
            {slides.map((_, i) => (
              <div key={i}><i style={{ width: i < cur ? '100%' : i === cur ? `${(reduced ? 1 : p) * 100}%` : '0' }} /></div>
            ))}
          </div>
          <div className="slide" key={cur}>
            <p className="kicker">{s.kicker}</p>
            <p className="big" style={{ color: s.color }}>{s.big}</p>
            <p className="body">{s.body}</p>
          </div>
          <button type="button" className="tap left" aria-label="이전 장" onClick={() => go(cur - 1)} />
          <button type="button" className="tap right" aria-label="다음 장" onClick={() => go(cur + 1)} />
          <p className="phone-foot">그때 vs 지금 · {siteUrl}</p>
        </div>
        <div className="story-actions">
          <button type="button" onClick={saveOne}>이 장 저장</button>
          <button type="button" onClick={saveAll}>{slides.length}장 모두 저장</button>
          <button type="button" onClick={share}>바로 공유</button>
          <button type="button" onClick={onClose}>닫기</button>
        </div>
        {msg && <p className="story-msg" role="status">{msg}</p>}
      </div>
    </div>
  )
}
