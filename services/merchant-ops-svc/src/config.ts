import { timingSafeEqual } from "node:crypto";

import { z } from "zod";

const envBooleanSchema = z
  .union([z.boolean(), z.string()])
  .transform((value, context) => {
    if (typeof value === "boolean") {
      return value;
    }

    const normalized = value.trim().toLowerCase();

    if (["1", "true", "yes", "on"].includes(normalized)) {
      return true;
    }

    if (["0", "false", "no", "off"].includes(normalized)) {
      return false;
    }

    context.addIssue({
      code: "custom",
      message: "Expected a boolean-like environment value.",
    });

    return z.NEVER;
  });

const merchantOpsPgConfigSchema = z.object({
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

const merchantOpsRabbitMqConfigSchema = z.object({
  enabled: envBooleanSchema,
  exchange: z.string().trim().min(1),
  heartbeatSeconds: z.coerce.number().int().positive(),
  outboxBatchSize: z.coerce.number().int().positive(),
  outboxPollIntervalMs: z.coerce.number().int().positive(),
  password: z.string(),
  publishTimeoutMs: z.coerce.number().int().positive(),
  url: z.string().trim().url(),
  username: z.string().trim().min(1),
  vhost: z.string().min(1),
});

const merchantOpsServiceConfigSchema = z.object({
  authToken: z.string().trim().min(16),
  host: z.string().trim().min(1),
  logLevel: z.enum(["debug", "info", "warn", "error"]),
  maxBodyBytes: z.coerce.number().int().positive(),
  port: z.coerce.number().int().positive(),
  publicRateLimitMaxRequests: z.coerce.number().int().positive(),
  publicRateLimitWindowMs: z.coerce.number().int().positive(),
  serviceName: z.literal("merchant-ops-svc"),
});

export type MerchantOpsPgConfig = z.infer<typeof merchantOpsPgConfigSchema>;
export type MerchantOpsRabbitMqConfig = z.infer<
  typeof merchantOpsRabbitMqConfigSchema
>;
export type MerchantOpsServiceConfig = z.infer<
  typeof merchantOpsServiceConfigSchema
> & {
  pg: MerchantOpsPgConfig;
  rabbitmq: MerchantOpsRabbitMqConfig;
};

const isLocalHostname = (hostname: string) =>
  hostname === "localhost" ||
  hostname === "127.0.0.1" ||
  hostname === "::1" ||
  hostname.endsWith(".local") ||
  !hostname.includes(".");

const isPlaceholderSecret = (value: string) =>
  value.includes("replace-this") || value.endsWith("_app") || value === "guest";

const assertProductionConfigDiscipline = (
  config: z.infer<typeof merchantOpsServiceConfigSchema>,
  pg: MerchantOpsPgConfig,
  rabbitmq: MerchantOpsRabbitMqConfig,
) => {
  if (process.env.NODE_ENV !== "production") {
    return;
  }

  if (isPlaceholderSecret(config.authToken)) {
    throw new Error(
      "MERCHANT_OPS_SERVICE_AUTH_TOKEN must not use a development placeholder in production",
    );
  }

  if (!isLocalHostname(pg.host) && pg.sslMode !== "require") {
    throw new Error(
      "MERCHANT_OPS_PGSSLMODE must be 'require' for non-local Postgres hosts in production",
    );
  }

  if (rabbitmq.enabled) {
    const brokerUrl = new URL(rabbitmq.url);

    if (
      !isLocalHostname(brokerUrl.hostname) &&
      !["amqps:", "https:"].includes(brokerUrl.protocol)
    ) {
      throw new Error(
        "MERCHANT_OPS_RABBITMQ_URL must use amqps or https for non-local brokers in production",
      );
    }
  }
};

const parsedServiceConfig = merchantOpsServiceConfigSchema.parse({
  authToken:
    process.env.MERCHANT_OPS_SERVICE_AUTH_TOKEN ??
    "replace-this-merchant-ops-service-token",
  host: process.env.MERCHANT_OPS_SERVICE_HOST ?? "0.0.0.0",
  logLevel: process.env.MERCHANT_OPS_SERVICE_LOG_LEVEL ?? "info",
  maxBodyBytes: process.env.MERCHANT_OPS_SERVICE_MAX_BODY_BYTES ?? 16_384,
  port: process.env.MERCHANT_OPS_SERVICE_PORT ?? 4001,
  publicRateLimitMaxRequests:
    process.env.MERCHANT_OPS_PUBLIC_RATE_LIMIT_MAX_REQUESTS ?? 20,
  publicRateLimitWindowMs:
    process.env.MERCHANT_OPS_PUBLIC_RATE_LIMIT_WINDOW_MS ?? 60_000,
  serviceName: process.env.MERCHANT_OPS_SERVICE_NAME ?? "merchant-ops-svc",
});

const parsedPgConfig = merchantOpsPgConfigSchema.parse({
  database: process.env.MERCHANT_OPS_PGDATABASE ?? "merchant_ops",
  host: process.env.MERCHANT_OPS_PGHOST ?? "127.0.0.1",
  password: process.env.MERCHANT_OPS_PGPASSWORD ?? "merchant_ops_app",
  port: process.env.MERCHANT_OPS_PGPORT ?? 5432,
  schema: process.env.MERCHANT_OPS_PGSCHEMA ?? "merchant_ops",
  sslMode: process.env.MERCHANT_OPS_PGSSLMODE ?? "disable",
  user: process.env.MERCHANT_OPS_PGUSER ?? "merchant_ops_app",
});

const parsedRabbitMqConfig = merchantOpsRabbitMqConfigSchema.parse({
  enabled: process.env.MERCHANT_OPS_RABBITMQ_ENABLED ?? "false",
  exchange: process.env.MERCHANT_OPS_RABBITMQ_EXCHANGE ?? "merchant-ops",
  heartbeatSeconds:
    process.env.MERCHANT_OPS_RABBITMQ_HEARTBEAT_SECONDS ?? 30,
  outboxBatchSize:
    process.env.MERCHANT_OPS_RABBITMQ_OUTBOX_BATCH_SIZE ?? 20,
  outboxPollIntervalMs:
    process.env.MERCHANT_OPS_RABBITMQ_OUTBOX_POLL_INTERVAL_MS ?? 1000,
  password: process.env.MERCHANT_OPS_RABBITMQ_PASSWORD ?? "guest",
  publishTimeoutMs:
    process.env.MERCHANT_OPS_RABBITMQ_PUBLISH_TIMEOUT_MS ?? 5000,
  url:
    process.env.MERCHANT_OPS_RABBITMQ_URL ??
    "amqp://guest:guest@127.0.0.1:5672/%2F",
  username: process.env.MERCHANT_OPS_RABBITMQ_USERNAME ?? "guest",
  vhost: process.env.MERCHANT_OPS_RABBITMQ_VHOST ?? "/",
});

assertProductionConfigDiscipline(
  parsedServiceConfig,
  parsedPgConfig,
  parsedRabbitMqConfig,
);

export const merchantOpsServiceConfig: MerchantOpsServiceConfig = {
  ...parsedServiceConfig,
  pg: parsedPgConfig,
  rabbitmq: parsedRabbitMqConfig,
};

export const isMerchantOpsServiceAuthTokenValid = (
  config: MerchantOpsServiceConfig,
  candidateToken: string | null,
) => {
  if (!candidateToken) {
    return false;
  }

  const expected = Buffer.from(config.authToken);
  const received = Buffer.from(candidateToken);

  if (expected.length !== received.length) {
    return false;
  }

  return timingSafeEqual(expected, received);
};
