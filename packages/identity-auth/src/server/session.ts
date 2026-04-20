import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { getAuthConfig } from "./config.ts";
import { authTableName, getAuthPool } from "./db.ts";
import { appendResponseCookie, getRequestCookie } from "./http.ts";
import { runAuthMigrations } from "./migrations.ts";

export const AUTH_SESSION_COOKIE = "mono_auth_session";
export const AUTH_STATE_COOKIE = "mono_auth_state";

export type SessionUser = {
  email?: string;
  emailVerified?: boolean;
  name?: string;
  preferredUsername?: string;
  roles: string[];
  sub: string;
};

export type AuthSession = {
  expiresAt: number;
  idToken?: string;
  user: SessionUser;
};

export type AuthState = {
  codeVerifier: string;
  issuedAt: number;
  nonce: string;
  returnTo: string;
  state: string;
};

const normalizeSessionRoles = (roles: unknown) =>
  Array.from(
    new Set(
      Array.isArray(roles)
        ? roles.filter((role): role is string => typeof role === "string" && role.trim().length > 0)
        : [],
    ),
  ).sort();

const normalizeSession = (session: AuthSession): AuthSession => ({
  ...session,
  user: {
    ...session.user,
    roles: normalizeSessionRoles(session.user.roles),
  },
});

const SESSION_MAX_AGE_SECONDS = Number(
  process.env.AUTH_SESSION_MAX_AGE_SECONDS ?? 60 * 15,
);
const SESSION_PURGE_INTERVAL_SECONDS = Number(
  process.env.AUTH_SESSION_PURGE_INTERVAL_SECONDS ?? 60 * 5,
);
const SESSION_CLOCK_SKEW_SECONDS = 30;
const STATE_MAX_AGE_SECONDS = 60 * 10;
let lastSessionPurgeAt = 0;
let purgeSessionsPromise: Promise<void> | null = null;

const getCookieKey = () =>
  createHash("sha256").update(getAuthConfig().authSecret).digest();

const decode = (value: string) => Buffer.from(value, "base64url");

