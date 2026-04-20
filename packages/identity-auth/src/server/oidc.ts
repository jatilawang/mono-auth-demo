import { createHash } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { getAuthConfig } from "./config";

type VerifiedIdToken = {
  at_hash?: string;
  aud?: string | string[];
  azp?: string;
  email?: string;
  email_verified?: boolean;
  exp: number;
  iat: number;
  name?: string;
  nonce?: string;
  preferred_username?: string;
  realm_access?: {
    roles?: string[];
  };
  resource_access?: Record<
    string,
    {
      roles?: string[];
    }
  >;
  sub: string;
};

const normalizeRoles = (roles: unknown) =>
  Array.from(
    new Set(
      Array.isArray(roles)
        ? roles.filter((role): role is string => typeof role === "string" && role.trim().length > 0)
        : [],
    ),
  ).sort();

let remoteJwkSet: ReturnType<typeof createRemoteJWKSet> | undefined;

const getRemoteJwkSet = () => {
  remoteJwkSet ??= createRemoteJWKSet(new URL(getAuthConfig().jwksUrl));
  return remoteJwkSet;
};

const getTokenHashAlgorithm = (alg: string) => {
  if (alg.endsWith("256")) {
    return "sha256";
  }

  if (alg.endsWith("384")) {
    return "sha384";
  }

  if (alg.endsWith("512")) {
    return "sha512";
  }

  throw new Error(`Unsupported token hash algorithm: ${alg}`);
};

const calculateAccessTokenHash = (accessToken: string, alg: string) => {
  const digest = createHash(getTokenHashAlgorithm(alg))
    .update(accessToken, "ascii")
    .digest();

  return Buffer.from(digest.subarray(0, digest.length / 2)).toString(
    "base64url",
  );
};

export const verifyIdToken = async (
  idToken: string,
  accessToken: string,
  nonce: string,
) => {
  const config = getAuthConfig();
  const { payload, protectedHeader } = await jwtVerify(
    idToken,
    getRemoteJwkSet(),
    {
      audience: config.clientId,
      issuer: config.issuerUrl,
    },
  );

  if (payload.nonce !== nonce) {
    throw new Error("ID token nonce mismatch");
  }

  if (
    typeof payload.sub !== "string" ||
    typeof payload.exp !== "number" ||
    typeof payload.iat !== "number"
  ) {
    throw new Error("ID token payload is incomplete");
  }

  const audience = Array.isArray(payload.aud) ? payload.aud : [payload.aud];

  if (!audience.includes(config.clientId)) {
    throw new Error("ID token audience mismatch");
  }

  if (audience.length > 1 && payload.azp !== config.clientId) {
    throw new Error("ID token azp mismatch");
  }

  if (typeof payload.azp === "string" && payload.azp !== config.clientId) {
    throw new Error("ID token azp mismatch");
  }

  if (
    typeof payload.at_hash === "string" &&
    calculateAccessTokenHash(accessToken, protectedHeader.alg) !==
      payload.at_hash
  ) {
    throw new Error("ID token access token hash mismatch");
  }

  return payload as VerifiedIdToken;
};

export const getVerifiedIdTokenRoles = (payload: VerifiedIdToken) => {
  const config = getAuthConfig();

  return normalizeRoles([
    ...(payload.realm_access?.roles ?? []),
    ...(payload.resource_access?.[config.clientId]?.roles ?? []),
  ]);
};
