// Minimal chart for /embed/<indicator> iframes. No Vue: just
// fetch, ECharts and a source line, so third-party pages load as little as possible.
import './embed.css'
import { COUNTRY_NAMES, isCountry, type CountryCode } from '../../shared/countries'
import { formatValue, formatYear } from '../../shared/format'
import { INDICATOR_BY_ID, type Lang } from '../../shared/indicators'
import { TRACKED_INDICATOR } from '../../shared/revisions'
import { isRange, latestChange, type IndicatorData } from '../../shared/transform'
import { palette } from '../charts/colors'
import { indicatorOption, visibleCountries } from '../charts/indicatorChart'

const root = document.getElementById('embed')!
const q = new URLSearchParams(location.search)
const id = decodeURIComponent(location.pathname.split('/').filter(Boolean)[1] ?? '')
const ind = INDICATOR_BY_ID[id]
const lang: Lang = q.get('lang') === 'bn' ? 'bn' : 'en'
const themeQ = q.get('theme')
const theme = themeQ === 'light' || themeQ === 'dark' ? themeQ : matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
const range = isRange(q.get('range')) ? (q.get('range') as 'all') : 'all'
const compare = (q.get('compare') ?? '').split(',').filter(isCountry).filter((c) => c !== 'BGD') as CountryCode[]
const revision = id === TRACKED_INDICATOR ? q.get('revision') : null

document.documentElement.dataset.theme = theme
document.documentElement.lang = lang

const el = (tag: string, cls: string, text?: string) => {
  const e = document.createElement(tag)
  e.className = cls
  if (text != null) e.textContent = text
  return e
}

function message(text: string) {
  root.replaceChildren(el('p', 'e-msg', text))
}

async function main() {
  if (!ind) return message('Unknown chart.')
  document.title = `Bangladesh: ${ind.short.en} · Bangladesh in Data`
  const res = await fetch(`/api/indicator/${ind.id}${revision ? '?revision=' + encodeURIComponent(revision) : ''}`)
  if (!res.ok) return message(lang === 'bn' ? 'উপাত্ত এখনো প্রস্তুত নয়।' : 'Data not available yet.')
  const data = (await res.json()) as IndicatorData
  const pal = palette()
  const countries = visibleCountries(data, ind.peers ? compare : [])
  const page = new URL(`/indicator/${ind.id}`, location.origin)
  if (range !== 'all') page.searchParams.set('range', range)
  if (compare.length) page.searchParams.set('compare', compare.join(','))
  if (revision) page.searchParams.set('revision', revision)

  const head = el('div', 'e-head')
  const title = el('h1', 'e-title', lang === 'bn' ? `বাংলাদেশ: ${ind.short.bn}` : `Bangladesh: ${ind.short.en}`)
  head.append(title)
  const last = latestChange(data.series.BGD)
  if (last) {
    const latest = el('span', 'e-latest')
    const b = el('b', '', formatValue(last.value, ind.unit, lang, { decimals: ind.decimals }))
    latest.append(b, ` · ${formatYear(last.year, lang)}`)
    head.append(latest)
  }
  root.replaceChildren(head)
  if (countries.length > 1) {
    const legend = el('div', 'e-legend')
    for (const c of countries) {
      const s = el('span', '')
      const dot = el('i', '')
      dot.style.background = pal.country[c]
      s.append(dot, COUNTRY_NAMES[c][lang])
      legend.append(s)
    }
    root.append(legend)
  }
  const chartEl = el('div', 'e-chart')
  chartEl.setAttribute('role', 'img')
  chartEl.setAttribute('aria-label', `${ind.name.en} chart`)
  root.append(chartEl)

  const foot = el('div', 'e-foot')
  const src = document.createElement('span')
  const wb = Object.assign(document.createElement('a'), {
    href: `https://data.worldbank.org/indicator/${ind.code}?locations=BD`,
    target: '_blank',
    rel: 'noopener',
    textContent: 'World Bank WDI',
  })
  src.append(`${lang === 'bn' ? 'সূত্র' : 'Source'}: `, wb, ` (${ind.code}), CC BY 4.0`)
  const brand = Object.assign(document.createElement('a'), { href: page.href, target: '_blank', rel: 'noopener', className: 'e-brand', textContent: 'Bangladesh in Data ↗' })
  foot.append(src, brand)
  root.append(foot)

  const echarts = (await import('../charts/echarts')).default
  const chart = echarts.init(chartEl, undefined, { renderer: 'canvas' })
  const render = () =>
    chart.setOption(indicatorOption({ ind, data, countries: compare, range, lang, pal, narrow: chartEl.clientWidth < 480 }), { notMerge: true })
  render()
  let w = chartEl.clientWidth
  new ResizeObserver(() => {
    chart.resize()
    if ((w < 480) !== (chartEl.clientWidth < 480)) render()
    w = chartEl.clientWidth
  }).observe(chartEl)
}

main().catch(() => message('Could not load the chart.'))
