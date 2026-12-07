-- Atomic per-account fixed-window limits for community write actions.
CREATE TABLE IF NOT EXISTS api_action_limits (
  bucket_key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  request_count INTEGER NOT NULL CHECK (request_count >= 0)
);

CREATE INDEX IF NOT EXISTS idx_api_action_limits_window
  ON api_action_limits(window_start);
