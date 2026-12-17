/** 그해를 100으로 볼 때 지금 몇이 남았는지 아이콘 100개로 보여준다 */
export function Pictogram({ ratio, color, unit }: { ratio: number; color: string; unit: string }) {
  const keep = Math.max(0, Math.min(100, Math.round(ratio * 100)))
  return (
    <div className="picto" role="img" aria-label={`그해 100${unit}이라면 지금은 ${keep}${unit}`}>
      {Array.from({ length: 100 }, (_, i) => (
        <span key={i} className={i < keep ? 'on' : 'off'} style={i < keep ? { background: color } : undefined} />
      ))}
    </div>
  )
}
