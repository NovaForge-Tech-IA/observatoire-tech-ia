-- ZYVERIQ security honeytokens: no raw network addresses are stored.
CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL CHECK (event_type = 'security_alert'),
  path TEXT NOT NULL CHECK (length(path) BETWEEN 1 AND 300),
  ip_hash TEXT NOT NULL CHECK (length(ip_hash) = 64),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_events_type_date
  ON audit_events(event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_events_fingerprint_date
  ON audit_events(ip_hash, created_at DESC);
