-- Keep an immutable baseline and archive any later change to GDP observations
-- in the same transaction as the refresh. Metadata-only refreshes stay current
-- without creating another revision. EXCEPT ignores country key order.
CREATE TABLE wb_gdp_revisions (
  revised_at TEXT PRIMARY KEY,
  data TEXT NOT NULL
);

INSERT INTO wb_gdp_revisions (revised_at, data)
  SELECT fetched_at, data FROM wb_series WHERE indicator = 'gdp';

CREATE TRIGGER wb_gdp_baseline AFTER INSERT ON wb_series
WHEN NEW.indicator = 'gdp'
BEGIN
  INSERT INTO wb_gdp_revisions (revised_at, data) VALUES (NEW.fetched_at, NEW.data);
END;

CREATE TRIGGER wb_gdp_revision AFTER UPDATE OF data ON wb_series
WHEN NEW.indicator = 'gdp' AND (
  EXISTS (
    SELECT key, value FROM json_each(OLD.data, '$.series')
    EXCEPT
    SELECT key, value FROM json_each(NEW.data, '$.series')
  ) OR EXISTS (
    SELECT key, value FROM json_each(NEW.data, '$.series')
    EXCEPT
    SELECT key, value FROM json_each(OLD.data, '$.series')
  )
)
BEGIN
  INSERT INTO wb_gdp_revisions (revised_at, data) VALUES (NEW.fetched_at, NEW.data);
END;
