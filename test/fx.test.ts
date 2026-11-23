import { describe, expect, it } from 'vitest'
import { parseOpenErApi } from '../worker/lib/fx'

const sample = {
  result: 'success',
  base_code: 'USD',
  time_last_update_unix: 1795305752, // Sun, 22 Nov 2026 00:02:32 UTC
  rates: { USD: 1, BDT: 124.388033, EUR: 0.85, GBP: 0.75, INR: 92.5, SAR: 3.75, AED: 3.6725, MYR: 4.2 } as Record<string, number>,
}

describe('parseOpenErApi', () => {
  it('turns USD-based rates into taka per unit', () => {
    const s = parseOpenErApi(sample)
    expect(s.date).toBe('2026-11-22')
    expect(s.rates.USD).toBe(124.388033)
    expect(s.rates.SAR).toBeCloseTo(124.388033 / 3.75, 6)
    expect(s.rates.INR).toBeCloseTo(1.344735, 6)
  })
  it('rejects errors and missing currencies', () => {
    expect(() => parseOpenErApi({ result: 'error' })).toThrow()
    expect(() => parseOpenErApi({ ...sample, base_code: 'EUR' })).toThrow(/base/)
    expect(() => parseOpenErApi({ ...sample, rates: { ...sample.rates, BDT: 0 } })).toThrow(/BDT/)
    const noMyr = { ...sample.rates }
    delete noMyr.MYR
    expect(() => parseOpenErApi({ ...sample, rates: noMyr })).toThrow(/MYR/)
  })
})
