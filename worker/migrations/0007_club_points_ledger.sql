-- Keep club collective points separate from members' personal points.
-- No historical personal points are copied into clubs.
CREATE TABLE IF NOT EXISTS club_points_ledger (
  id TEXT PRIMARY KEY,
  club_id TEXT NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id),
  amount INTEGER NOT NULL CHECK (amount BETWEEN -10000 AND 10000 AND amount <> 0),
  reason TEXT NOT NULL,
  reference_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (club_id, reason, reference_id)
);

CREATE INDEX IF NOT EXISTS idx_club_points_club_created
  ON club_points_ledger(club_id, created_at);
