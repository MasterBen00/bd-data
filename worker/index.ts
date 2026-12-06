import { Hono, type Context } from 'hono'
import { COUNTRIES, COUNTRY_NAMES, type CountryCode } from '../shared/countries'
import { INDICATOR_BY_ID, INDICATORS } from '../shared/indicators'
import { changedObservations, revisionDate, TRACKED_INDICATOR } from '../shared/revisions'
import { latestChange, seriesToCsv, type IndicatorData, type Series } from '../shared/transform'
import { FX_CURRENCIES, FX_PROVIDER } from './lib/fx'
import { runTick } from './refresh'
import { escapeAttr, metaFor, sitemap, SITE_NAME } from './seo'

type AppEnv = { Bindings: Env }
const app = new Hono<AppEnv>()

// ---- Security headers -------------------------------------------------------
// Only /embed/* may be framed by other sites; everything else refuses framing.
const CSP_BASE =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'"

function securityHeaders(h: Headers, embed: boolean) {
  h.set('X-Content-Type-Options', 'nosniff')
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  if (embed) {
    h.delete('X-Frame-Options')
    h.set('Content-Security-Policy', `${CSP_BASE}; frame-ancestors *`)
  } else {
    h.set('X-Frame-Options', 'DENY')
    h.set('Content-Security-Policy', `${CSP_BASE}; frame-ancestors 'none'`)
  }
}

app.use('*', async (c, next) => {
  await next()
  // Responses from env.ASSETS can be immutable; copy before touching headers.
  c.res = new Response(c.res.body, c.res)
  securityHeaders(c.res.headers, c.req.path.startsWith('/embed/'))
})

app.onError((err, c) => {
  console.error(err)
  return c.json({ error: 'Internal error' }, 500)
})

// ---- Edge cache ---------------------------------------------------------------
// Visitors are served from D1 + the Cache API; only the cron talks to upstream APIs.
const EDGE_TTL = 3600

async function cached(
  c: Context<AppEnv>,
  contentType: string,
  produce: () => Promise<string | null>,
  browserTtl = 300,
  version?: () => Promise<string | null | undefined>,
): Promise<Response> {
  const cache = typeof caches !== 'undefined' ? caches.default : null
  // The key carries a cheap "data version" (latest fetch time), so a cron refresh is
  // visible at once instead of after the edge TTL, and an empty DB is never cached.
  const url = new URL(c.req.url)
  if (version) url.searchParams.set('__v', (await version()) ?? 'none')
  const key = new Request(url.toString(), { method: 'GET' })
  if (cache) {
    const hit = await cache.match(key)
    if (hit) {
      const r = new Response(hit.body, hit)
      // The stored copy carries the edge TTL; browsers get the short one, as on a MISS.
      r.headers.set('cache-control', `public, max-age=${browserTtl}`)
      r.headers.set('x-cache', 'HIT')
      return r
    }
  }
  const body = await produce()
  if (body == null) return c.json({ error: 'Not found or not fetched yet' }, 404)
  const headers = {
    'content-type': contentType,
    'cache-control': `public, max-age=${browserTtl}`,
    'access-control-allow-origin': '*',
  }
  if (cache) c.executionCtx.waitUntil(cache.put(key, new Response(body, { headers: { ...headers, 'cache-control': `public, max-age=${EDGE_TTL}` } })))
  return new Response(body, { headers: { ...headers, 'x-cache': 'MISS' } })
}

function getRow(env: Env, id: string, revision?: string) {
  if (revision) {
    return env.DB.prepare("SELECT json_set(data, '$.revisedAt', revised_at) AS data FROM wb_gdp_revisions WHERE revised_at = ?")
      .bind(revision).first<{ data: string }>()
  }
  const query = id === TRACKED_INDICATOR
    ? "SELECT json_set(data, '$.revisedAt', (SELECT MAX(revised_at) FROM wb_gdp_revisions)) AS data FROM wb_series WHERE indicator = ?"
    : 'SELECT data FROM wb_series WHERE indicator = ?'
  return env.DB.prepare(query).bind(id).first<{ data: string }>()
}

const indicatorVersion = (env: Env, id: string, revision?: string) =>
  revision ? Promise.resolve(revision) : env.DB.prepare('SELECT fetched_at FROM wb_series WHERE indicator = ?').bind(id).first<string>('fetched_at')

// ---- API ------------------------------------------------------------------------

/** Latest Bangladesh value, change and a 25-year sparkline for every indicator. */
app.get('/api/summary', (c) =>
  cached(c, 'application/json', async () => {
    const { results } = await c.env.DB.prepare('SELECT data FROM wb_series').all<{ data: string }>()
    const items = results.map((r) => {
      const d = JSON.parse(r.data) as IndicatorData
      const bgd = d.series.BGD ?? []
      return { id: d.id, fetchedAt: d.fetchedAt, wbLastUpdated: d.wbLastUpdated, change: latestChange(bgd), spark: bgd.slice(-25) }
    })
    if (!items.length) return null
    return JSON.stringify({ items, fx: await latestFx(c.env) })
  }, 60, () => c.env.DB.prepare("SELECT coalesce((SELECT MAX(fetched_at) FROM wb_series), '') || '|' || coalesce((SELECT MAX(date) FROM fx_rates), '') AS v").first<string>('v')),
)

