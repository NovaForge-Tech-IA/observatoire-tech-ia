-- Moderation is opt-in: every account starts as a regular member.
ALTER TABLE users
  ADD COLUMN role TEXT NOT NULL DEFAULT 'member'
  CHECK (role IN ('member', 'moderator', 'admin'));

-- Prevent duplicate point awards for the same approved challenge submission.
CREATE UNIQUE INDEX IF NOT EXISTS idx_points_challenge_award_once
  ON points_ledger(reason, reference_id)
  WHERE reason = 'challenge_approved' AND reference_id IS NOT NULL;
