# Bangladesh in Data

Interactive, cited charts about Bangladesh built on open data: the economy, people, money and prices, development and the environment, each compared with India, Pakistan, Sri Lanka, Vietnam, Nepal and the South Asia aggregate. Every chart has a source line, a data table, a CSV download, a PNG export and an embeddable `<iframe>`. The UI works in English and Bangla (Bangla digits and lakh/crore formatting).

Live at **https://data.baniamin.com** once deployed. Made by [Baniamin Shams](https://baniamin.com).

## Data sources and licences

| Data | Source | Licence | How often |
|---|---|---|---|
| 30 annual indicators (GDP, remittances, inflation, population, internet, CO₂ …) | [World Bank Indicators API](https://datahelpdesk.worldbank.org/knowledgebase/articles/889392), World Development Indicators. No key. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) ([terms](https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets)) | Each indicator re-fetched weekly |
| Long-run exchange rate (taka per US$, annual average since 1971) | World Bank `PA.NUS.FCRF` | CC BY 4.0 | Weekly |
| Daily taka rates vs USD, EUR, GBP, INR, SAR, AED, MYR | [ExchangeRate-API open access](https://www.exchangerate-api.com/docs/free) (`open.er-api.com/v6/latest/USD`), no key; cross rates computed from the USD base | Free; attribution required ("Rates By Exchange Rate API", shown on the page); caching allowed | Once a day, stored in D1 so the site builds its own daily series from the day it goes live |
| Fuel prices (octane, petrol, diesel, kerosene, LPG) | Hand-curated [`data/fuel-prices.json`](data/fuel-prices.json): official price changes as reported by The Daily Star, The Business Standard, The Financial Express, UNB, bdnews24.com and Dhaka Tribune. A source URL for every entry. | Facts from public announcements; we link every report | By hand (see below) |

Why ExchangeRate-API: it covers BDT, needs no key, allows server-side use and caching. ECB reference rates (and Frankfurter, which wraps them) do not include the taka. These are market mid-rates, not Bangladesh Bank's official rate; the page says so.

The indicator catalogue (codes, names in both languages, units, chart type) lives in [`shared/indicators.ts`](shared/indicators.ts). Short editorial blurbs there carry no numbers, so they can't go stale; every number on the site comes from the data.

### Event markers

Charts with relevant events have an **Events** toggle, off by default. It adds numbered markers and a matching list with dates and sources in both languages. PNG exports include the markers when the toggle is on; CSV files and embeds never do. The nine events live in [`shared/events.ts`](shared/events.ts). Add one only if its date is stated on a page you have read, and keep the wording neutral: a marker gives context and does not claim a cause.

### Fuel dataset: scope and gaps

74 entries, Nov 2021 to Oct 2026, each checked against a fetched page (most against two). The government's own sites (bpc.gov.bd, the energy ministry's gazettes, berc.org.bd) could not be fetched during research, so all sources are news reports of the official announcements. Known gaps, deliberately left out rather than guessed:

- monthly decisions for Aug, Oct and Dec 2024, Mar and Jul 2025 and Sep–Nov 2025 (prices around them suggest "unchanged" but this is not confirmed);
- octane and petrol before Aug 2022;
- most LPG months. The LPG chart shows only verified months as dots.

Effective dates follow the reports. Where outlets disagree on the date, the entry has a `note` (e.g. the Aug 2022 cut).

## Adding fuel-price entries

1. Find the announcement in a reputable outlet (or the BPC / Energy Division / BERC notice itself). The page must state the new price and when it takes effect.
2. Add one object per product that changed to `entries` in [`data/fuel-prices.json`](data/fuel-prices.json), keeping the array sorted by date:

   ```json
   {
     "date": "2026-12-01",
     "product": "diesel",
     "price": 133,
     "unit": "litre",
     "source_url": "https://…",
     "publisher": "The Daily Star",
     "quote": "a short sentence from the page that contains the number",
     "cross_check_url": "https://… (optional, a second source)",
     "note": "optional, e.g. a date discrepancy"
   }
   ```

   - `date`: the **effective** date, `YYYY-MM-DD` (not the announcement date if they differ).
   - `product`: `octane` | `petrol` | `diesel` | `kerosene` | `lpg`.
   - `unit`: `litre` for petroleum products, `kg` for LPG (BERC's per-kg retail price incl. VAT; if only the 12 kg cylinder price is published, leave LPG out).
   - Only record products whose price **changed**.
3. Update `last_reviewed`, then run `npm test`. The test fails on a missing source URL, an unknown product, a wrong unit, a bad or future date, a duplicate, or unsorted entries.
4. Commit and deploy. The data is bundled with the site, so no database step is needed.

If you can't confirm a number from a page you have read, leave it out.

## Architecture

One Cloudflare Worker serves everything (Free plan):

```
browser ──► Worker (Hono) ──► /api/*        JSON + CSV from D1, edge-cached (Cache API)
                         ├─► /embed/:id     embed.html, framable (frame-ancestors *)
                         ├─► page routes    index.html + per-page <title>/OG/JSON-LD (HTMLRewriter)
                         └─► everything else  static assets (Vue SPA, fonts, OG images)

Cron "17 * * * *" ──► runTick(): FX once a day, ~4 stale World Bank indicators per run ──► D1
```

- **Front end**: Vue 3 + Vite + TypeScript + Tailwind CSS v4, Midnight Signal design tokens ([`src/tokens.css`](src/tokens.css)). Charts use tree-shaken Apache ECharts (canvas), lazy-loaded so first paint never waits for it; home-page sparklines are plain SVG. Chart colours were validated for contrast and colour-blind separation in both themes. Bangladesh is the green line and the peers use muted hues, with direct end labels and a chip legend.
- **Embeds**: a second Vite entry ([`embed.html`](embed.html), [`src/embed/main.ts`](src/embed/main.ts)) without Vue: one fetch, ECharts and a source line. `/embed/<indicator>?range=5y|10y|20y|all&theme=dark|light&compare=IND,PAK&lang=bn`.
- **Worker** ([`worker/index.ts`](worker/index.ts)): API, security headers (`X-Frame-Options: DENY` and `frame-ancestors 'none'` everywhere except `/embed/*`), SEO tags, sitemap, cron.
- **Storage** ([`migrations/0001_init.sql`](migrations/0001_init.sql)): `wb_series` holds one JSON row per indicator (all 7 countries, all years). A page view is one row read; a refresh is one row write. `fx_rates` holds daily rates, `refresh_log` what the cron did.
- **Caching**: API responses go through the Cache API, keyed by a cheap "data version" (latest `fetched_at`), so a refresh shows at once and an empty database is never cached. Visitors never reach the World Bank or the FX provider.
- **Why one hourly cron and not a weekly + a daily one**: the Free plan gives 10 ms CPU per invocation and a few cron triggers per account. Parsing 30 World Bank responses in one run would exceed that, so each hourly run does a small slice: FX if today's rates are missing (at most one attempt per 6 h, as the provider asks), plus up to 4 indicators older than 7 days. The whole catalogue refreshes about once a week.
- **SEO**: per-indicator titles, descriptions, canonical URLs, Open Graph images ([`public/og`](public/og), generated by `npm run og`) and schema.org `Dataset` JSON-LD with CSV/JSON download links, so pages can show up in Google Dataset Search. `/sitemap.xml` lists every page.
- **Shared logic** ([`shared/`](shared)): World Bank parsing, ranges, change, indexing to 100, peer ranking, CSV, number formatting (Bangla digits, lakh/crore). It's unit-tested and used by both the Worker and the browser.

### API

| Endpoint | Returns |
|---|---|
| `GET /api/summary` | Latest Bangladesh value, change and sparkline for every indicator, plus today's FX |
| `GET /api/indicator/:id` | All countries, all years, World Bank metadata (`/api/indicator/remittances`) |
| `GET /api/indicator/:id.csv` | The same as CSV, with source comment lines |
| `GET /api/fx` | Daily taka rates collected so far |
| `GET /api/status` | Freshness of every series and the last cron runs |
| `POST /api/admin/refresh` | Runs one cron tick now. Needs `Authorization: Bearer $REFRESH_TOKEN`; returns 404 if the secret isn't set |

All `GET` endpoints send `Access-Control-Allow-Origin: *`.

## Local development

Requirements: Node 22+ and npm.

```bash
npm install
npm run db:migrate:local     # create the local D1 tables
npm run dev                  # http://localhost:5173 (Vite + the Worker in workerd)
```

The local database starts empty. Trigger the cron to fill it. Each call does one tick, so run it about 8 times to fetch all 30 indicators:

```bash
curl http://localhost:5173/cdn-cgi/handler/scheduled
```

(With the Vite plugin the scheduled handler is at `/cdn-cgi/handler/scheduled`. `/__scheduled` is the equivalent under `wrangler dev --test-scheduled`.)

Other scripts:

```bash
npm test             # unit tests (data transforms, formatting, fuel dataset, FX parsing, SEO)
npm run typecheck    # vue-tsc for app, worker, tests and config
npm run build        # typecheck + client and Worker build into dist/
npm run og           # regenerate Open Graph images after adding/renaming an indicator
```

To add an indicator: add an entry to `INDICATORS` in `shared/indicators.ts` (find the code at data.worldbank.org), run `npm run og`, and the next cron tick fetches it.

## Deploy to Cloudflare

Deploy as a **Worker** (Workers & Pages → Create → Import a repository), not Pages.

1. Create the database once and paste its id into `wrangler.jsonc` (replace `REPLACE_WITH_D1_DATABASE_ID`):

   ```bash
   npx wrangler login
   npx wrangler d1 create bd-data-db
   ```

2. Apply migrations to the remote database **before** the first deploy, and on every deploy that adds a migration (a sibling app shipped a 500 because this was skipped):

   ```bash
   npx wrangler d1 migrations apply bd-data-db --remote && npx wrangler deploy
   ```

   `npm run deploy` runs exactly that. `wrangler.jsonc` has `"build": { "command": "npm run build:only" }`, so a bare `npx wrangler deploy` from a clean checkout builds first.

3. Git-connected Workers Builds settings:
   - Build command: `npm run build`
   - Deploy command: `npx wrangler d1 migrations apply bd-data-db --remote && npx wrangler deploy`
   - Environment variable: `NODE_VERSION=22`

4. Custom domain: `wrangler.jsonc` already has `"routes": [{ "pattern": "data.baniamin.com", "custom_domain": true }]`, so the first deploy attaches it (the `baniamin.com` zone must be on the same account).

5. Fill the data. The hourly cron fills D1 within about 8 hours. To fill it sooner, set a secret and call the refresh endpoint a few times:

   ```bash
   npx wrangler secret put REFRESH_TOKEN
   curl -X POST -H "Authorization: Bearer <token>" https://data.baniamin.com/api/admin/refresh
   ```

Free-plan budget: one cron trigger, about 30 World Bank fetches a week, one FX fetch a day, D1 writes of a few hundred rows a week, and a few small reads per uncached page view.

## Project layout

```
data/fuel-prices.json   curated fuel prices (edit by hand, validated by tests)
migrations/             D1 schema
shared/                 catalogue, transforms, formatting, fuel validation (Worker + browser)
worker/                 Hono app, cron refresh, SEO, FX parsing
src/                    Vue app (pages, components, charts), embed entry
scripts/og.ts           Open Graph image generator (satori + resvg)
test/                   Vitest unit tests
```

## Licence

Code © Baniamin Shams. Data belongs to its publishers under the licences above: credit the World Bank (CC BY 4.0) and ExchangeRate-API when you reuse charts.

## Licence

The code is open source under the [MIT licence](LICENSE). The data keeps the licences listed under "Data sources and licences".
