CREATE TABLE IF NOT EXISTS "merchant_ops"."event_outbox" (
  id TEXT PRIMARY KEY,
  event_name TEXT NOT NULL,
  routing_key TEXT NOT NULL,
  event_payload JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  attempt_count INTEGER NOT NULL DEFAULT 0,
  next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_error TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at TIMESTAMPTZ NULL,
  CHECK (status IN ('pending', 'published'))
);

CREATE INDEX IF NOT EXISTS merchant_ops_event_outbox_pending_idx
ON "merchant_ops"."event_outbox" (status, next_attempt_at, created_at);
