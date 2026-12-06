import { COUNTRIES, type CountryCode } from './countries'

/** [year, value] pairs, ascending by year, no nulls. */
export type Series = [number, number][]
export type SeriesByCountry = Partial<Record<CountryCode, Series>>

/** What the API returns for one indicator (and what D1 stores as JSON). */
export interface IndicatorData {
  id: string
  code: string
  name: string // World Bank's own name for the series
  sourceNote: string
  sourceOrg: string
  wbLastUpdated: string | null // "lastupdated" from the World Bank response
  fetchedAt: string // when our cron fetched it (ISO)
  revisedAt?: string // first fetch to observe this version, for indicators with archives
  series: SeriesByCountry
}

// ---- World Bank API parsing -----------------------------------------------

interface WbRecord {
  countryiso3code?: string
  country?: { id?: string; value?: string }
  date?: string
  value?: number | null
  indicator?: { id?: string; value?: string }
}

export interface ParsedWb {
  name: string
  lastUpdated: string | null
  pages: number
  series: SeriesByCountry
}

/**
 * Parses a World Bank v2 indicator response: `[meta, records[]]`.
 * Keeps only our countries, drops null values and non-annual dates, sorts by year.
 * Throws on API error payloads (`[{ message: [...] }]`).
 */
export function parseWorldBank(json: unknown): ParsedWb {
  if (!Array.isArray(json) || json.length < 1) throw new Error('Unexpected World Bank response')
  const meta = json[0] as { message?: { value?: string }[]; lastupdated?: string; pages?: number }
  if (meta?.message) throw new Error(`World Bank error: ${meta.message.map((m) => m.value).join('; ')}`)
  const records = (json[1] ?? []) as WbRecord[]
  const series: SeriesByCountry = {}
  let name = ''
  for (const r of records) {
    const code = (r.countryiso3code || '').toUpperCase()
    if (!(COUNTRIES as readonly string[]).includes(code)) continue
    if (!name && r.indicator?.value) name = r.indicator.value
    if (r.value == null || !Number.isFinite(r.value)) continue
    if (!r.date || !/^\d{4}$/.test(r.date)) continue
    ;(series[code as CountryCode] ??= []).push([Number(r.date), r.value])
  }
  for (const s of Object.values(series)) s!.sort((a, b) => a[0] - b[0])
  return { name, lastUpdated: meta?.lastupdated ?? null, pages: meta?.pages ?? 1, series }
}

/** Parses the World Bank indicator metadata endpoint (/v2/indicator/<code>). */
export function parseWorldBankMeta(json: unknown): { name: string; sourceNote: string; sourceOrg: string } {
  const rec = Array.isArray(json) ? (json[1] as Record<string, unknown>[] | undefined)?.[0] : undefined
  return {
    name: String(rec?.name ?? ''),
    sourceNote: String(rec?.sourceNote ?? '').trim(),
    sourceOrg: String(rec?.sourceOrganization ?? '').trim(),
  }
}

// ---- Ranges, change, indexing ---------------------------------------------

export type RangeKey = '5y' | '10y' | '20y' | 'all'
export const RANGES: RangeKey[] = ['5y', '10y', '20y', 'all']
export const isRange = (v: unknown): v is RangeKey => typeof v === 'string' && (RANGES as string[]).includes(v)

/** First year to show for a range, counting back from `latestYear` (inclusive window). */
export function rangeStart(range: RangeKey, latestYear: number): number {
  if (range === 'all') return -Infinity
  const n = Number(range.replace('y', ''))
  return latestYear - n + 1
}

export const latestYearOf = (series: SeriesByCountry, only?: CountryCode[]): number => {
  let max = -Infinity
  for (const [c, s] of Object.entries(series)) {
    if (only && !only.includes(c as CountryCode)) continue
    if (s && s.length) max = Math.max(max, s[s.length - 1][0])
  }
  return max
}

export function filterRange(series: Series, from: number): Series {
  return series.filter(([y]) => y >= from)
}

export interface Change {
  year: number
  value: number
  prevYear: number | null
  prev: number | null
  abs: number | null
  pct: number | null
}

