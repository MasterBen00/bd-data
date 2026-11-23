-- Bangladesh in Data: initial schema.

-- One row per World Bank indicator. `data` is the JSON payload served by
-- /api/indicator/:id (all countries, all years), so a page view is one row read
-- and a weekly refresh is one row write per indicator (cheap on the Free plan).
CREATE TABLE IF NOT EXISTS wb_series (
  indicator TEXT PRIMARY KEY,          -- our slug, e.g. 'remittances'
  code TEXT NOT NULL,                  -- World Bank code, e.g. 'BX.TRF.PWKR.CD.DT'
  data TEXT NOT NULL,                  -- JSON IndicatorData
  wb_last_updated TEXT,                -- World Bank 'lastupdated'
  fetched_at TEXT NOT NULL             -- ISO time our cron fetched it
);

-- Daily exchange rates, built up by the cron one day at a time.
CREATE TABLE IF NOT EXISTS fx_rates (
  date TEXT NOT NULL,                  -- provider's rate date (UTC), YYYY-MM-DD
  currency TEXT NOT NULL,              -- ISO 4217, e.g. 'USD'
  bdt_per_unit REAL NOT NULL,          -- taka for one unit of `currency`
  provider TEXT NOT NULL,              -- e.g. 'open.er-api.com'
  fetched_at TEXT NOT NULL,
  PRIMARY KEY (date, currency)
);

-- What the cron did, for the sources page ("last refreshed") and debugging.
CREATE TABLE IF NOT EXISTS refresh_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  kind TEXT NOT NULL,                  -- 'wb' | 'fx'
  target TEXT NOT NULL,                -- indicator slug or provider
  ok INTEGER NOT NULL,
  message TEXT
);
CREATE INDEX IF NOT EXISTS refresh_log_at ON refresh_log (at);
