import type { CountryCode } from '../../shared/countries'

/** Reads chart colours from the CSS tokens, so charts follow the theme. */
export function palette() {
  const cs = getComputedStyle(document.documentElement)
  const v = (n: string) => cs.getPropertyValue(n).trim()
  return {
    text: v('--c-text'),
    muted: v('--c-muted'),
    faint: v('--c-faint'),
    line: v('--c-line'),
    lineStrong: v('--c-line-strong'),
    surface: v('--c-surface'),
    surface2: v('--c-surface-2'),
    ink: v('--c-ink'),
    up: v('--c-up'),
    down: v('--c-down'),
    country: {
      BGD: v('--c-bd'),
      IND: v('--c-ind'),
      PAK: v('--c-pak'),
      LKA: v('--c-lka'),
      VNM: v('--c-vnm'),
      NPL: v('--c-npl'),
      SAS: v('--c-sas'),
    } as Record<CountryCode, string>,
    /** Categorical order for compare-by-indicator (fixed, never cycled). */
    series: [v('--c-bd'), v('--c-pak'), v('--c-ind')],
    accent: '#5b8cff',
    bdRed: v('--c-bd-red'),
  }
}
export type Palette = ReturnType<typeof palette>
