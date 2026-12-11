-- Consolidated additive schema for the Zyveriq community API.
-- Based on main: 0002_community_api.sql ALREADY provides
-- challenge_submissions.submission_text, club_members.membership_status,
-- api_rate_limits, and the original challenge-award uniqueness index.
-- Do not replay the older PR #92 0004_challenge_submission_text.sql here.

ALTER TABLE users
  ADD COLUMN role TEXT NOT NULL DEFAULT 'member'
  CHECK (role IN ('member', 'moderator', 'admin'));

CREATE UNIQUE INDEX IF NOT EXISTS idx_points_challenge_approved_once
  ON points_ledger(reason, reference_id)
  WHERE reason = 'challenge_approved' AND reference_id IS NOT NULL;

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
  reviewed_at TEXT,
  published_challenge_id TEXT UNIQUE
);
CREATE INDEX IF NOT EXISTS idx_challenge_proposals_status_created
  ON challenge_proposals(status, created_at);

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

ALTER TABLE challenge_submissions
  ADD COLUMN club_id TEXT REFERENCES clubs(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_submissions_club_status
  ON challenge_submissions(club_id, status);

CREATE TABLE IF NOT EXISTS api_action_limits (
  bucket_key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  request_count INTEGER NOT NULL CHECK (request_count >= 0)
);
CREATE INDEX IF NOT EXISTS idx_api_action_limits_window
  ON api_action_limits(window_start);

CREATE TABLE IF NOT EXISTS user_blocks (
  blocker_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (blocker_user_id, blocked_user_id),
  CHECK (blocker_user_id <> blocked_user_id)
);
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked
  ON user_blocks(blocked_user_id);
