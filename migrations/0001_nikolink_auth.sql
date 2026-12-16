CREATE TABLE IF NOT EXISTS nikolink_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  full_name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS nikolink_profiles (
  user_id TEXT PRIMARY KEY REFERENCES nikolink_users (id) ON DELETE CASCADE,
  university TEXT NOT NULL,
  institution_country TEXT NOT NULL,
  department TEXT NOT NULL,
  date_of_birth TEXT NOT NULL,
  phone TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS nikolink_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES nikolink_users (id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS nikolink_sessions_user_id_idx ON nikolink_sessions (user_id);
CREATE INDEX IF NOT EXISTS nikolink_sessions_expires_at_idx ON nikolink_sessions (expires_at);
