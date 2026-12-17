import { wrapText, type Slide } from './story'

export const W = 1080
export const H = 1920

/** 스토리 한 장을 1080×1920 PNG로 그린다 (인스타 스토리 크기) */
export function drawSlide(canvas: HTMLCanvasElement, slide: Slide, index: number, total: number, siteUrl: string) {
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const font = (px: number, weight = 400) => `${weight} ${px}px Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif`

  ctx.fillStyle = '#070a1a'
  ctx.fillRect(0, 0, W, H)
  const glow = (x: number, y: number, r: number, c: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, c)
    g.addColorStop(1, 'rgba(7,10,26,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }
  glow(260, 420, 620, 'rgba(91,60,255,0.28)')
  glow(880, 1500, 560, 'rgba(0,212,255,0.14)')
  // 별: 같은 자리에 그리도록 고정된 의사난수
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  ctx.fillStyle = '#ffffff'
  for (let i = 0; i < 90; i++) {
    ctx.globalAlpha = 0.15 + rnd() * 0.45
    const s = 1.5 + rnd() * 2.5
    ctx.fillRect(rnd() * W, rnd() * H, s, s)
  }
  ctx.globalAlpha = 1

  // 진행 막대
  const gap = 12
  const bw = (W - 120 - gap * (total - 1)) / total
  for (let i = 0; i < total; i++) {
    ctx.fillStyle = i <= index ? '#ffffff' : 'rgba(255,255,255,0.22)'
    ctx.fillRect(60 + i * (bw + gap), 80, bw, 8)
  }

  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#9aa3c7'
  ctx.font = font(48, 500)
  ctx.fillText(slide.kicker, 90, 760)

  ctx.fillStyle = slide.color
  let size = 190
  ctx.font = font(size, 700)
  while (ctx.measureText(slide.big).width > W - 180 && size > 90) {
    size -= 10
    ctx.font = font(size, 700)
  }
  ctx.fillText(slide.big, 84, 760 + size + 20)

  ctx.fillStyle = '#e8ecff'
  ctx.font = font(54)
  const lines = wrapText(slide.body, W - 180, (s) => ctx.measureText(s).width)
  lines.forEach((l, i) => ctx.fillText(l, 90, 760 + size + 150 + i * 84))

  ctx.fillStyle = '#9aa3c7'
  ctx.font = font(38, 500)
  ctx.fillText('그때 vs 지금', 90, H - 150)
  ctx.fillStyle = '#6f79a6'
  ctx.font = font(34)
  ctx.fillText(siteUrl, 90, H - 96)
}

export function slideBlob(slide: Slide, index: number, total: number, siteUrl: string): Promise<Blob | null> {
  const c = document.createElement('canvas')
  drawSlide(c, slide, index, total, siteUrl)
  return new Promise((res) => c.toBlob(res, 'image/png'))
}
