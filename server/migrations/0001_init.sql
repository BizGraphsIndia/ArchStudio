-- ArchFlow Studio schema for Cloudflare D1.
-- Apply with:  npx wrangler d1 migrations apply archflow --remote
-- Dates are stored as epoch milliseconds (same as the local SQLite file).
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  job_title TEXT,
  company TEXT,
  bio TEXT,
  avatar_color TEXT DEFAULT '#2563eb',
  role TEXT NOT NULL DEFAULT 'user',
  preferences TEXT,
  created_at INTEGER NOT NULL,
  last_login_at INTEGER
);

CREATE TABLE IF NOT EXISTS usage_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  diagram_type TEXT,
  element_count INTEGER,
  meta TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_usage_user_time ON usage_events(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_usage_type ON usage_events(event_type);
