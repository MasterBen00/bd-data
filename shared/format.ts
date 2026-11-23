import type { Lang, UnitKind } from './indicators'

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']

/** Replaces ASCII digits with Bangla digits; everything else is kept. */
export const toBanglaDigits = (s: string | number): string => String(s).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)])

/** Converts Bangla digits back to ASCII (for parsing user input). */
export const fromBanglaDigits = (s: string): string => s.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)))

/** South Asian grouping of an integer string: 12345678 -> 1,23,45,678. */
export function groupIndian(intDigits: string): string {
  const neg = intDigits.startsWith('-')
  const d = neg ? intDigits.slice(1) : intDigits
  if (d.length <= 3) return (neg ? '-' : '') + d
  const last3 = d.slice(-3)
  const rest = d.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')
  return (neg ? '-' : '') + rest + ',' + last3
}

/** Western grouping: 12345678 -> 12,345,678. */
export const groupWestern = (intDigits: string): string => intDigits.replace(/\B(?=(\d{3})+(?!\d))/g, ',')

/**
 * Plain number with grouping. English: 1,234,567.8 (Western grouping).
 * Bangla: ১২,৩৪,৫৬৭.৮ (lakh/crore grouping, Bangla digits).
 */
export function formatNumber(n: number, lang: Lang, decimals = 0): string {
  if (!Number.isFinite(n)) return '–'
  const fixed = Math.abs(n).toFixed(decimals)
  const [int, frac] = fixed.split('.')
  const isZero = Number(fixed) === 0
  const sign = n < 0 && !isZero ? '-' : ''
  const grouped = (lang === 'bn' ? groupIndian(int) : groupWestern(int)) + (frac ? '.' + frac : '')
  const s = sign + grouped
  return lang === 'bn' ? toBanglaDigits(s) : s
}

const scaledDecimals = (v: number) => (Math.abs(v) >= 1000 ? 0 : Math.abs(v) >= 10 ? 1 : 2)

/**
 * Compact large numbers.
 * English: 456.3 billion / 175.7 million (style 'long') or 456.3bn / 175.7m (style 'short').
 * Bangla: হাজার / লাখ / কোটি / লাখ কোটি, e.g. 175,686,899 -> ১৭.৫৭ কোটি.
 */
export function formatCompact(n: number, lang: Lang, style: 'long' | 'short' = 'long', decimals?: number): string {
  if (!Number.isFinite(n)) return '–'
  const a = Math.abs(n)
  if (lang === 'bn') {
    const steps: [number, string][] = [
      [1e12, 'লাখ কোটি'],
      [1e7, 'কোটি'],
      [1e5, 'লাখ'],
      [1e3, 'হাজার'],
    ]
    for (const [div, word] of steps) {
      if (a >= div) {
        const v = n / div
        return `${formatNumber(v, 'bn', decimals ?? scaledDecimals(v))} ${word}`
      }
    }
    return formatNumber(n, 'bn', decimals ?? (a < 10 && a % 1 ? 2 : 0))
  }
  const steps: [number, string, string][] = [
    [1e12, ' trillion', 'tn'],
    [1e9, ' billion', 'bn'],
    [1e6, ' million', 'm'],
    [1e3, ' thousand', 'k'],
  ]
  for (const [div, long, short] of steps) {
    if (a >= div) {
      const v = n / div
      return formatNumber(v, 'en', decimals ?? scaledDecimals(v)) + (style === 'long' ? long : short)
    }
  }
  return formatNumber(n, 'en', decimals ?? (a < 10 && a % 1 ? 2 : 0))
}

/** Strips trailing zeros after rounding, for axis ticks (1.50 -> 1.5, 2.00 -> 2). */
const trim = (s: string) => (s.includes('.') ? s.replace(/\.?0+$/, '') : s)

export interface FormatOpts {
  decimals?: number
  /** Short form for axis ticks and tight spaces. */
  short?: boolean
}