/** Latest value vs the previous available observation. */
export function latestChange(series: Series | undefined): Change | null {
  if (!series || series.length === 0) return null
  const [year, value] = series[series.length - 1]
  const prevPoint = series.length > 1 ? series[series.length - 2] : null
  const prev = prevPoint ? prevPoint[1] : null
  return {
    year,
    value,
    prevYear: prevPoint ? prevPoint[0] : null,
    prev,
    abs: prev == null ? null : value - prev,
    pct: prev == null || prev === 0 ? null : ((value - prev) / Math.abs(prev)) * 100,
  }
}

/** Value in exactly that year, or null. */
export function valueAt(series: Series | undefined, year: number): number | null {
  return series?.find(([y]) => y === year)?.[1] ?? null
}

/**
 * Rebases each series so `baseYear` = 100. If baseYear is omitted, uses the first
 * year in which every series has a value (so all lines start together at 100).
 * Series with no value (or a zero/negative value) in the base year are dropped,
 * since indexing them would be meaningless.
 */
export function indexTo100(
  input: Record<string, Series>,
  baseYear?: number,
): { baseYear: number | null; series: Record<string, Series> } {
  const keys = Object.keys(input)
  const base = baseYear ?? firstCommonYear(Object.values(input))
  if (base == null) return { baseYear: null, series: {} }
  const out: Record<string, Series> = {}
  for (const k of keys) {
    const b = input[k].find(([y]) => y === base)?.[1]
    if (b == null || b <= 0) continue
    out[k] = input[k].filter(([y]) => y >= base).map(([y, v]) => [y, (v / b) * 100])
  }
  return { baseYear: base, series: out }
}

export function firstCommonYear(list: Series[]): number | null {
  if (list.length === 0 || list.some((s) => s.length === 0)) return null
  const sets = list.map((s) => new Set(s.map(([y]) => y)))
  const years = [...sets[0]].sort((a, b) => a - b)
  return years.find((y) => sets.every((set) => set.has(y))) ?? null
}

/**
 * Lines several series up by year into table rows, e.g. for the data table and CSV:
 * `[{ year: 2020, BGD: 1, IND: 2 }, ...]`. Missing values are null. Ascending by year.
 */
export function alignByYear(input: Record<string, Series>): { year: number; values: Record<string, number | null> }[] {
  const keys = Object.keys(input)
  const years = new Set<number>()
  for (const k of keys) for (const [y] of input[k]) years.add(y)
  const maps = Object.fromEntries(keys.map((k) => [k, new Map(input[k])]))
  return [...years]
    .sort((a, b) => a - b)
    .map((year) => ({ year, values: Object.fromEntries(keys.map((k) => [k, maps[k].get(year) ?? null])) }))
}

/** Ranks countries by their value in a year (descending); used for "Bangladesh ranks 3rd of 6". */
export function rankIn(series: SeriesByCountry, year: number, countries: CountryCode[]): CountryCode[] {
  return countries
    .map((c) => [c, valueAt(series[c], year)] as const)
    .filter((x): x is readonly [CountryCode, number] => x[1] != null)
    .sort((a, b) => b[1] - a[1])
    .map(([c]) => c)
}

// ---- CSV ------------------------------------------------------------------

const csvCell = (v: unknown): string => {
  if (v == null) return ''
  const s = String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(header: string[], rows: unknown[][], comments: string[] = []): string {
  const lines = comments.map((c) => `# ${c}`)
  lines.push(header.map(csvCell).join(','))
  for (const r of rows) lines.push(r.map(csvCell).join(','))
  return lines.join('\r\n') + '\r\n'
}

/** Full-precision CSV of several country series (years as rows). */
export function seriesToCsv(input: Record<string, Series>, labels: Record<string, string>, comments: string[] = []): string {
  const keys = Object.keys(input)
  const rows = alignByYear(input).map((r) => [r.year, ...keys.map((k) => r.values[k])])
  return toCsv(['Year', ...keys.map((k) => labels[k] ?? k)], rows, comments)
}
