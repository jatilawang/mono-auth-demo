CREATE TABLE IF NOT EXISTS "identity_auth"."sessions" (
  session_id_hash TEXT PRIMARY KEY,
  encrypted_payload TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  expires_at_unix BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS identity_auth_sessions_expires_at_idx
  ON "identity_auth"."sessions" (expires_at);
