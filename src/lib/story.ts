import type { Card } from './cards'
import { formatChange, formatValue } from './format'

export type Slide = { kicker: string; big: string; body: string; color: string }

const last = (c: Card) => c.values[c.values.length - 1]
const first = (c: Card) => c.values[0]

/** 만 명 단위 짧은 표기: 65만 / 25만 */
function shortMan(v: number, unit: string): string {
  return `${Math.round(v / 10000).toLocaleString('ko-KR')}만 ${unit}`
}

/** 몇 사람에 자동차 한 대꼴인지 (소수 첫째 자리) */
export function peoplePerCar(population: number, carsMan: number): number {
  return Math.round((population / (carsMan * 10000)) * 10) / 10
}

/** 그 연도 카드들로 스토리 최대 5장을 만든다. 자료가 없는 카드는 건너뛴다 */
/** 스토리용 아파트 정보 (AptView에서 필요한 것만) */
export type StoryApt = { label: string; from: number; to: number; ratio: number; lateStart: boolean; kind: string }
/** 원 → 3.2억 / 26억 */
const eokShort = (won: number) => `${(won / 1e8).toFixed(won >= 1e9 ? 0 : 1)}억`

export function buildStory(cards: Card[], year: number, apt: StoryApt | null = null): Slide[] {
  // 태어난 해보다 뒤부터 시작하는 카드는 "그해/당신 때" 문장과 맞지 않아 쓰지 않는다
  const by = (id: string) => cards.find((c) => c.id === id && !c.lateStart)
  const out: Slide[] = []
  const births = by('births')
  out.push({
    kicker: `${year}년생 당신`,
    big: String(year),
    body: births
      ? `그해 이 나라에서 ${formatValue('births', first(births))}이 함께 태어났어요.`
      : '그해와 지금, 무엇이 달라졌는지 볼까요?',
    color: '#c9b8ff',
  })

  const jj = by('jjajang')
  if (jj) {
    out.push({
      kicker: '그때 짜장면 한 그릇',
      big: formatValue('jjajang', first(jj)),
      body: `지금은 ${formatValue('jjajang', last(jj))}. ${formatChange(jj.change)}가 됐어요.`,
      color: '#f4a261',
    })
  } else {
    const w = by('minWage') ?? by('cpi')
    if (w) {
      out.push({
        kicker: w.id === 'minWage' ? '그때 최저시급' : '그해 1만 원은 지금',
        big: w.id === 'minWage' ? formatValue('minWage', first(w)) : formatValue('cpi', last(w)),
        body: w.id === 'minWage' ? `지금은 ${formatValue('minWage', last(w))}. ${formatChange(w.change)}가 됐어요.` : `물가가 ${formatChange(w.change)}가 됐어요.`,
        color: '#e9c46a',
      })
    }
  }

  if (apt && !apt.lateStart && apt.ratio > 1) {
    out.push({
      kicker: `그때 ${apt.label.endsWith('아파트') ? apt.label : apt.label + ' 아파트'} (34평)`,
      big: eokShort(apt.from),
      body: `지금은 약 ${eokShort(apt.to)}. ${apt.ratio >= 10 ? Math.round(apt.ratio) : apt.ratio.toFixed(1)}배가 됐어요.${apt.kind === 'deal' && year < 2006 ? ' (2006년 전은 추정)' : ''}`,
      color: '#ff7aa2',
    })
  }

  if (births && births.change.kind === 'down') {
    const pct = Math.round((last(births) / first(births)) * 100)
    out.push({
      kicker: '지금 한 해에 태어나는 아기',
      big: shortMan(last(births), '명'),
      body: `당신 때의 ${pct}%예요. ${formatChange(births.change)}.`,
      color: '#7aa7f7',
    })
  }

  const cars = by('cars')
  const pop = by('population')
  if (cars && cars.change.kind === 'up') {
    const ppc = pop ? peoplePerCar(last(pop), last(cars)) : null
    out.push({
      kicker: '자동차는',
      big: formatChange(cars.change),
      body: `${formatValue('cars', first(cars))}에서 ${formatValue('cars', last(cars))}로.${ppc ? ` 지금은 약 ${ppc}명에 한 대꼴이에요.` : ''}`,
      color: '#b39dff',
    })
  }

  const life = by('lifeExp')
  if (life) {
    const gain = Math.round((last(life) - first(life)) * 10) / 10
    out.push({
      kicker: '기대수명',
      big: formatValue('lifeExp', last(life)),
      body: `당신이 태어날 땐 ${formatValue('lifeExp', first(life))}였어요. ${gain}년이 늘었어요.`,
      color: '#4fd1c5',
    })
  }
  return out.slice(0, 6)
}

/** 글자를 maxWidth에 맞게 줄바꿈한다 (한글은 글자 단위, 띄어쓰기 우선) */
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const tryLine = line ? `${line} ${word}` : word
    if (measure(tryLine) <= maxWidth) {
      line = tryLine
      continue
    }
    if (line) lines.push(line)
    // 한 단어가 너무 길면 글자 단위로 자른다
    let piece = ''
    for (const ch of word) {
      if (measure(piece + ch) > maxWidth && piece) {
        lines.push(piece)
        piece = ch
      } else piece += ch
    }
    line = piece
  }
  if (line) lines.push(line)
  return lines
}
