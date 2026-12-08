-- Zyveriq community API v1. Additive only; preserve existing records.
ALTER TABLE challenge_submissions ADD COLUMN submission_text TEXT NOT NULL DEFAULT '';
ALTER TABLE club_members ADD COLUMN membership_status TEXT NOT NULL DEFAULT 'active'
  CHECK (membership_status IN ('pending', 'active', 'rejected'));
CREATE INDEX IF NOT EXISTS idx_club_membership_status ON club_members(club_id, membership_status);
CREATE TABLE IF NOT EXISTS api_rate_limits (
  subject TEXT NOT NULL,
  route TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (subject, route, window_start)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_points_ledger_challenge_award
  ON points_ledger(reference_id) WHERE reference_id IS NOT NULL AND reason = 'challenge_award';
