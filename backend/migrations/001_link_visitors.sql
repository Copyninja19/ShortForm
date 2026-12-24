CREATE TABLE IF NOT EXISTS link_visitors (
  url_id BIGINT NOT NULL REFERENCES urls(id) ON DELETE CASCADE,
  visitor_id UUID NOT NULL,
  first_seen TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (url_id, visitor_id)
);
