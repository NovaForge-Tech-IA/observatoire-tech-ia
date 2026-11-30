-- Public feedback: visitor comments are private until manual moderation.
-- Store only an HMAC fingerprint of the network address; never store raw IP addresses.
CREATE TABLE IF NOT EXISTS feedback_comments (
  id TEXT PRIMARY KEY,
  pseudonym TEXT NOT NULL DEFAULT 'Visiteur',
  message TEXT NOT NULL CHECK (length(message) BETWEEN 10 AND 1000),
  ip_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_feedback_comments_status_date
  ON feedback_comments(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_comments_ip_date
  ON feedback_comments(ip_hash, created_at DESC);

CREATE TABLE IF NOT EXISTS feedback_ratings (
  id TEXT PRIMARY KEY,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_feedback_ratings_ip_date
  ON feedback_ratings(ip_hash, created_at DESC);