const encrypt = (payload: string) => {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getCookieKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(payload, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return [iv, tag, encrypted]
    .map((part) => part.toString("base64url"))
    .join(".");
};

const decrypt = (value: string) => {
  const [ivPart, tagPart, dataPart] = value.split(".");

  if (!ivPart || !tagPart || !dataPart) {
    return null;
  }

  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      getCookieKey(),
      decode(ivPart),
    );

    decipher.setAuthTag(decode(tagPart));

    return Buffer.concat([
      decipher.update(decode(dataPart)),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return null;
  }
};

const isSessionId = (value?: string): value is string =>
  Boolean(value && /^[A-Za-z0-9_-]{20,}$/.test(value));

const getNowInSeconds = () => Math.floor(Date.now() / 1000);

const getSessionIdHash = (sessionId: string) =>
  createHash("sha256").update(sessionId).digest("hex");

const ensureSessionStoreReady = async () => {
  await runAuthMigrations();
};

const parseStoredSession = (value: string) => {
  try {
    const parsed = JSON.parse(value) as Partial<AuthSession>;

    if (
      typeof parsed.expiresAt !== "number" ||
      !parsed.user ||
      typeof parsed.user !== "object" ||
      typeof parsed.user.sub !== "string"
    ) {
      return null;
    }

    return normalizeSession({
      expiresAt: parsed.expiresAt,
      idToken: typeof parsed.idToken === "string" ? parsed.idToken : undefined,
      user: {
        email:
          typeof parsed.user.email === "string" ? parsed.user.email : undefined,
        emailVerified:
          typeof parsed.user.emailVerified === "boolean"
            ? parsed.user.emailVerified
            : undefined,
        name: typeof parsed.user.name === "string" ? parsed.user.name : undefined,
        preferredUsername:
          typeof parsed.user.preferredUsername === "string"
            ? parsed.user.preferredUsername
            : undefined,
        roles: normalizeSessionRoles(parsed.user.roles),
        sub: parsed.user.sub,
      },
    });
  } catch {
    return null;
  }
};

const deleteStoredSession = async (sessionIdHash: string) => {
  await ensureSessionStoreReady();
  await getAuthPool().query(
    `DELETE FROM ${authTableName("sessions")} WHERE session_id_hash = $1`,
    [sessionIdHash],
  );
};

const readStoredSession = async (sessionId: string) => {
  await ensureSessionStoreReady();
  const sessionIdHash = getSessionIdHash(sessionId);
  const { rows } = await getAuthPool().query<{
    encrypted_payload: string;
    expires_at_unix: number | string;
  }>(
    `
      SELECT encrypted_payload, expires_at_unix
      FROM ${authTableName("sessions")}
      WHERE session_id_hash = $1
      LIMIT 1
    `,
    [sessionIdHash],
  );
  const row = rows[0];

  if (!row) {
    return null;
  }

  if (Number(row.expires_at_unix) <= getNowInSeconds()) {
    await deleteStoredSession(sessionIdHash);
    return null;
  }

  const decrypted = decrypt(row.encrypted_payload);

  if (!decrypted) {
    await deleteStoredSession(sessionIdHash);
    return null;
  }

  const session = parseStoredSession(decrypted);

  if (!session) {
    await deleteStoredSession(sessionIdHash);
    return null;
  }

  return session;
};

export const purgeExpiredSessions = async () => {
  const now = getNowInSeconds();

  if (lastSessionPurgeAt + SESSION_PURGE_INTERVAL_SECONDS > now) {
    return;
  }

  if (purgeSessionsPromise) {
    await purgeSessionsPromise;
    return;
  }

  lastSessionPurgeAt = now;
  purgeSessionsPromise = (async () => {
    await ensureSessionStoreReady();
    const client = await getAuthPool().connect();

    try {
      const { rows } = await client.query<{ acquired: boolean }>(
        "SELECT pg_try_advisory_lock(hashtext($1)) AS acquired",
        [
          `identity-auth:purge:${getAuthConfig().authSessionPg.database}:${getAuthConfig().authSessionPg.schema}`,
        ],
      );

      if (!rows[0]?.acquired) {
        return;
      }

      try {
        await client.query(
          `DELETE FROM ${authTableName("sessions")} WHERE expires_at <= now()`,
        );
      } finally {
        await client
          .query("SELECT pg_advisory_unlock(hashtext($1))", [
            `identity-auth:purge:${getAuthConfig().authSessionPg.database}:${getAuthConfig().authSessionPg.schema}`,
          ])
          .catch(() => undefined);
      }
    } finally {
      client.release();
      purgeSessionsPromise = null;
    }
  })().catch((error) => {
    purgeSessionsPromise = null;
    throw error;
  });

  await purgeSessionsPromise;
};

const scheduleSessionStoreMaintenance = () => {
  void purgeExpiredSessions().catch(() => null);
};

export const isSecureCookie = () =>
  getAuthConfig().appUrl.startsWith("https://");

export const getSessionCookieMaxAge = (expiresAt: number) =>
  Math.max(
    0,
    Math.min(
      SESSION_MAX_AGE_SECONDS,
      expiresAt - getNowInSeconds() - SESSION_CLOCK_SKEW_SECONDS,
    ),
  );

export const getSessionCookieOptions = (maxAge = SESSION_MAX_AGE_SECONDS) => ({
  httpOnly: true,
  maxAge,
  path: "/",
  sameSite: "strict" as const,
  secure: isSecureCookie(),
});

export const getStateCookieOptions = () => ({
  httpOnly: true,
  maxAge: STATE_MAX_AGE_SECONDS,
  path: "/",
  sameSite: "lax" as const,
  secure: isSecureCookie(),
});

export const createStateCookieValue = (state: AuthState) =>
  encrypt(JSON.stringify(state));

export const readStateCookieValue = (value?: string) => {
  if (!value) {
    return null;
  }

  const decrypted = decrypt(value);

  if (!decrypted) {
    return null;
  }

  try {
    const parsed = JSON.parse(decrypted) as Partial<AuthState>;

    if (
      typeof parsed.codeVerifier !== "string" ||
      typeof parsed.issuedAt !== "number" ||
      typeof parsed.nonce !== "string" ||
      typeof parsed.returnTo !== "string" ||
      typeof parsed.state !== "string"
    ) {
      return null;
    }

    return parsed as AuthState;
  } catch {
    return null;
  }
};

export const isExpiredState = (state: AuthState) =>
  state.issuedAt + STATE_MAX_AGE_SECONDS <= getNowInSeconds();

export const createSession = async (session: AuthSession) => {
  const sessionId = createRandomUrlValue(32);
  const normalizedSession = normalizeSession(session);
  const sessionIdHash = getSessionIdHash(sessionId);

  await ensureSessionStoreReady();
  await getAuthPool().query(
    `
      INSERT INTO ${authTableName("sessions")} (
        session_id_hash,
        encrypted_payload,
        expires_at,
        expires_at_unix
      )
      VALUES ($1, $2, to_timestamp($3), $3)
    `,
    [
      sessionIdHash,
      encrypt(JSON.stringify(normalizedSession)),
      normalizedSession.expiresAt,
    ],
  );
  scheduleSessionStoreMaintenance();

  return sessionId;
};

export const readSession = async (sessionId?: string) => {
  if (!isSessionId(sessionId)) {
    return null;
  }

  try {
    const stored = await readStoredSession(sessionId);
    scheduleSessionStoreMaintenance();
    return stored ? normalizeSession(stored) : null;
  } catch {
    return null;
  }
};

export const hasSessionRole = (session: AuthSession | null, role: string) =>
  Boolean(session && session.user.roles.includes(role));

export const getSession = async (request: Request) =>
  readSession(getRequestCookie(request, AUTH_SESSION_COOKIE));

export const destroySession = async (sessionId?: string) => {
  if (!isSessionId(sessionId)) {
    return;
  }

  await deleteStoredSession(getSessionIdHash(sessionId));
  scheduleSessionStoreMaintenance();
};

export const clearSessionCookie = (response: Response) =>
  appendResponseCookie(response, AUTH_SESSION_COOKIE, "", {
    ...getSessionCookieOptions(0),
    maxAge: 0,
  });

export const clearStateCookie = (response: Response) =>
  appendResponseCookie(response, AUTH_STATE_COOKIE, "", {
    ...getStateCookieOptions(),
    maxAge: 0,
  });

export const createRandomUrlValue = (size = 32) =>
  randomBytes(size).toString("base64url");
