import { closeAuthPool, runAuthMigrations } from "@repo/identity-auth/server";

import { closeStorefrontPool } from "@/features/catalog/server/storefront-db";
import { runStorefrontMigrations } from "@/features/catalog/server/storefront-migrations";

await runAuthMigrations();
await runStorefrontMigrations();
await Promise.all([closeAuthPool(), closeStorefrontPool()]);
