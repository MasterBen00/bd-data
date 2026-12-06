import type { IndicatorData, Series } from '../../shared/transform'
import type { RevisionChanges } from '../../shared/revisions'

export interface SummaryItem {
  id: string
  fetchedAt: string
  wbLastUpdated: string | null
  change: { year: number; value: number; prevYear: number | null; prev: number | null; abs: number | null; pct: number | null } | null
  spark: Series
}
export interface FxLatest {
  date: string
  prevDate: string | null
  provider: string
  rates: Record<string, number>
  prev: Record<string, number>
}
export interface Summary {
  items: SummaryItem[]
  fx: FxLatest | null
}
export interface FxData {
  provider: string
  currencies: string[]
  latest: FxLatest | null
  series: Record<string, [string, number][]>
}

export class NotReady extends Error {}

const memo = new Map<string, Promise<unknown>>()

/** GET JSON once per page load (the Worker and the browser cache the rest). */
export function getJson<T>(path: string): Promise<T> {
  let p = memo.get(path) as Promise<T> | undefined
  if (!p) {
    p = fetch(path).then(async (r) => {
      if (r.status === 404) throw new NotReady(path)
      if (!r.ok) throw new Error(`${r.status} ${path}`)
      return (await r.json()) as T
    })
    p.catch(() => memo.delete(path))
    memo.set(path, p)
  }
  return p
}

export const getIndicator = (id: string, revision?: string) =>
  getJson<IndicatorData>(`/api/indicator/${id}${revision ? '?revision=' + encodeURIComponent(revision) : ''}`)
export const getGdpRevisions = () => getJson<string[]>('/api/indicator/gdp/revisions')
export const getGdpRevision = (date: string) => getJson<RevisionChanges>(`/api/indicator/gdp/revisions/${encodeURIComponent(date)}`)
export const getSummary = () => getJson<Summary>('/api/summary')
export const getFx = () => getJson<FxData>('/api/fx')
