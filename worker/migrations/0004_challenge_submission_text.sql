-- Store the participant's work without exposing it in the public challenge catalogue.
ALTER TABLE challenge_submissions
  ADD COLUMN submission_text TEXT NOT NULL DEFAULT '';
