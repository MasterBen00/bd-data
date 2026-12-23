import { COUNTRY_NAMES, PEERS, type CountryCode } from '../../shared/countries'
import { formatDate, formatValue, formatYear } from '../../shared/format'
import type { Indicator, Lang } from '../../shared/indicators'
import { filterRange, latestYearOf, rangeStart, type IndicatorData, type RangeKey, type Series } from '../../shared/transform'
import type { Palette } from './colors'
import { buildOption, type ChartSeries } from './options'

export interface IndicatorChartInput {
  ind: Indicator
  data: IndicatorData
  countries: CountryCode[] // peers to show next to Bangladesh
  range: RangeKey
  lang: Lang
  pal: Palette
  narrow: boolean
  frame?: { title: string; subtitle: string; footer: string }
  animation?: boolean
  plotHeight?: number
  markers?: { x: number; label: string }[]
}

/** Bangladesh plus the selected peers that have data; Bangladesh first. */
export function visibleCountries(data: IndicatorData, peers: CountryCode[]): CountryCode[] {
  return (['BGD', ...PEERS.filter((p) => peers.includes(p))] as CountryCode[]).filter((c) => (data.series[c]?.length ?? 0) > 0)
}

/** The windowed series for the chart, the table and the CSV. */
export function windowed(data: IndicatorData, countries: CountryCode[], range: RangeKey): Record<string, Series> {
  const latest = latestYearOf(data.series, countries)
  const from = rangeStart(range, latest)
  return Object.fromEntries(countries.map((c) => [c, filterRange(data.series[c] ?? [], from)]))
}

export function indicatorOption(i: IndicatorChartInput) {
  const countries = visibleCountries(i.data, i.ind.peers ? i.countries : [])
  const win = windowed(i.data, countries, i.range)
  const series: ChartSeries[] = countries.map((c) => ({
    key: c,
    label: COUNTRY_NAMES[c][i.lang],
    color: i.pal.country[c],
    data: win[c],
    primary: c === 'BGD',
    dashed: c === 'SAS',
  }))
  const multi = series.length > 1
  const kind = multi && i.ind.chart !== 'line' ? 'line' : i.ind.chart
  return buildOption({
    kind,
    series,
    x: 'year',
    lang: i.lang,
    pal: i.pal,
    format: (v) => formatValue(v, i.ind.unit, i.lang, { decimals: i.ind.decimals }),
    axisFormat: (v) => formatValue(v, i.ind.unit, i.lang, { short: true }),
    xFormat: (v) => formatYear(v, i.lang),
    tooltipTitle: (x) => formatYear(x, i.lang),
    endLabels: multi && !i.narrow,
    refLine: i.ind.unit === 'pct_change' ? 0 : undefined,
    frame: i.frame,
    animation: i.animation,
    plotHeight: i.plotHeight,
    markers: i.markers,
  })
}

export const isoDateLabel = (ms: number, lang: Lang, withYear = true) => formatDate(new Date(ms).toISOString().slice(0, 10), lang, withYear)
