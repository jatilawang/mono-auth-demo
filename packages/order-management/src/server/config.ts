import { z } from "zod";

const orderManagementPgConfigSchema = z.object({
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

export type OrderManagementPgConfig = z.infer<
  typeof orderManagementPgConfigSchema
>;

const isLocalHostname = (hostname: string) =>
  hostname === "localhost" ||
  hostname === "127.0.0.1" ||
  hostname === "::1" ||
  hostname.endsWith(".local") ||
  !hostname.includes(".");

const parsedOrderManagementPgConfig = orderManagementPgConfigSchema.parse({
  database: process.env.ORDER_MANAGEMENT_PGDATABASE ?? "order_management",
  host: process.env.ORDER_MANAGEMENT_PGHOST ?? "127.0.0.1",
  password:
    process.env.ORDER_MANAGEMENT_PGPASSWORD ?? "order_management_app",
  port: process.env.ORDER_MANAGEMENT_PGPORT ?? 5432,
  schema: process.env.ORDER_MANAGEMENT_PGSCHEMA ?? "order_management",
  sslMode: process.env.ORDER_MANAGEMENT_PGSSLMODE ?? "disable",
  user: process.env.ORDER_MANAGEMENT_PGUSER ?? "order_management_app",
});

if (
  process.env.NODE_ENV === "production" &&
  !isLocalHostname(parsedOrderManagementPgConfig.host) &&
  parsedOrderManagementPgConfig.sslMode !== "require"
) {
  throw new Error(
    "ORDER_MANAGEMENT_PGSSLMODE must be 'require' for non-local Postgres hosts in production",
  );
}

export const orderManagementPgConfig: OrderManagementPgConfig =
  parsedOrderManagementPgConfig;
