import { describe, expect, it } from 'vitest'
import { parseWorldBank, parseWorldBankMeta } from '../shared/transform'

const rec = (iso: string, date: string, value: number | null) => ({
  indicator: { id: 'BX.TRF.PWKR.CD.DT', value: 'Personal remittances, received (current US$)' },
  country: { id: iso.slice(0, 2), value: iso },
  countryiso3code: iso,
  date,
  value,
  unit: '',
  obs_status: '',
  decimal: 0,
})

describe('parseWorldBank', () => {
  const sample = [
    { page: 1, pages: 1, per_page: 1000, total: 6, sourceid: '2', lastupdated: '2026-11-11' },
    [
      rec('BGD', '2025', 33879048131.6068),
      rec('BGD', '2024', 27524564108.9817),
      rec('BGD', '2023', null),
      rec('IND', '2025', 150711596171.493),
      rec('XYZ', '2025', 1), // not one of ours
      rec('PAK', '2024Q1', 5), // not annual
    ],
  ]

  it('keeps our countries, drops nulls and non-annual dates, sorts ascending', () => {
    const p = parseWorldBank(sample)
    expect(p.lastUpdated).toBe('2026-11-11')
    expect(p.name).toBe('Personal remittances, received (current US$)')
    expect(p.series.BGD).toEqual([
      [2024, 27524564108.9817],
      [2025, 33879048131.6068],
    ])
    expect(p.series.IND).toEqual([[2025, 150711596171.493]])
    expect(p.series.PAK).toBeUndefined()
    expect(Object.keys(p.series)).not.toContain('XYZ')
  })

  it('reports pagination so the caller can refuse partial data', () => {
    expect(parseWorldBank([{ pages: 3 }, []]).pages).toBe(3)
  })

  it('throws on World Bank error payloads and junk', () => {
    expect(() => parseWorldBank([{ message: [{ id: '175', key: 'Invalid format', value: 'The indicator was not found.' }] }])).toThrow(
      /indicator was not found/,
    )
    expect(() => parseWorldBank({})).toThrow()
  })

  it('handles an empty result page', () => {
    expect(parseWorldBank([{ pages: 0 }, null]).series).toEqual({})
  })
})

describe('parseWorldBankMeta', () => {
  it('reads name, source note and organisation', () => {
    const m = parseWorldBankMeta([
      { page: 1 },
      [{ id: 'SP.POP.TOTL', name: 'Population, total', sourceNote: ' Total population… ', sourceOrganization: 'UN WPP' }],
    ])
    expect(m).toEqual({ name: 'Population, total', sourceNote: 'Total population…', sourceOrg: 'UN WPP' })
  })
  it('is empty on junk', () => {
    expect(parseWorldBankMeta(null)).toEqual({ name: '', sourceNote: '', sourceOrg: '' })
  })
})
