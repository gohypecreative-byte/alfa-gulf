ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS seo_title TEXT NOT NULL DEFAULT '';
ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS seo_description TEXT NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS blog_admin (
  username TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  attempt_window TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS blog_sessions (
  token_hash TEXT PRIMARY KEY,
  username TEXT NOT NULL REFERENCES blog_admin(username) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS blog_sessions_expiry ON blog_sessions(expires_at);
