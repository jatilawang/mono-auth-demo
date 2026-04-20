CREATE SCHEMA IF NOT EXISTS "order_management";

CREATE TABLE IF NOT EXISTS "order_management"."orders" (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE,
  buyer_sub TEXT NOT NULL,
  buyer JSONB NOT NULL,
  delivery_address TEXT NOT NULL,
  items JSONB NOT NULL,
  notes TEXT NULL,
  inventory_reservation_id TEXT NULL,
  payment_authorization_id TEXT NULL,
  shipping_fee BIGINT NOT NULL,
  subtotal BIGINT NOT NULL,
  total BIGINT NOT NULL,
  status TEXT NOT NULL,
  placed_at TIMESTAMPTZ NOT NULL,
  placed_at_unix BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS orders_buyer_sub_placed_at_idx
ON "order_management"."orders" (buyer_sub, placed_at_unix DESC);

CREATE TABLE IF NOT EXISTS "order_management"."inventory_reservations" (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE,
  buyer_sub TEXT NOT NULL,
  items JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  created_at_unix BIGINT NOT NULL,
  released_at TIMESTAMPTZ NULL,
  release_reason TEXT NULL,
  status TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS inventory_reservations_buyer_sub_created_at_idx
ON "order_management"."inventory_reservations" (buyer_sub, created_at_unix DESC);

CREATE TABLE IF NOT EXISTS "order_management"."payment_authorizations" (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE,
  amount BIGINT NOT NULL,
  buyer JSONB NOT NULL,
  currency TEXT NOT NULL,
  authorized_at TIMESTAMPTZ NOT NULL,
  authorized_at_unix BIGINT NOT NULL,
  status TEXT NOT NULL,
  void_reason TEXT NULL,
  voided_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS payment_authorizations_authorized_at_idx
ON "order_management"."payment_authorizations" (authorized_at_unix DESC);
