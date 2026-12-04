PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS wraps (
  slug TEXT PRIMARY KEY,
  profile_key TEXT NOT NULL UNIQUE,
  json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS wraps_created_at_idx ON wraps(created_at);

CREATE TABLE IF NOT EXISTS spend (
  day TEXT PRIMARY KEY,
  credits INTEGER NOT NULL CHECK (credits >= 0)
);

-- Leases serialize concurrent requests for the same profile; stale leases expire.
CREATE TABLE IF NOT EXISTS leases (
  profile_key TEXT PRIMARY KEY,
  token TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

-- Permanent suppression prevents a removed profile from being re-cached.
CREATE TABLE IF NOT EXISTS suppressions (
  profile_key TEXT PRIMARY KEY,
  requested_email TEXT,
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review','approved','rejected')),
  requested_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  reviewed_at TEXT,
  reviewed_by TEXT
);

CREATE TABLE IF NOT EXISTS emails (
  email TEXT NOT NULL,
  slug TEXT,
  source TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY(email, source, slug)
);

-- Manual removal review: inspect pending_review rows and verify requester at
-- the operator's discretion. To approve: DELETE matching wraps, then UPDATE
-- suppressions SET status='approved', reviewed_at=strftime(...), reviewed_by=?
-- WHERE profile_key=? in the same D1 batch. Never clear approved suppressions.
