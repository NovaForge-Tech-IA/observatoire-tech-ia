-- A submission may optionally designate one club for collective credit.
-- Membership is checked by the Worker at submission time.
ALTER TABLE challenge_submissions
  ADD COLUMN club_id TEXT REFERENCES clubs(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_submissions_club_status
  ON challenge_submissions(club_id, status);
