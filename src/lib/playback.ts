/** 처음과 끝이 느린 곡선 */
export function ease(p: number): number {
  const t = Math.min(1, Math.max(0, p))
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
}

export function yearAt(from: number, to: number, p: number): number {
  return Math.round(from + (to - from) * ease(p))
}
