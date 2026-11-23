import { describe, expect, it } from 'vitest'
import {
  formatChange,
  formatCompact,
  formatDate,
  formatNumber,
  formatValue,
  fromBanglaDigits,
  groupIndian,
  groupWestern,
  toBanglaDigits,
} from '../shared/format'

describe('Bangla digits', () => {
  it('converts both ways', () => {
    expect(toBanglaDigits('2025: 1,234.5%')).toBe('২০২৫: ১,২৩৪.৫%')
    expect(fromBanglaDigits('১২৩.৪৫')).toBe('123.45')
    expect(toBanglaDigits(1971)).toBe('১৯৭১')
  })
})

describe('grouping', () => {
  it('uses lakh/crore grouping for South Asian style', () => {
    expect(groupIndian('175686899')).toBe('17,56,86,899')
    expect(groupIndian('100000')).toBe('1,00,000')
    expect(groupIndian('12345')).toBe('12,345')
    expect(groupIndian('999')).toBe('999')
    expect(groupIndian('-1234567')).toBe('-12,34,567')
  })
  it('uses thousands grouping for English', () => {
    expect(groupWestern('175686899')).toBe('175,686,899')
  })
  it('formatNumber picks the style and digits by language', () => {
    expect(formatNumber(175686899, 'en')).toBe('175,686,899')
    expect(formatNumber(175686899, 'bn')).toBe('১৭,৫৬,৮৬,৮৯৯')
    expect(formatNumber(1234.567, 'bn', 2)).toBe('১,২৩৪.৫৭')
    expect(formatNumber(-0.04, 'en', 1)).toBe('0.0')
    expect(formatNumber(NaN, 'en')).toBe('–')
  })
})

describe('compact numbers', () => {
  it('lakh, crore and lakh crore in Bangla', () => {
    expect(formatCompact(175686899, 'bn')).toBe('১৭.৬ কোটি')
    expect(formatCompact(250000, 'bn')).toBe('২.৫০ লাখ')
    expect(formatCompact(33879048131, 'bn')).toBe('৩,৩৮৮ কোটি')
    expect(formatCompact(456319229255, 'bn')).toBe('৪৫,৬৩২ কোটি')
    expect(formatCompact(4.5e12, 'bn')).toBe('৪.৫০ লাখ কোটি')
    expect(formatCompact(5000, 'bn')).toBe('৫.০০ হাজার')
  })
  it('moves up a step when rounding reaches the next one', () => {
    expect(formatCompact(999_960, 'en')).toBe('1.00 million')
    expect(formatCompact(999_960_000, 'en', 'short')).toBe('1.00bn')
    expect(formatCompact(-999_960, 'en')).toBe('-1.00 million')
    expect(formatCompact(99_999, 'bn')).toBe('১.০০ লাখ')
    expect(formatCompact(999_400, 'en')).toBe('999.4 thousand')
  })
  it('million/billion in English, long and short', () => {
    expect(formatCompact(175686899, 'en')).toBe('175.7 million')
    expect(formatCompact(33879048131, 'en')).toBe('33.9 billion')
    expect(formatCompact(33879048131, 'en', 'short')).toBe('33.9bn')
    expect(formatCompact(1.2e12, 'en', 'short')).toBe('1.20tn')
    expect(formatCompact(950, 'en')).toBe('950')
  })
})

describe('formatValue by unit', () => {
  it('money', () => {
    expect(formatValue(33879048131, 'usd', 'en')).toBe('$33.9 billion')
    expect(formatValue(33879048131, 'usd', 'bn')).toBe('৩,৩৮৮ কোটি ডলার')
    expect(formatValue(-1.5e9, 'usd', 'en')).toBe('-$1.50 billion')
    expect(formatValue(2597.34, 'usd_pc', 'en')).toBe('$2,597')
    expect(formatValue(2597.34, 'usd_pc', 'bn')).toBe('২,৫৯৭ ডলার')
    expect(formatValue(121.920836, 'bdt_per_usd', 'en')).toBe('Tk 121.92')
    expect(formatValue(121.920836, 'bdt_per_usd', 'bn')).toBe('১২১.৯২ টাকা')
  })
  it('people, shares and others', () => {
    expect(formatValue(175686899, 'people', 'en')).toBe('175.7 million')
    expect(formatValue(175686899, 'people', 'bn')).toBe('১৭.৬ কোটি')
    expect(formatValue(33.2395, 'pct', 'en')).toBe('33.2%')
    expect(formatValue(33.2395, 'pct', 'bn')).toBe('৩৩.২%')
    expect(formatValue(74.93, 'years', 'en')).toBe('74.9 years')
    expect(formatValue(74.93, 'years', 'bn')).toBe('৭৪.৯ বছর')
    expect(formatValue(null, 'pct', 'en')).toBe('–')
  })
  it('short axis ticks drop trailing zeros', () => {
    expect(formatValue(20, 'pct', 'en', { short: true })).toBe('20%')
    expect(formatValue(2.5, 'pct', 'bn', { short: true })).toBe('২.৫%')
    expect(formatValue(4e11, 'usd', 'en', { short: true })).toBe('$400bn')
    expect(formatValue(6000, 'usd_pc', 'en', { short: true })).toBe('$6k')
    expect(formatValue(2500, 'usd_pc', 'en', { short: true })).toBe('$2.5k')
  })
})

describe('formatChange', () => {
  it('percentage points for rates, percent for levels', () => {
    expect(formatChange({ abs: 1.23, pct: 50 }, 'pct', 'en')).toBe('+1.2 pp')
    expect(formatChange({ abs: -2, pct: null }, 'pct_change', 'bn')).toBe('−২.০ শতাংশ পয়েন্ট')
    expect(formatChange({ abs: 100, pct: 23.06 }, 'usd', 'en')).toBe('+23.1%')
    expect(formatChange({ abs: 0, pct: 0 }, 'usd', 'en')).toBe('±0.0%')
    expect(formatChange({ abs: null, pct: null }, 'usd', 'en')).toBeNull()
  })
})

describe('dates', () => {
  it('formats ISO dates without time-zone shifts', () => {
    expect(formatDate('2022-08-06', 'en')).toBe('6 Aug 2022')
    expect(formatDate('2022-08-06', 'bn')).toBe('৬ আগস্ট ২০২২')
    expect(formatDate('2026-11-23T10:00:00Z', 'en', false)).toBe('23 Nov')
  })
})
