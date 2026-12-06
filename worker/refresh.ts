import { COUNTRIES } from '../shared/countries'
import { INDICATORS } from '../shared/indicators'
import { parseWorldBank, parseWorldBankMeta, type IndicatorData } from '../shared/transform'
import { FX_PROVIDER, FX_URL, parseOpenErApi } from './lib/fx'

/**
 * One hourly Cron Trigger does all upstream work in small steps, so every run stays
 * well inside the Workers Free plan (10 ms CPU, 50 subrequests) and we use a single
 * cron trigger of the account's quota:
 *  - FX: once per UTC day (skips if today's rates are already stored).
 *  - World Bank: up to WB_BATCH indicators whose copy is older than 7 days.
 *    The whole catalog is refreshed about weekly, spread over a few hours.
 */
export const WB_BATCH = 4
export const WB_MAX_AGE_MS = 7 * 86_400_000
const UA = 'BangladeshInData/1.0 (+https://data.baniamin.com)'

const wbUrl = (code: string) =>
  `https://api.worldbank.org/v2/country/${COUNTRIES.join(';')}/indicator/${code}?format=json&per_page=1000&date=1960:2100`
const wbMetaUrl = (code: string) => `https://api.worldbank.org/v2/indicator/${code}?format=json`

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, { headers: { 'user-agent': UA, accept: 'application/json' }, signal: AbortSignal.timeout(20_000) })
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).host}`)
  return res.json()
}

async function log(db: D1Database, kind: string, target: string, ok: boolean, message = '') {
  await db
    .prepare('INSERT INTO refresh_log (at, kind, target, ok, message) VALUES (?, ?, ?, ?, ?)')
    .bind(new Date().toISOString(), kind, target, ok ? 1 : 0, message.slice(0, 500))
    .run()
}

export async function refreshIndicator(db: D1Database, id: string): Promise<IndicatorData> {
  const ind = INDICATORS.find((i) => i.id === id)
  if (!ind) throw new Error(`Unknown indicator ${id}`)
  const [raw, metaRaw] = await Promise.all([getJson(wbUrl(ind.code)), getJson(wbMetaUrl(ind.code)).catch(() => null)])
  const parsed = parseWorldBank(raw)
  if (parsed.pages > 1) throw new Error('World Bank response was paginated; raise per_page')
  if (!parsed.series.BGD?.length) throw new Error('No Bangladesh data in response')
  const meta = metaRaw ? parseWorldBankMeta(metaRaw) : { name: '', sourceNote: '', sourceOrg: '' }
  const data: IndicatorData = {
    id: ind.id,
    code: ind.code,
    name: meta.name || parsed.name,
    sourceNote: meta.sourceNote,
    sourceOrg: meta.sourceOrg,
    wbLastUpdated: parsed.lastUpdated,
    fetchedAt: new Date().toISOString(),
    series: parsed.series,
  }
  await db
    .prepare(
      `INSERT INTO wb_series (indicator, code, data, wb_last_updated, fetched_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(indicator) DO UPDATE SET code = excluded.code, data = excluded.data,
         wb_last_updated = excluded.wb_last_updated, fetched_at = excluded.fetched_at
       WHERE excluded.fetched_at > wb_series.fetched_at`,
    )
    .bind(ind.id, ind.code, JSON.stringify(data), data.wbLastUpdated, data.fetchedAt)
    .run()
  return data
}

/** Indicators that have never been fetched come first, then the oldest. */
export async function staleIndicators(db: D1Database, now = Date.now(), limit = WB_BATCH): Promise<string[]> {
  const { results } = await db.prepare('SELECT indicator, fetched_at FROM wb_series').all<{ indicator: string; fetched_at: string }>()
  const fetched = new Map(results.map((r) => [r.indicator, Date.parse(r.fetched_at)]))
  return INDICATORS.map((i) => ({ id: i.id, at: fetched.get(i.id) ?? 0 }))
    .filter((x) => now - x.at > WB_MAX_AGE_MS)
    .sort((a, b) => a.at - b.at)
    .slice(0, limit)
    .map((x) => x.id)
}

export async function refreshFx(db: D1Database, force = false): Promise<string> {
  const today = new Date().toISOString().slice(0, 10)
  if (!force) {
    const row = await db.prepare('SELECT MAX(date) AS d FROM fx_rates').first<{ d: string | null }>()
    if (row?.d === today) return `fx: already have ${today}`
    // The provider updates once a day and asks clients not to poll: at most one try every 6 h.
    const last = await db.prepare("SELECT MAX(at) AS at FROM refresh_log WHERE kind = 'fx'").first<{ at: string | null }>()
    if (last?.at && Date.now() - Date.parse(last.at) < 6 * 3_600_000) return `fx: skipped, tried at ${last.at}`
  }
  const snap = parseOpenErApi(await getJson(FX_URL))
  const at = new Date().toISOString()
  const stmt = db.prepare(
    'INSERT OR IGNORE INTO fx_rates (date, currency, bdt_per_unit, provider, fetched_at) VALUES (?, ?, ?, ?, ?)',
  )
  await db.batch(Object.entries(snap.rates).map(([cur, rate]) => stmt.bind(snap.date, cur, rate, FX_PROVIDER, at)))
  return `fx: stored ${snap.date}`
}

/** One cron tick. Errors are logged per item and never stop the other steps. */
export async function runTick(env: Env, opts: { forceFx?: boolean; batch?: number } = {}): Promise<string[]> {
  const db = env.DB
  const out: string[] = []
  try {
    const msg = await refreshFx(db, opts.forceFx)
    out.push(msg)
    if (msg.includes('stored')) await log(db, 'fx', FX_PROVIDER, true, msg)
  } catch (e) {
    out.push(`fx failed: ${(e as Error).message}`)
    await log(db, 'fx', FX_PROVIDER, false, (e as Error).message)
  }
  for (const id of await staleIndicators(db, Date.now(), opts.batch ?? WB_BATCH)) {
    try {
      const d = await refreshIndicator(db, id)
      out.push(`wb ${id}: ok (${d.wbLastUpdated})`)
      await log(db, 'wb', id, true, `World Bank lastupdated ${d.wbLastUpdated}`)
    } catch (e) {
      out.push(`wb ${id} failed: ${(e as Error).message}`)
      await log(db, 'wb', id, false, (e as Error).message)
    }
  }
  // Keep the log small.
  await db.prepare("DELETE FROM refresh_log WHERE at < ?").bind(new Date(Date.now() - 60 * 86_400_000).toISOString()).run()
  return out
}
