import { INDICATOR_BY_ID, INDICATORS, TOPICS, type TopicId } from '../shared/indicators'

export const SITE_NAME = 'Bangladesh in Data'
const DEFAULT_DESC =
  'Interactive, cited charts about Bangladesh: GDP, remittances, the taka, inflation, fuel prices, population and more, compared with India, Pakistan, Sri Lanka, Vietnam and Nepal. Open data, free to embed.'

export interface PageMeta {
  title: string
  description: string
  image: string // path, made absolute by the caller
  path: string
  jsonLd?: Record<string, unknown>
  noindex?: boolean
}

/** SEO metadata for a SPA path, or null when the path is not a known page (→ 404 meta). */
export function metaFor(pathname: string, origin: string): PageMeta | null {
  const p = pathname.replace(/\/+$/, '') || '/'
  if (p === '/') return { title: `${SITE_NAME}: open data about Bangladesh, charted`, description: DEFAULT_DESC, image: '/og/default.png', path: '/' }

  const ind = /^\/indicator\/([a-z0-9-]+)$/.exec(p)
  if (ind) {
    const i = INDICATOR_BY_ID[ind[1]]
    if (!i) return null
    const peers = i.peers ? ' Compare with India, Pakistan, Sri Lanka, Vietnam, Nepal and South Asia.' : ''
    const description = `${i.blurb.en} Interactive chart of Bangladesh's ${i.short.en.toLowerCase()} by year.${peers} Download CSV or embed. Source: World Bank (CC BY 4.0).`
    return {
      title: `${i.short.en} in Bangladesh: chart and data | ${SITE_NAME}`,
      description,
      image: `/og/${i.id}.png`,
      path: p,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Dataset',
        name: `Bangladesh: ${i.name.en}`,
        description: `${i.unitNote.en} ${i.blurb.en}`,
        url: `${origin}${p}`,
        identifier: i.code,
        keywords: ['Bangladesh', i.short.en, 'World Development Indicators', 'open data'],
        license: 'https://creativecommons.org/licenses/by/4.0/',
        isAccessibleForFree: true,
        spatialCoverage: 'Bangladesh',
        creator: { '@type': 'Organization', name: 'World Bank', url: 'https://data.worldbank.org' },
        distribution: [
          { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${origin}/api/indicator/${i.id}.csv` },
          { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${origin}/api/indicator/${i.id}` },
        ],
      },
    }
  }

  const topic = /^\/topic\/([a-z]+)$/.exec(p)
  if (topic) {
    const t = TOPICS.find((x) => x.id === (topic[1] as TopicId))
    if (!t) return null
    const names = INDICATORS.filter((i) => i.topic === t.id).map((i) => i.short.en.toLowerCase())
    return {
      title: `${t.name.en}: Bangladesh in charts | ${SITE_NAME}`,
      description: `${t.blurb.en} Charts of ${names.slice(0, 5).join(', ')} and more, from open data.`,
      image: '/og/default.png',
      path: p,
    }
  }

  const fixed: Record<string, Omit<PageMeta, 'path'>> = {
    '/compare': {
      title: `Compare indicators and countries | ${SITE_NAME}`,
      description: 'Put any two or three Bangladesh indicators, or Bangladesh and its neighbours, on one chart: actual values, indexed to 100, or dual axis.',
      image: '/og/default.png',
    },
    '/fuel': {
      title: `Fuel prices in Bangladesh: octane, petrol, diesel, kerosene, LPG | ${SITE_NAME}`,
      description: 'Every official retail fuel price change we could verify, with a source link for each: octane, petrol, diesel, kerosene and LPG in taka.',
      image: '/og/fuel.png',
    },
    '/fx': {
      title: `Taka exchange rates today: USD, EUR, GBP, INR, SAR, AED, MYR | ${SITE_NAME}`,
      description: 'Daily taka exchange rates against the dollar, euro, pound, rupee, riyal, dirham and ringgit, plus the official annual rate since 1971.',
      image: '/og/exchange-rate.png',
    },
    '/sources': {
      title: `Data sources and licences | ${SITE_NAME}`,
      description: 'Where every number on Bangladesh in Data comes from, how often it is refreshed, and the licences that let you reuse it.',
      image: '/og/default.png',
    },
  }
  const f = fixed[p]
  return f ? { ...f, path: p } : null
}

export const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export function sitemap(origin: string, lastmod: string): string {
  const paths = ['/', '/compare', '/fuel', '/fx', '/sources', ...TOPICS.map((t) => `/topic/${t.id}`), ...INDICATORS.map((i) => `/indicator/${i.id}`)]
  const urls = paths.map((p) => `  <url><loc>${origin}${p}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}
