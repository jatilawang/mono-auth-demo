import { Pool } from "pg";
import { z } from "zod";

const storefrontPgConfigSchema = z.object({
  database: z.string().trim().min(1),
  host: z.string().trim().min(1),
  password: z.string(),
  port: z.coerce.number().int().positive(),
  schema: z
    .string()
    .trim()
    .regex(/^[a-z_][a-z0-9_]*$/),
  sslMode: z.enum(["disable", "require"]),
  user: z.string().trim().min(1),
});

const isLocalHostname = (hostname: string) =>
  hostname === "localhost" ||
  hostname === "127.0.0.1" ||
  hostname === "::1" ||
  hostname.endsWith(".local") ||
  !hostname.includes(".");

export const storefrontPgConfig = storefrontPgConfigSchema.parse({
  database: process.env.STOREFRONT_PGDATABASE ?? "storefront",
  host: process.env.STOREFRONT_PGHOST ?? "127.0.0.1",
  password: process.env.STOREFRONT_PGPASSWORD ?? "storefront_app",
  port: process.env.STOREFRONT_PGPORT ?? 5432,
  schema: process.env.STOREFRONT_PGSCHEMA ?? "storefront",
  sslMode: process.env.STOREFRONT_PGSSLMODE ?? "disable",
  user: process.env.STOREFRONT_PGUSER ?? "storefront_app",
});

if (
  process.env.NODE_ENV === "production" &&
  !isLocalHostname(storefrontPgConfig.host) &&
  storefrontPgConfig.sslMode !== "require"
) {
  throw new Error(
    "STOREFRONT_PGSSLMODE must be 'require' for non-local Postgres hosts in production",
  );
}

let storefrontPool: Pool | null = null;

export const quoteIdentifier = (value: string) => `"${value}"`;

export const storefrontSchemaName = quoteIdentifier(storefrontPgConfig.schema);

export const storefrontTableName = (tableName: string) =>
  `${storefrontSchemaName}.${quoteIdentifier(tableName)}`;

export const getStorefrontPool = () => {
  if (!storefrontPool) {
    storefrontPool = new Pool({
      database: storefrontPgConfig.database,
      host: storefrontPgConfig.host,
      password: storefrontPgConfig.password,
      port: storefrontPgConfig.port,
      ssl:
        storefrontPgConfig.sslMode === "require"
          ? { rejectUnauthorized: false }
          : undefined,
      user: storefrontPgConfig.user,
    });
  }

  return storefrontPool;
};

export const closeStorefrontPool = async () => {
  if (!storefrontPool) {
    return;
  }

  await storefrontPool.end();
  storefrontPool = null;
};
