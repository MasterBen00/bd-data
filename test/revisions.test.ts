import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { changedObservations } from '../shared/revisions'

describe('GDP revisions', () => {
  it('reports full precision replacements, additions, and removals', () => {
    expect(changedObservations(
      { BGD: [[2020, 1.00000001], [2021, 2]], IND: [[2020, 3]] },
      { BGD: [[2020, 1.00000002], [2022, 4]], IND: [[2020, 3]] },
    )).toEqual([
      { country: 'BGD', year: 2020, before: 1.00000001, after: 1.00000002 },
      { country: 'BGD', year: 2021, before: 2, after: null },
      { country: 'BGD', year: 2022, before: null, after: 4 },
    ])
  })

  it('backfills a baseline and atomically archives only changed GDP observations', () => {
    const db = new DatabaseSync(':memory:')
    const migration = (file: string) => db.exec(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'))
    try {
      migration('0001_init.sql')
      const write = db.prepare(`INSERT INTO wb_series (indicator, code, data, fetched_at)
        VALUES (?, ?, ?, ?) ON CONFLICT(indicator) DO UPDATE SET data = excluded.data, fetched_at = excluded.fetched_at`)
      const baseline = { series: { BGD: [[2024, 100]], IND: [[2024, 200]] } }
      const later = { series: { IND: [[2024, 200]], BGD: [[2024, 100]] }, sourceNote: 'Updated metadata' }
      const changed = { series: { BGD: [[2024, 105]] } }
      write.run('gdp', 'NY.GDP.MKTP.CD', JSON.stringify(baseline), '2026-01-01')
      migration('0002_gdp_revisions.sql')
      write.run('gdp', 'NY.GDP.MKTP.CD', JSON.stringify(later), '2026-01-02')
      write.run('gdp-per-capita', 'NY.GDP.PCAP.CD', JSON.stringify(changed), '2026-01-03')
      write.run('gdp', 'NY.GDP.MKTP.CD', JSON.stringify(changed), '2026-01-04')
      write.run('gdp', 'NY.GDP.MKTP.CD', JSON.stringify(changed), '2026-01-05')
      expect(db.prepare('SELECT revised_at, data FROM wb_gdp_revisions ORDER BY revised_at').all()).toEqual([
        { revised_at: '2026-01-01', data: JSON.stringify(baseline) },
        { revised_at: '2026-01-04', data: JSON.stringify(changed) },
      ])
    } finally {
      db.close()
    }
  })
})
