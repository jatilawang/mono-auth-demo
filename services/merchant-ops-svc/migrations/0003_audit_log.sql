CREATE TABLE IF NOT EXISTS "merchant_ops"."audit_events" (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  actor_type TEXT NOT NULL,
  actor_subject TEXT NOT NULL,
  actor_display TEXT NULL,
  request_id TEXT NOT NULL,
  request_scope TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  result TEXT NOT NULL,
  event_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS merchant_ops_audit_events_occurred_at_idx
ON "merchant_ops"."audit_events" (occurred_at DESC);

CREATE INDEX IF NOT EXISTS merchant_ops_audit_events_entity_idx
ON "merchant_ops"."audit_events" (entity_type, entity_id, occurred_at DESC);

CREATE INDEX IF NOT EXISTS merchant_ops_audit_events_request_idx
ON "merchant_ops"."audit_events" (request_id, occurred_at DESC);