app.get('/api/indicator/:file{[a-z0-9-]+\\.csv}', async (c) => {
  const id = c.req.param('file').replace(/\.csv$/, '')
  const ind = INDICATOR_BY_ID[id]
  const revision = c.req.query('revision')
  if (!ind || (revision && id !== TRACKED_INDICATOR)) return c.json({ error: 'Unknown indicator or revision' }, 404)
  const res = await cached(
    c,
    'text/csv; charset=utf-8',
    async () => {
      const row = await getRow(c.env, id, revision)
      if (!row) return null
      const d = JSON.parse(row.data) as IndicatorData
      // Bangladesh first, then peers in a fixed order
      const series = Object.fromEntries(COUNTRIES.filter((k) => d.series[k]?.length).map((k) => [k, d.series[k]!])) as Record<string, Series>
      const labels = Object.fromEntries(Object.keys(series).map((k) => [k, COUNTRY_NAMES[k as CountryCode]?.en ?? k]))
      const chart = new URL(`/indicator/${id}`, c.req.url)
      if (d.revisedAt) chart.searchParams.set('revision', d.revisedAt)
      return seriesToCsv(series, labels, [
        `${ind.name.en} (World Bank code ${ind.code})`,
        `Source: World Bank, World Development Indicators (CC BY 4.0), https://data.worldbank.org/indicator/${ind.code}`,
        `World Bank last updated: ${d.wbLastUpdated ?? 'unknown'}; fetched ${d.fetchedAt}`,
        `Data revision: ${revisionDate(d)}`,
        `Via Bangladesh in Data, ${chart.href}`,
      ])
    },
    3600,
    () => indicatorVersion(c.env, id, revision),
  )
  if (res.ok) res.headers.set('content-disposition', `attachment; filename="bangladesh-${id}.csv"`)
  return res
})

app.get('/api/indicator/:id', (c) => {
  const id = c.req.param('id')
  const revision = c.req.query('revision')
  if (!INDICATOR_BY_ID[id] || (revision && id !== TRACKED_INDICATOR)) return c.json({ error: 'Unknown indicator or revision' }, 404)
  return cached(c, 'application/json', async () => (await getRow(c.env, id, revision))?.data ?? null, 300, () => indicatorVersion(c.env, id, revision))
})

app.get('/api/indicator/gdp/revisions', (c) =>
  cached(c, 'application/json', async () => {
    const { results } = await c.env.DB.prepare('SELECT revised_at FROM wb_gdp_revisions ORDER BY revised_at DESC')
      .all<{ revised_at: string }>()
    return JSON.stringify(results.map((row) => row.revised_at))
  }, 300, () => c.env.DB.prepare('SELECT MAX(revised_at) AS latest FROM wb_gdp_revisions').first<string>('latest')),
)

app.get('/api/indicator/gdp/revisions/:date', (c) => {
  const date = c.req.param('date')
  return cached(c, 'application/json', async () => {
    const { results: [current, previous] } = await c.env.DB
      .prepare('SELECT revised_at, data FROM wb_gdp_revisions WHERE revised_at <= ? ORDER BY revised_at DESC LIMIT 2')
      .bind(date).all<{ revised_at: string; data: string }>()
    if (!current || current.revised_at !== date) return null
    const before = previous ? JSON.parse(previous.data) as IndicatorData : null
    const after = JSON.parse(current.data) as IndicatorData
    return JSON.stringify({
      revisedAt: date,
      previousRevision: previous?.revised_at ?? null,
      changes: before ? changedObservations(before.series, after.series) : [],
    })
  })
})

async function latestFx(env: Env) {
  const row = await env.DB.prepare('SELECT MAX(date) AS d FROM fx_rates').first<{ d: string | null }>()
  if (!row?.d) return null
  const { results } = await env.DB.prepare('SELECT currency, bdt_per_unit FROM fx_rates WHERE date = ?').bind(row.d).all<{
    currency: string
    bdt_per_unit: number
  }>()
  // previous stored day, for the change arrow
  const prevRow = await env.DB.prepare('SELECT MAX(date) AS d FROM fx_rates WHERE date < ?').bind(row.d).first<{ d: string | null }>()
  const prev = prevRow?.d
    ? (await env.DB.prepare('SELECT currency, bdt_per_unit FROM fx_rates WHERE date = ?').bind(prevRow.d).all<{ currency: string; bdt_per_unit: number }>()).results
    : []
  return {
    date: row.d,
    prevDate: prevRow?.d ?? null,
    provider: FX_PROVIDER,
    rates: Object.fromEntries(results.map((r) => [r.currency, r.bdt_per_unit])),
    prev: Object.fromEntries(prev.map((r) => [r.currency, r.bdt_per_unit])),
  }
}

