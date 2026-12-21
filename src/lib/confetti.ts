const COLORS = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#ffffff']

/** 꽃가루. 라이브러리는 처음 쓸 때 불러온다. both=false면 가운데서 한 번만 */
export function burst(both = true) {
  import('canvas-confetti').then(({ default: confetti }) => {
    const base = { particleCount: both ? 90 : 60, spread: 70, colors: COLORS, disableForReducedMotion: true }
    if (!both) return confetti({ ...base, origin: { x: 0.5, y: 0.4 } })
    confetti({ ...base, origin: { x: 0.2, y: 0.35 }, angle: 60 })
    confetti({ ...base, origin: { x: 0.8, y: 0.35 }, angle: 120 })
  })
}
