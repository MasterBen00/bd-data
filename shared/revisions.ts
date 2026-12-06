import { COUNTRIES, type CountryCode } from './countries'
import type { IndicatorData, SeriesByCountry } from './transform'

export const TRACKED_INDICATOR = 'gdp'

export interface ObservationChange {
  country: CountryCode
  year: number
  before: number | null
  after: number | null
}

export interface RevisionChanges {
  revisedAt: string
  previousRevision: string | null
  changes: ObservationChange[]
}

export function changedObservations(before: SeriesByCountry, after: SeriesByCountry): ObservationChange[] {
  const changes: ObservationChange[] = []
  for (const country of COUNTRIES) {
    const prior = new Map(before[country])
    const updated = new Map(after[country])
    const years = [...new Set([...prior.keys(), ...updated.keys()])].sort((a, b) => a - b)
    for (const year of years) {
      const oldValue = prior.get(year) ?? null
      const newValue = updated.get(year) ?? null
      if (oldValue !== newValue) changes.push({ country, year, before: oldValue, after: newValue })
    }
  }
  return changes
}

export const revisionDate = (data: IndicatorData) => data.revisedAt ?? data.wbLastUpdated ?? data.fetchedAt