/** Formats a value in its unit, e.g. "$33.9 billion", "৩,৩৮৮ কোটি ডলার", "74.9 years", "Tk 121.92". */
export function formatValue(n: number | null | undefined, unit: UnitKind, lang: Lang, opts: FormatOpts = {}): string {
  if (n == null || !Number.isFinite(n)) return '–'
  const bn = lang === 'bn'
  const d = opts.decimals
  const num = (dec: number) => (opts.short ? trimLocal(formatNumber(n, lang, dec), lang) : formatNumber(n, lang, dec))
  switch (unit) {
    case 'usd': {
      const raw = formatCompact(n, lang, opts.short ? 'short' : 'long', opts.short ? undefined : d)
      const c = opts.short ? trimNumbers(raw, lang) : raw
      const out = bn ? `${c} ডলার` : `$${c}`
      return n < 0 && !bn ? '-$' + c.replace('-', '') : out
    }
    case 'usd_pc':
    case 'intl_usd_pc': {
      const c = opts.short && Math.abs(n) >= 1000 ? trimNumbers(formatCompact(n, lang, 'short', 1), lang) : formatNumber(n, lang, d ?? 0)
      return bn ? `${c} ডলার` : `$${c}`
    }
    case 'pct':
    case 'pct_change':
      return `${num(d ?? 1)}%`
    case 'people':
      return opts.short ? trimNumbers(formatCompact(n, lang, 'short'), lang) : formatCompact(n, lang, 'long', d)
    case 'years':
      return opts.short ? num(d ?? 0) : bn ? `${num(d ?? 1)} বছর` : `${num(d ?? 1)} years`
    case 'per100':
      return opts.short ? num(d ?? 0) : bn ? `প্রতি ১০০ জনে ${num(d ?? 1)}` : `${num(d ?? 1)} per 100 people`
    case 'per1000':
      return opts.short ? num(d ?? 0) : bn ? `প্রতি হাজারে ${num(d ?? 1)}` : `${num(d ?? 1)} per 1,000`
    case 'births':
      return opts.short ? num(d ?? 1) : bn ? `${num(d ?? 2)} জন সন্তান` : `${num(d ?? 2)} births`
    case 'bdt_per_usd':
      return opts.short ? num(d ?? 0) : bn ? `${num(d ?? 2)} টাকা` : `Tk ${num(d ?? 2)}`
    case 'tco2':
      return opts.short ? num(d ?? 1) : bn ? `${num(d ?? 2)} টন` : `${num(d ?? 2)} t`
    case 'ugm3':
      return opts.short ? num(d ?? 0) : `${num(d ?? 1)} µg/m³`
  }
}

/** Drops trailing zeros inside any number in the string: "1.50tn" -> "1.5tn", "400.0bn" -> "400bn". */
function trimNumbers(s: string, lang: Lang): string {
  const ascii = lang === 'bn' ? fromBanglaDigits(s) : s
  const out = ascii.replace(/(\d+)\.(\d*?)0+(?!\d)/g, (_, i: string, f: string) => (f ? `${i}.${f}` : i))
  return lang === 'bn' ? toBanglaDigits(out) : out
}

function trimLocal(s: string, lang: Lang): string {
  return lang === 'bn' ? toBanglaDigits(trim(fromBanglaDigits(s))) : trim(s)
}

/**
 * Change vs the previous observation. Shares and rates (%, % change) change in
 * percentage points; everything else as a percent change.
 */
export function formatChange(
  change: { abs: number | null; pct: number | null },
  unit: UnitKind,
  lang: Lang,
): string | null {
  const bn = lang === 'bn'
  const sign = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '±')
  if (unit === 'pct' || unit === 'pct_change') {
    if (change.abs == null) return null
    const v = formatNumber(Math.abs(change.abs), lang, 1)
    return `${sign(Number(change.abs.toFixed(1)))}${v} ${bn ? 'শতাংশ পয়েন্ট' : 'pp'}`
  }
  if (change.pct == null) return null
  return `${sign(Number(change.pct.toFixed(1)))}${formatNumber(Math.abs(change.pct), lang, 1)}%`
}

export const formatYear = (y: number, lang: Lang): string => (lang === 'bn' ? toBanglaDigits(y) : String(y))

const MONTHS = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  bn: ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'],
}

/** "2022-08-06" -> "6 Aug 2022" / "৬ আগস্ট ২০২২". Date-only strings are not shifted by time zone. */
export function formatDate(iso: string, lang: Lang, withYear = true): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  if (!m) return iso
  const [, y, mo, d] = m
  const s = `${Number(d)} ${MONTHS[lang][Number(mo) - 1]}${withYear ? ` ${y}` : ''}`
  return lang === 'bn' ? toBanglaDigits(s) : s
}
