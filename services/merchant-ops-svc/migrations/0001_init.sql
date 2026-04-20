CREATE SCHEMA IF NOT EXISTS "merchant_ops";

CREATE TABLE IF NOT EXISTS "merchant_ops"."merchant_categories" (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT NOT NULL,
  examples JSONB NOT NULL,
  source TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  created_by_suggestion_id TEXT NULL,
  owner_boundary TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS merchant_categories_slug_unique_idx
ON "merchant_ops"."merchant_categories" (slug);

CREATE UNIQUE INDEX IF NOT EXISTS merchant_categories_name_lower_unique_idx
ON "merchant_ops"."merchant_categories" ((lower(name)));

CREATE TABLE IF NOT EXISTS "merchant_ops"."merchant_category_suggestions" (
  id TEXT PRIMARY KEY,
  suggested_category_name TEXT NOT NULL,
  business_use_case TEXT NOT NULL,
  requester_name TEXT NOT NULL,
  requester_email TEXT NOT NULL,
  nearest_category_id TEXT NULL,
  created_category_id TEXT NULL,
  owner_boundary TEXT NOT NULL,
  recommended_category_id TEXT NULL,
  review_due_at TIMESTAMPTZ NOT NULL,
  review_reason TEXT NULL,
  reviewed_at TIMESTAMPTZ NULL,
  reviewed_by TEXT NULL,
  status TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL,
  submitted_at_unix BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS merchant_category_suggestions_status_idx
ON "merchant_ops"."merchant_category_suggestions" (status, submitted_at_unix DESC);

CREATE TABLE IF NOT EXISTS "merchant_ops"."merchant_applications" (
  id TEXT PRIMARY KEY,
  business_name TEXT NOT NULL,
  business_description TEXT NOT NULL,
  category_id TEXT NOT NULL,
  category_name TEXT NOT NULL,
  district_name TEXT NOT NULL,
  village_name TEXT NOT NULL,
  email_address TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  owner_boundary TEXT NOT NULL,
  policy_mode TEXT NOT NULL,
  review_sla_label TEXT NOT NULL,
  status TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL,
  submitted_at_unix BIGINT NOT NULL
);
