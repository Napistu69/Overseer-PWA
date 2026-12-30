-- Sovereign Email + 6-Digit OTP Sign-In (id.overseer.ae)
-- Stores only HMAC-SHA256 hashes of OTP codes and client IPs (zero plaintext OTP or raw IP retention).

ALTER TABLE accounts ADD COLUMN email TEXT;
ALTER TABLE accounts ADD COLUMN email_verified_at INTEGER;

CREATE UNIQUE INDEX IF NOT EXISTS idx_accounts_email ON accounts(email) WHERE email IS NOT NULL;

CREATE TABLE IF NOT EXISTS email_otps (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('login', 'link')),
  account_id TEXT REFERENCES accounts(id) ON DELETE CASCADE,
  attempts INTEGER NOT NULL DEFAULT 0,
  ip_hash TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  consumed_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_email_otps_email_created ON email_otps(email, created_at);
CREATE INDEX IF NOT EXISTS idx_email_otps_ip_created ON email_otps(ip_hash, created_at);
