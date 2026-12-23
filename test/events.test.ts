import { describe, expect, it } from 'vitest'
import { EVENTS, eventsFor, eventYear } from '../shared/events'
import { toBanglaDigits } from '../shared/format'
import { INDICATOR_BY_ID } from '../shared/indicators'
import type { Palette } from '../src/charts/colors'
import { buildOption, type BuildOptions } from '../src/charts/options'

describe('event catalogue', () => {
  it('has a small, sorted set with real dates, both languages and a source', () => {
    expect(EVENTS.length).toBeGreaterThanOrEqual(6)
    expect(EVENTS.length).toBeLessThanOrEqual(10)
    expect(EVENTS.map((e) => e.date)).toEqual(EVENTS.map((e) => e.date).sort())
    for (const e of EVENTS) {
      expect(e.date).toMatch(/^\d{4}-\d{2}(-\d{2})?$/)
      expect(Number.isNaN(Date.parse(e.date))).toBe(false)
      expect(new URL(e.source.url).protocol).toMatch(/^https?:$/)
      expect(e.source.publisher).toBeTruthy()
      expect(e.when.en).toContain(String(eventYear(e)))
      expect(e.when.bn).toContain(toBanglaDigits(eventYear(e)))
      for (const text of [e.name, e.detail]) {
        expect(text.en).toBeTruthy()
        expect(text.bn).toMatch(/[\u0980-\u09ff]/)
      }
      expect(e.indicators.filter((id) => !INDICATOR_BY_ID[id])).toEqual([])
    }
  })

  it('does not use causal wording', () => {
    for (const e of EVENTS) expect(e.detail.en).not.toMatch(/caus|led to|result|because|due to|impact|boost|fell|rose/i)
  })
})

describe('eventsFor', () => {
  it('keeps only relevant events inside the charted years', () => {
    const years = (from: number, to: number) => ({ BGD: [[from, 1], [to, 2]] as [number, number][] })
    expect(eventsFor('exchange-rate', years(1971, 2024)).map(eventYear)).toEqual([1971, 2003, 2024])
    expect(eventsFor('exchange-rate', years(1972, 2023)).map(eventYear)).toEqual([2003])
    expect(eventsFor('forest-area', years(1960, 2024))).toEqual([])
    expect(eventsFor('gdp', { BGD: [] })).toEqual([])
  })
})

describe('chart markers', () => {
  const pal = { country: {}, series: [] } as unknown as Palette
  const base: BuildOptions = {
    kind: 'line', x: 'year', lang: 'en', pal, endLabels: false,
    series: [{ key: 'a', label: 'A', color: '#000000', data: [[2019, 1], [2020, 2]] }, { key: 'b', label: 'B', color: '#000000', data: [[2019, 1]] }],
    format: String, axisFormat: String, xFormat: String, tooltipTitle: String,
  }
  const lines = (o: BuildOptions) => (buildOption(o).series as { markLine?: { data: object[] } }[]).map((s) => s.markLine?.data.length ?? 0)
  const marker = [{ x: 2020, label: '1' }]

  it('leaves charts without markers unchanged', () => {
    expect(JSON.stringify(buildOption({ ...base, markers: [] }))).toBe(JSON.stringify(buildOption(base)))
    expect(lines(base)).toEqual([0, 0])
  })
  it('adds markers once and keeps the reference line', () => {
    expect(lines({ ...base, markers: marker })).toEqual([1, 0])
    expect(lines({ ...base, markers: marker, refLine: 0 })).toEqual([2, 0])
    expect(lines({ ...base, kind: 'bar', series: [base.series[0]], markers: marker, refLine: 0 })).toEqual([1])
  })
})
