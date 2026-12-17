/** 작은 꺾은선. f(0~1)만큼 선이 그려지고 점이 따라간다 */
export function Sparkline({ values, f, color }: { values: number[]; f: number; color: string }) {
  const W = 200
  const H = 44
  const mn = Math.min(...values)
  const mx = Math.max(...values)
  const pts = values.map((v, i) => [
    values.length < 2 ? W : (i / (values.length - 1)) * W,
    H - 5 - (mx === mn ? 0.5 : (v - mn) / (mx - mn)) * (H - 10),
  ])
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')
  const i = Math.round(f * (values.length - 1))
  const [cx, cy] = pts[i]
  return (
    <svg className="spark" viewBox={`-4 0 ${W + 8} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={d} fill="none" stroke={color} strokeOpacity={0.22} strokeWidth={2} />
      <path d={d} fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" pathLength={1}
        strokeDasharray={1} strokeDashoffset={1 - f} />
      <circle cx={cx} cy={cy} r={3.6} fill={color} />
    </svg>
  )
}
