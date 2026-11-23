import { describe, expect, it } from 'vitest'
import data from '../data/fuel-prices.json'
import { fuelSeries, latestFuel, validateFuel, type FuelEntry } from '../shared/fuel'

const entries = (data as { entries: FuelEntry[] }).entries

describe('data/fuel-prices.json', () => {
  it('is valid: every entry has a real date, known product, unit, positive price and a source URL', () => {
    expect(validateFuel(data)).toEqual([])
  })
  it('has entries for every product', () => {
    const s = fuelSeries(entries)
    for (const p of ['octane', 'petrol', 'diesel', 'kerosene', 'lpg'] as const) expect(s[p].length).toBeGreaterThan(0)
  })
  it('every entry cites a page by URL and names the publisher', () => {
    for (const e of entries) {
      expect(e.source_url).toMatch(/^https?:\/\/[^/]+\.[a-z]{2,}\//)
      expect(e.publisher.length).toBeGreaterThan(1)
    }
  })
})

describe('validateFuel', () => {
  const ok: FuelEntry = { date: '2022-08-06', product: 'diesel', price: 114, unit: 'litre', source_url: 'https://example.com/a', publisher: 'X' }
  it('accepts a good entry', () => {
    expect(validateFuel({ entries: [ok] }, '2026-01-01')).toEqual([])
  })
  it('rejects missing or bad fields', () => {
    const bad = [
      { ...ok, date: '2022-02-30' },
      { ...ok, date: '2022-08-07', product: 'coal' },
      { ...ok, date: '2022-08-08', product: 'lpg', unit: 'litre' },
      { ...ok, date: '2022-08-09', price: 0 },
      { ...ok, date: '2022-08-10', source_url: 'not a url' },
      { ...ok, date: '2022-08-11', source_url: undefined },
      { ...ok, date: '2022-08-12', publisher: '' },
      { ...ok, date: '2030-01-01', product: 'petrol' },
    ]
    const errors = validateFuel({ entries: bad }, '2026-01-01')
    expect(errors.some((e) => e.includes('real YYYY-MM-DD'))).toBe(true)
    expect(errors.some((e) => e.includes('future'))).toBe(true)
    expect(errors.some((e) => e.includes('unknown product'))).toBe(true)
    expect(errors.some((e) => e.includes('unit must be kg'))).toBe(true)
    expect(errors.some((e) => e.includes('positive number'))).toBe(true)
    expect(errors.filter((e) => e.includes('source_url')).length).toBe(2)
    expect(errors.some((e) => e.includes('publisher'))).toBe(true)
  })
  it('rejects duplicates and unsorted entries', () => {
    expect(validateFuel({ entries: [ok, ok] }, '2026-01-01').some((e) => e.includes('duplicate'))).toBe(true)
    expect(validateFuel({ entries: [{ ...ok, date: '2023-01-01' }, ok] }, '2026-01-01').some((e) => e.includes('sorted'))).toBe(true)
    expect(validateFuel({})).toEqual(['entries must be an array'])
  })
  it('latestFuel returns the newest price and the one before', () => {
    const l = latestFuel([ok, { ...ok, date: '2022-08-30', price: 109 }])
    const d = l.find((x) => x.product === 'diesel')!
    expect(d.latest?.price).toBe(109)
    expect(d.prev?.price).toBe(114)
    expect(l.find((x) => x.product === 'lpg')!.latest).toBeNull()
  })
})
