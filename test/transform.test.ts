import { describe, expect, it } from 'vitest'
import {
  alignByYear,
  filterRange,
  firstCommonYear,
  indexTo100,
  latestChange,
  latestYearOf,
  rangeStart,
  rankIn,
  seriesToCsv,
  toCsv,
  valueAt,
  type Series,
} from '../shared/transform'

const bgd: Series = [
  [2000, 50],
  [2001, 55],
  [2002, 60],
  [2003, 75],
]
const ind: Series = [
  [2001, 200],
  [2002, 220],
  [2003, 250],
]

describe('ranges', () => {
  it('counts back inclusively from the latest year', () => {
    expect(rangeStart('5y', 2025)).toBe(2021)
    expect(rangeStart('all', 2025)).toBe(-Infinity)
    expect(filterRange(bgd, 2002)).toEqual([
      [2002, 60],
      [2003, 75],
    ])
  })
  it('finds the latest year across selected countries', () => {
    expect(latestYearOf({ BGD: bgd, IND: [[2010, 1]] })).toBe(2010)
    expect(latestYearOf({ BGD: bgd, IND: [[2010, 1]] }, ['BGD'])).toBe(2003)
  })
})

describe('latestChange', () => {
  it('compares with the previous observation', () => {
    expect(latestChange(bgd)).toEqual({ year: 2003, value: 75, prevYear: 2002, prev: 60, abs: 15, pct: 25 })
  })
  it('works with gaps (sparse survey years) and single points', () => {
    expect(
      latestChange([
        [1991, 35],
        [2001, 47],
      ])?.prevYear,
    ).toBe(1991)
    expect(latestChange([[2020, 5]])).toEqual({ year: 2020, value: 5, prevYear: null, prev: null, abs: null, pct: null })
    expect(latestChange([])).toBeNull()
  })
  it('uses the absolute base for negative values (growth rates)', () => {
    expect(
      latestChange([
        [2019, -2],
        [2020, 1],
      ])?.pct,
    ).toBe(150)
  })
})

describe('indexTo100', () => {
  it('rebases every series to 100 in the first common year', () => {
    const r = indexTo100({ BGD: bgd, IND: ind })
    expect(r.baseYear).toBe(2001)
    expect(r.series.BGD[0]).toEqual([2001, 100])
    expect(r.series.BGD.at(-1)![1]).toBeCloseTo((75 / 55) * 100)
    expect(r.series.IND.map(([y]) => y)).toEqual([2001, 2002, 2003])
    expect(r.series.IND[1][1]).toBeCloseTo(110)
    expect(r.series.IND[2][1]).toBeCloseTo(125)
  })
  it('accepts an explicit base year and drops series without a usable base', () => {
    const r = indexTo100(
      {
        BGD: bgd,
        ZERO: [
          [2002, 0],
          [2003, 5],
        ],
        IND: ind,
      },
      2002,
    )
    expect(r.baseYear).toBe(2002)
    expect(Object.keys(r.series)).toEqual(['BGD', 'IND'])
    expect(r.series.BGD[1][1]).toBe(125)
  })
  it('returns nothing when there is no common year', () => {
    expect(indexTo100({ A: [[2000, 1]], B: [[2001, 1]] })).toEqual({ baseYear: null, series: {} })
    expect(firstCommonYear([])).toBeNull()
  })
})

describe('peer comparison helpers', () => {
  it('aligns series by year with nulls for gaps', () => {
    const rows = alignByYear({ BGD: bgd, IND: ind })
    expect(rows).toHaveLength(4)
    expect(rows[0]).toEqual({ year: 2000, values: { BGD: 50, IND: null } })
  })
  it('ranks countries by value in a year, skipping missing ones', () => {
    expect(rankIn({ BGD: bgd, IND: ind, PAK: [[1999, 999]] }, 2003, ['BGD', 'IND', 'PAK'])).toEqual(['IND', 'BGD'])
  })
  it('valueAt is exact', () => {
    expect(valueAt(bgd, 2001)).toBe(55)
    expect(valueAt(bgd, 1999)).toBeNull()
  })
})

describe('CSV', () => {
  it('quotes commas, quotes and newlines, and writes comments first', () => {
    const csv = toCsv(
      ['a', 'b'],
      [
        ['x,y', 'say "hi"'],
        [1, null],
      ],
      ['note'],
    )
    expect(csv).toBe('# note\r\na,b\r\n"x,y","say ""hi"""\r\n1,\r\n')
  })
  it('writes full-precision country columns', () => {
    const csv = seriesToCsv({ BGD: [[2024, 1.23456789]], IND: [[2023, 2]] }, { BGD: 'Bangladesh', IND: 'India' })
    expect(csv.split('\r\n')).toEqual(['Year,Bangladesh,India', '2023,,2', '2024,1.23456789,', ''])
  })
})
