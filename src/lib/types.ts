/** 연도(문자열 "1985") → 값 */
export type Series = Record<string, number>

export type CardId =
  | 'births' | 'lifeExp' | 'tfr' | 'marriages' | 'population' | 'elderly'
  | 'firstMarriage' | 'firstMarriageW' | 'cpi' | 'usd' | 'minWage' | 'cars' | 'jjajang'
  | 'ramen' | 'soju' | 'bus' | 'movie' | 'divorces' | 'gni' | 'apt' | 'deposit' | 'peers' | 'aptAll' | 'aptDec'

export type Source = { name: string; url: string }

export type SeriesEntry = { series: Series; source: Source; estimate?: boolean; asOf?: number }

export type SeriesBundle = Partial<Record<CardId, SeriesEntry>>

export type SeriesResponse = { bundle: SeriesBundle; failed: CardId[]; errors?: Partial<Record<CardId, string>>; fromSnapshot?: CardId[]; maxYear: number }

export type Change = { ratio: number; diffPct: number; kind: 'up' | 'down' | 'same' }
