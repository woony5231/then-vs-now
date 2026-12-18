import { useId } from 'react'

type Pt = [number, number]

/**
 * 점들을 지나는 부드러운 곡선의 기울기(모노톤 3차, Fritsch–Carlson).
 * 값이 오르다 내리는 곳에서 곡선이 위아래로 튀어나가지 않게 한다.
 */
function slopes(pts: Pt[]): number[] {
  const n = pts.length
  const d = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0]))
  const m = pts.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : (d[i - 1] + d[i]) / 2))
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0
      m[i + 1] = 0
      continue
    }
    const a = m[i] / d[i]
    const b = m[i + 1] / d[i]
    const s = a * a + b * b
    if (s > 9) {
      const t = 3 / Math.sqrt(s)
      m[i] = t * a * d[i]
      m[i + 1] = t * b * d[i]
    }
  }
  return m
}

/** 부드러운 곡선 경로(d)와, 0~1 위치의 점 좌표를 구하는 함수 */
export function smoothPath(pts: Pt[]): { d: string; at: (f: number) => Pt } {
  if (pts.length < 2) {
    const p = pts[0] ?? [0, 0]
    return { d: `M${p[0]} ${p[1]}`, at: () => p }
  }
  const m = slopes(pts)
  const f1 = (v: number) => v.toFixed(1)
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i]
    const [x1, y1] = pts[i + 1]
    const h = (x1 - x0) / 3
    d += ` C${f1(x0 + h)} ${f1(y0 + m[i] * h)} ${f1(x1 - h)} ${f1(y1 - m[i + 1] * h)} ${f1(x1)} ${f1(y1)}`
  }
  const at = (f: number): Pt => {
    const x = pts[0][0] + Math.max(0, Math.min(1, f)) * (pts[pts.length - 1][0] - pts[0][0])
    let i = 0
    while (i < pts.length - 2 && x > pts[i + 1][0]) i++
    const [x0, y0] = pts[i]
    const [x1, y1] = pts[i + 1]
    const w = x1 - x0
    const t = w === 0 ? 0 : (x - x0) / w
    // 3차 에르미트 보간: 곡선 위의 점
    const t2 = t * t
    const t3 = t2 * t
    const y = (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * w * m[i] + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * w * m[i + 1]
    return [x, y]
  }
  return { d, at }
}

/** 작은 곡선 그래프. f(0~1)만큼 왼쪽부터 선이 드러나고 점이 곡선을 따라간다 */
export function Sparkline({ values, f, color }: { values: number[]; f: number; color: string }) {
  const W = 200
  const H = 44
  const clip = useId()
  const mn = Math.min(...values)
  const mx = Math.max(...values)
  const pts: Pt[] = values.map((v, i) => [
    values.length < 2 ? W : (i / (values.length - 1)) * W,
    H - 5 - (mx === mn ? 0.5 : (v - mn) / (mx - mn)) * (H - 10),
  ])
  const { d, at } = smoothPath(pts)
  const [cx, cy] = at(f)
  return (
    <svg className="spark" viewBox={`-4 0 ${W + 8} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <rect x={-4} y={0} width={Math.max(0, cx + 4)} height={H} />
        </clipPath>
      </defs>
      <path d={d} fill="none" stroke={color} strokeOpacity={0.22} strokeWidth={2} />
      <path d={d} fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" clipPath={`url(#${clip})`} />
      <circle cx={cx} cy={cy} r={3.6} fill={color} />
    </svg>
  )
}
