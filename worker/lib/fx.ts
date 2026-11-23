/** Currencies we track against the taka (BDT per 1 unit). */
export const FX_CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'SAR', 'AED', 'MYR'] as const
export type FxCurrency = (typeof FX_CURRENCIES)[number]

export const FX_PROVIDER = 'open.er-api.com'
export const FX_URL = 'https://open.er-api.com/v6/latest/USD'

export interface FxSnapshot {
  date: string // YYYY-MM-DD (UTC) the provider says the rates are from
  rates: Record<FxCurrency, number> // BDT per 1 unit
}

/**
 * Parses an open.er-api.com (ExchangeRate-API open access) response with base USD
 * into taka-per-unit rates. Cross rates: BDT per X = (BDT per USD) / (X per USD).
 */
export function parseOpenErApi(json: unknown): FxSnapshot {
  const j = json as { result?: string; base_code?: string; time_last_update_unix?: number; rates?: Record<string, number> }
  if (j?.result !== 'success' || !j.rates) throw new Error('FX provider returned an error')
  if (j.base_code !== 'USD') throw new Error(`Unexpected FX base ${j.base_code}`)
  const bdt = j.rates.BDT
  if (!(bdt > 0)) throw new Error('FX response has no BDT rate')
  const rates = {} as Record<FxCurrency, number>
  for (const c of FX_CURRENCIES) {
    const x = j.rates[c]
    if (!(x > 0)) throw new Error(`FX response has no ${c} rate`)
    rates[c] = round(bdt / x, 6)
  }
  const t = j.time_last_update_unix ? new Date(j.time_last_update_unix * 1000) : new Date()
  return { date: t.toISOString().slice(0, 10), rates }
}

const round = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d
