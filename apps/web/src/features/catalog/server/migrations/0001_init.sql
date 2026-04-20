CREATE TABLE IF NOT EXISTS "storefront"."stores" (
  id TEXT PRIMARY KEY,
  owner_sub TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  location TEXT NOT NULL,
  logo TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS "storefront"."products" (
  id TEXT PRIMARY KEY,
  merchant_id TEXT NOT NULL REFERENCES "storefront"."stores"(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL,
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  image TEXT NOT NULL,
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  price INTEGER NOT NULL,
  original_price INTEGER NULL,
  stock INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS storefront_stores_owner_sub_idx
  ON "storefront"."stores" (owner_sub);

CREATE INDEX IF NOT EXISTS storefront_products_merchant_id_idx
  ON "storefront"."products" (merchant_id);

CREATE INDEX IF NOT EXISTS storefront_products_category_id_idx
  ON "storefront"."products" (category_id);
