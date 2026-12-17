import type { SeriesResponse } from '../lib/types'

export class ApiError extends Error {}

export async function getSeries(): Promise<SeriesResponse> {
  const res = await fetch('/api/series')
  if (!res.ok) throw new ApiError(`series ${res.status}`)
  return res.json()
}
