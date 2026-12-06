-- Community challenge proposals stay private until a moderator approves them.
CREATE TABLE IF NOT EXISTS challenge_proposals (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  title TEXT NOT NULL CHECK (length(title) BETWEEN 5 AND 70),
  description TEXT NOT NULL CHECK (length(description) BETWEEN 30 AND 600),
  theme TEXT NOT NULL CHECK (length(theme) BETWEEN 2 AND 24),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  reviewed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_challenge_proposals_status_created
  ON challenge_proposals(status, created_at);

-- Bind a proposal to the one challenge created by its approval.
-- The unique value also prevents a proposal from being published twice.
ALTER TABLE challenge_proposals ADD COLUMN published_challenge_id TEXT UNIQUE;
