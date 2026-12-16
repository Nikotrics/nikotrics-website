CREATE TABLE IF NOT EXISTS nikolink_signup_verifications (
  email TEXT PRIMARY KEY COLLATE NOCASE,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  university TEXT NOT NULL,
  institution_country TEXT NOT NULL,
  department TEXT NOT NULL,
  date_of_birth TEXT NOT NULL,
  phone TEXT NOT NULL,
  terms_accepted_at TEXT NOT NULL,
  verification_code_hash TEXT NOT NULL,
  verification_code_salt TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  last_sent_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS nikolink_signup_verifications_created_at_idx
  ON nikolink_signup_verifications (created_at);
