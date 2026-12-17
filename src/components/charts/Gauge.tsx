/** 반원보다 조금 큰 게이지. 그해 위치에 표시를 남기고 지금 값까지 고리가 찬다 */
export function Gauge({ min, max, from, value, color }: { min: number; max: number; from: number; value: number; color: string }) {
  const R = 40
  const C = 50
  const START = 215
  const SWEEP = 250
  const t = (v: number) => Math.max(0, Math.min(1, (v - min) / (max - min)))
  const pt = (a: number) => {
    const r = ((a - 90) * Math.PI) / 180
    return [C + R * Math.cos(r), C + R * Math.sin(r)]
  }
  const arc = (a0: number, a1: number) => {
    const [x0, y0] = pt(a0)
    const [x1, y1] = pt(a1)
    return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${R} ${R} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`
  }
  const a = (v: number) => START + SWEEP * t(v)
  const [mx, my] = pt(a(from))
  return (
    <svg className="gauge" viewBox="0 0 100 96" aria-hidden="true">
      <path d={arc(START, START + SWEEP)} fill="none" stroke="#1b2250" strokeWidth={8} strokeLinecap="round" />
      {t(value) > 0.001 && <path d={arc(START, a(value))} fill="none" stroke={color} strokeWidth={8} strokeLinecap="round" />}
      <circle cx={mx} cy={my} r={3} fill="#070a1a" stroke="#fff" strokeWidth={1.5} />
    </svg>
  )
}
