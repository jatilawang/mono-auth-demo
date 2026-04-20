import { z } from "zod";

const requireEnv = (name: string) => {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
};

const requireUrlEnv = (name: string) => {
  const value = requireEnv(name);

  try {
    return new URL(value);
  } catch {
    throw new Error(`Environment variable ${name} must be a valid URL`);
  }
};

const isLocalHostname = (hostname: string) =>
  hostname === "localhost" ||
  hostname === "127.0.0.1" ||
  hostname === "::1" ||
  hostname.endsWith(".local") ||
  !hostname.includes(".");

const isDevelopmentPlaceholder = (value: string) =>
  value.includes("replace-this") || value.includes("dev-secret");

const assertProductionUrlDiscipline = (
  appUrl: URL,
  keycloakPublicUrl: URL,
  keycloakInternalUrl: URL,
) => {
  if (process.env.NODE_ENV !== "production") {
    return;
  }

  if (appUrl.protocol !== "https:" && !isLocalHostname(appUrl.hostname)) {
    throw new Error("APP_URL must use https in production");
  }

  if (
    keycloakPublicUrl.protocol !== "https:" &&
    !isLocalHostname(keycloakPublicUrl.hostname)
  ) {
    throw new Error("KEYCLOAK_PUBLIC_URL must use https in production");
  }

  if (
    keycloakPublicUrl.hostname === keycloakInternalUrl.hostname &&
    keycloakPublicUrl.protocol !== keycloakInternalUrl.protocol
  ) {
    throw new Error(
      "KEYCLOAK_PUBLIC_URL and KEYCLOAK_INTERNAL_URL must not mix protocols for the same hostname",
    );
  }
};

const assertProductionSecretDiscipline = (authSecret: string) => {
  if (process.env.NODE_ENV !== "production") {
    return;
  }

  if (authSecret.trim().length < 32 || isDevelopmentPlaceholder(authSecret)) {
    throw new Error(
      "AUTH_SECRET must be a strong non-placeholder secret with at least 32 characters in production",
    );
  }
};

const authSessionPgConfigSchema = z.object({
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

export type AuthSessionPgConfig = z.infer<typeof authSessionPgConfigSchema>;

let cachedAuthConfig:
  | ReturnType<typeof buildAuthConfig>
  | undefined;

const buildAuthConfig = () => {
  const appUrl = requireUrlEnv("APP_URL");
  const keycloakPublicUrl = requireUrlEnv("KEYCLOAK_PUBLIC_URL");
  const keycloakInternalUrl = requireUrlEnv("KEYCLOAK_INTERNAL_URL");
  const realm = requireEnv("KEYCLOAK_REALM");
  const clientId = requireEnv("KEYCLOAK_CLIENT_ID");
  const clientSecret = requireEnv("KEYCLOAK_CLIENT_SECRET");
  const authSecret = requireEnv("AUTH_SECRET");
  const authSessionPg = authSessionPgConfigSchema.parse({
    database: process.env.AUTH_PGDATABASE ?? "identity_auth",
    host: process.env.AUTH_PGHOST ?? "127.0.0.1",
    password: process.env.AUTH_PGPASSWORD ?? "identity_auth_app",
    port: process.env.AUTH_PGPORT ?? 5432,
    schema: process.env.AUTH_PGSCHEMA ?? "identity_auth",
    sslMode: process.env.AUTH_PGSSLMODE ?? "disable",
    user: process.env.AUTH_PGUSER ?? "identity_auth_app",
  });

  assertProductionUrlDiscipline(appUrl, keycloakPublicUrl, keycloakInternalUrl);
  assertProductionSecretDiscipline(authSecret);

  if (
    process.env.NODE_ENV === "production" &&
    !isLocalHostname(authSessionPg.host) &&
    authSessionPg.sslMode !== "require"
  ) {
    throw new Error(
      "AUTH_PGSSLMODE must be 'require' for non-local Postgres hosts in production",
    );
  }

  const realmPath = `/realms/${realm}/protocol/openid-connect`;
  const normalizedAppUrl = appUrl.toString().replace(/\/$/, "");
  const normalizedKeycloakPublicUrl = keycloakPublicUrl
    .toString()
    .replace(/\/$/, "");
  const normalizedKeycloakInternalUrl = keycloakInternalUrl
    .toString()
    .replace(/\/$/, "");

  return {
    appUrl: normalizedAppUrl,
    authSecret,
    callbackUrl: `${normalizedAppUrl}/api/auth/callback`,
    clientId,
    clientSecret,
    authSessionPg,
    issuerUrl: `${normalizedKeycloakPublicUrl}/realms/${realm}`,
    jwksUrl: `${normalizedKeycloakInternalUrl}${realmPath}/certs`,
    loginUrl: `${normalizedKeycloakPublicUrl}${realmPath}/auth`,
    logoutUrl: `${normalizedKeycloakPublicUrl}${realmPath}/logout`,
    realm,
    tokenUrl: `${normalizedKeycloakInternalUrl}${realmPath}/token`,
  };
};

export const getAuthConfig = () => {
  cachedAuthConfig ??= buildAuthConfig();
  return cachedAuthConfig;
};
