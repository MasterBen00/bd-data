import type { L10n } from './indicators'

export const FUEL_PRODUCTS = ['octane', 'petrol', 'diesel', 'kerosene', 'lpg'] as const
export type FuelProduct = (typeof FUEL_PRODUCTS)[number]

export const FUEL_UNIT: Record<FuelProduct, 'litre' | 'kg'> = {
  octane: 'litre',
  petrol: 'litre',
  diesel: 'litre',
  kerosene: 'litre',
  lpg: 'kg',
}

export const FUEL_NAMES: Record<FuelProduct, L10n> = {
  octane: { en: 'Octane', bn: 'অকটেন' },
  petrol: { en: 'Petrol', bn: 'পেট্রল' },
  diesel: { en: 'Diesel', bn: 'ডিজেল' },
  kerosene: { en: 'Kerosene', bn: 'কেরোসিন' },
  lpg: { en: 'LPG', bn: 'এলপিজি' },
}

export interface FuelEntry {
  date: string // effective date, YYYY-MM-DD
  product: FuelProduct
  price: number // BDT per unit
  unit: 'litre' | 'kg'
  source_url: string
  publisher: string
  quote?: string
  cross_check_url?: string
  note?: string
}

export interface FuelDataset {
  about: string
  last_reviewed: string
  entries: FuelEntry[]
}

const isDate = (s: unknown): s is string => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}
const isHttpUrl = (s: unknown) => {
  if (typeof s !== 'string') return false
  try {
    const u = new URL(s)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

/** Returns a list of problems (empty = valid). Used by the unit test that guards the dataset. */
export function validateFuel(data: unknown, today = new Date().toISOString().slice(0, 10)): string[] {
  const errors: string[] = []
  const d = data as Partial<FuelDataset>
  if (!d || !Array.isArray(d.entries)) return ['entries must be an array']
  const seen = new Set<string>()
  d.entries.forEach((e, i) => {
    const at = `entry ${i} (${e?.date} ${e?.product})`
    if (!isDate(e.date)) errors.push(`${at}: date must be a real YYYY-MM-DD date`)
    else if (e.date > today) errors.push(`${at}: date is in the future`)
    if (!(FUEL_PRODUCTS as readonly string[]).includes(e.product)) errors.push(`${at}: unknown product`)
    else if (e.unit !== FUEL_UNIT[e.product]) errors.push(`${at}: unit must be ${FUEL_UNIT[e.product]}`)
    if (typeof e.price !== 'number' || !Number.isFinite(e.price) || e.price <= 0 || e.price > 1000)
      errors.push(`${at}: price must be a positive number of taka`)
    if (!isHttpUrl(e.source_url)) errors.push(`${at}: source_url must be an http(s) URL`)
    if (!e.publisher || typeof e.publisher !== 'string') errors.push(`${at}: publisher is required`)
    if (e.cross_check_url != null && !isHttpUrl(e.cross_check_url)) errors.push(`${at}: cross_check_url must be an http(s) URL`)
    const key = `${e.date}|${e.product}`
    if (seen.has(key)) errors.push(`${at}: duplicate date + product`)
    seen.add(key)
  })
  for (let i = 1; i < d.entries.length; i++) {
    if (d.entries[i].date < d.entries[i - 1].date) errors.push(`entries must be sorted by date (entry ${i})`)
  }
  return errors
}

/** Price history per product, ascending by date. */
export function fuelSeries(entries: FuelEntry[]): Record<FuelProduct, { date: string; price: number; entry: FuelEntry }[]> {
  const out = Object.fromEntries(FUEL_PRODUCTS.map((p) => [p, []])) as unknown as Record<
    FuelProduct,
    { date: string; price: number; entry: FuelEntry }[]
  >
  for (const e of [...entries].sort((a, b) => a.date.localeCompare(b.date))) out[e.product].push({ date: e.date, price: e.price, entry: e })
  return out
}

/** Latest known price per product, with the previous one for the change. */
export function latestFuel(entries: FuelEntry[]) {
  const s = fuelSeries(entries)
  return FUEL_PRODUCTS.map((p) => {
    const list = s[p]
    const last = list[list.length - 1]
    const prev = list.length > 1 ? list[list.length - 2] : null
    return { product: p, latest: last ?? null, prev }
  })
}
