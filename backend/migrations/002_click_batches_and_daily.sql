-- Apply after the existing urls table has been created.
ALTER TABLE urls ADD COLUMN IF NOT EXISTS cache_version INTEGER NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS click_batches (
  batch_id UUID PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS url_daily_clicks (
  url_id BIGINT NOT NULL REFERENCES urls(id) ON DELETE CASCADE,
  day DATE NOT NULL,
  clicks INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (url_id, day)
);

CREATE INDEX IF NOT EXISTS urls_user_id_idx ON urls(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS urls_short_code_key ON urls(short_code);