/** Daily taka rates collected by the cron (up to ~3 years). */
app.get('/api/fx', (c) =>
  cached(
    c,
    'application/json',
    async () => {
      const { results } = await c.env.DB.prepare(
        "SELECT date, currency, bdt_per_unit FROM fx_rates WHERE date >= date('now', '-1100 days') ORDER BY date",
      ).all<{ date: string; currency: string; bdt_per_unit: number }>()
      const series: Record<string, [string, number][]> = Object.fromEntries(FX_CURRENCIES.map((k) => [k, []]))
      for (const r of results) series[r.currency]?.push([r.date, r.bdt_per_unit])
      if (!results.length) return null
      return JSON.stringify({ provider: FX_PROVIDER, currencies: FX_CURRENCIES, latest: await latestFx(c.env), series })
    },
    600,
    () => c.env.DB.prepare("SELECT coalesce((SELECT MAX(fetched_at) FROM wb_series), '') || '|' || coalesce((SELECT MAX(date) FROM fx_rates), '') AS v").first<string>('v'),
  ),
)

/** Freshness info for the sources page. */
app.get('/api/status', async (c) => {
  const [wb, fx, log] = await Promise.all([
    c.env.DB.prepare('SELECT indicator, wb_last_updated, fetched_at FROM wb_series ORDER BY indicator').all(),
    c.env.DB.prepare('SELECT MIN(date) AS first, MAX(date) AS last, COUNT(DISTINCT date) AS days FROM fx_rates').first(),
    c.env.DB.prepare('SELECT at, kind, target, ok, message FROM refresh_log ORDER BY id DESC LIMIT 20').all(),
  ])
  return c.json(
    { indicators: wb.results, expected: INDICATORS.length, fx, log: log.results },
    200,
    { 'cache-control': 'public, max-age=60' },
  )
})

/** Constant-time string comparison (hash both sides so lengths don't leak either). */
async function safeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder()
  const [ha, hb] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(a)), crypto.subtle.digest('SHA-256', enc.encode(b))])
  return crypto.subtle.timingSafeEqual(ha, hb)
}

/**
 * Runs one cron tick on demand (e.g. right after the first deploy, to fill D1 sooner).
 * Disabled unless the REFRESH_TOKEN secret is set.
 */
app.post('/api/admin/refresh', async (c) => {
  const token = c.env.REFRESH_TOKEN
  if (!token) return c.json({ error: 'Not enabled' }, 404)
  if (!(await safeEqual(c.req.header('authorization') ?? '', `Bearer ${token}`))) return c.json({ error: 'Unauthorized' }, 401)
  return c.json({ ran: await runTick(c.env) })
})

app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404))

// ---- Embeds -----------------------------------------------------------------------

app.get('/embed/:id', async (c) => {
  const res = await c.env.ASSETS.fetch(new Request(new URL('/embed.html', c.req.url)))
  const out = new Response(res.body, res)
  out.headers.set('cache-control', 'public, max-age=300')
  out.headers.set('X-Robots-Tag', 'noindex')
  return out
})

// ---- SEO: per-page <title>, description, Open Graph, JSON-LD -----------------------

app.get('/sitemap.xml', (c) => {
  const origin = new URL(c.req.url).origin
  return c.body(sitemap(origin, new Date().toISOString().slice(0, 10)), 200, { 'content-type': 'application/xml' })
})

async function spaPage(c: Context<AppEnv>) {
  const url = new URL(c.req.url)
  const res = await c.env.ASSETS.fetch(new Request(new URL('/', url)))
  const meta = metaFor(url.pathname, url.origin)
  const status = meta ? 200 : 404
  const m = meta ?? { title: `Page not found | ${SITE_NAME}`, description: '', image: '/og/default.png', path: url.pathname, noindex: true }
  const abs = (p: string) => `${url.origin}${p}`
  const tags = [
    `<meta name="description" content="${escapeAttr(m.description)}">`,
    `<link rel="canonical" href="${escapeAttr(abs(m.path))}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${SITE_NAME}">`,
    `<meta property="og:title" content="${escapeAttr(m.title)}">`,
    `<meta property="og:description" content="${escapeAttr(m.description)}">`,
    `<meta property="og:url" content="${escapeAttr(abs(m.path))}">`,
    `<meta property="og:image" content="${escapeAttr(abs(m.image))}">`,
    `<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    m.noindex ? `<meta name="robots" content="noindex">` : '',
    meta?.jsonLd ? `<script type="application/ld+json">${JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c')}</script>` : '',
  ].join('')
  const rewritten = new HTMLRewriter()
    .on('title', { element: (el) => void el.setInnerContent(m.title) })
    .on('meta[name="description"]', { element: (el) => void el.remove() })
    .on('head', { element: (el) => void el.append(tags, { html: true }) })
    .transform(res)
  const out = new Response(rewritten.body, { status, headers: res.headers })
  out.headers.set('cache-control', 'public, max-age=0, must-revalidate')
  return out
}

app.get('/', spaPage)
app.get('/indicator/*', spaPage)
app.get('/topic/*', spaPage)
app.get('/compare', spaPage)
app.get('/fuel', spaPage)
app.get('/fx', spaPage)
app.get('/sources', spaPage)

app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw))

export default {
  fetch: app.fetch,
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(runTick(env).then((r) => console.log(r.join('\n'))))
  },
} satisfies ExportedHandler<Env>
