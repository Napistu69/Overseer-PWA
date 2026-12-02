-- Tribe Voices intake. Nothing in this database is the Record or the Readings.
-- tier is locked to tribe_voices by the CHECK constraint.

CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category TEXT NOT NULL CHECK (category IN ('aphorism', 'string', 'lived_experience')),
  author_handle TEXT,
  title TEXT NOT NULL,
  body_md TEXT NOT NULL CHECK (length(body_md) <= 5000 AND length(body_md) > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  tier TEXT NOT NULL DEFAULT 'tribe_voices' CHECK (tier = 'tribe_voices'),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  reviewed_at TEXT,
  reviewer_note TEXT
);

CREATE INDEX IF NOT EXISTS idx_submissions_status_created
  ON submissions (status, created_at DESC, id DESC);

-- Per-IP intake window. Not part of the public voice record.
CREATE TABLE IF NOT EXISTS submission_rates (
  ip TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  hits INTEGER NOT NULL,
  PRIMARY KEY (ip, window_start)
);
