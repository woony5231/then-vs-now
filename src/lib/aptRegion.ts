import regionJson from '../../shared/data/apt-regions.json'
import { aptView, type RegionData, type RegionKey } from './apt'
import type { StoryApt } from './story'
import type { SeriesBundle } from './types'

/** 미리 모아 둔 구·시 실거래가 자료 (없으면 null) */
export const REGION_DATA: RegionData | null = (regionJson as unknown as RegionData).regions?.length ? (regionJson as unknown as RegionData) : null

/** 주소의 ?r= 값으로 처음 고를 지역 */
export function initialRegion(): { top: RegionKey; sub: RegionKey } {
  const r = new URLSearchParams(window.location.search).get('r') ?? ''
  if (r === 'all' || r === 'gg') return { top: r, sub: '' }
  const hit = REGION_DATA?.regions.find((x) => x.id === r)
  if (hit) return { top: hit.sido === '서울' ? 'seoul' : 'gg', sub: hit.id }
  return { top: 'seoul', sub: '' }
}

/** 스토리에 넣을 아파트값: 지금 고른 지역 기준 */
export function storyApt(bundle: SeriesBundle, birthYear: number, maxYear: number): StoryApt | null {
  const { top, sub } = initialRegion()
  const v = aptView(bundle, sub || top, birthYear, maxYear, REGION_DATA)
  if (!v) return null
  return { label: v.label, from: v.values[0], to: v.values[v.values.length - 1], ratio: v.ratio, lateStart: v.lateStart, kind: v.kind }
}
