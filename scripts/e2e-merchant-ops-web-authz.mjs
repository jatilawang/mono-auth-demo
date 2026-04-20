import {
  AUTH_SESSION_COOKIE,
  createSession,
  destroySession,
} from "../packages/identity-auth/src/server/session.ts";

const appUrl = new URL(process.env.APP_URL ?? "http://127.0.0.1:3000");
const reviewerRole =
  process.env.MERCHANT_OPS_REVIEWER_ROLE ?? "merchant-ops-reviewer";

const normalizedAppUrl = new URL(appUrl.toString());
normalizedAppUrl.pathname = "/";
normalizedAppUrl.search = "";
normalizedAppUrl.hash = "";

const buildUrl = (path) =>
  new URL(path.replace(/^\//, ""), normalizedAppUrl);

const request = async (path, init = {}) => {
  const response = await fetch(buildUrl(path), {
    ...init,
    headers: {
      accept: "application/json",
      ...(init.headers ?? {}),
    },
  });
  const payload = await response.json().catch(() => null);

  return { payload, response };
};

const expectStatus = async (path, expectedStatus, init = {}) => {
  const result = await request(path, init);

  if (result.response.status !== expectedStatus) {
    throw new Error(
      `Expected ${expectedStatus} for ${path}, received ${result.response.status}: ${JSON.stringify(result.payload)}`,
    );
  }

  return result;
};

const expiresAt = Math.floor(Date.now() / 1000) + 600;
const createdSessionIds = [];

const createTestSession = async (roles) => {
  const sessionId = await createSession({
    expiresAt,
    user: {
      email: "merchant.ops.e2e@example.com",
      emailVerified: true,
      name: "Merchant Ops E2E",
      preferredUsername: "merchant.ops.e2e@example.com",
      roles,
      sub: `merchant-ops-e2e-${roles.join("-") || "basic"}`,
    },
  });

  createdSessionIds.push(sessionId);

  return sessionId;
};

try {
  const { payload: noSessionPayload } = await expectStatus(
    "/api/merchant-applications",
    401,
  );

  if (noSessionPayload?.error !== "unauthorized") {
    throw new Error("Expected unauthenticated request to return unauthorized.");
  }

  const basicSessionId = await createTestSession([]);
  const { payload: basicPayload } = await expectStatus(
    "/api/merchant-applications",
    403,
    {
      headers: {
        cookie: `${AUTH_SESSION_COOKIE}=${basicSessionId}`,
      },
    },
  );

  if (basicPayload?.error !== "forbidden") {
    throw new Error("Expected non-reviewer session to return forbidden.");
  }

  const reviewerSessionId = await createTestSession([reviewerRole]);
  const { payload: reviewerPayload } = await expectStatus(
    "/api/merchant-applications",
    200,
    {
      headers: {
        cookie: `${AUTH_SESSION_COOKIE}=${reviewerSessionId}`,
      },
    },
  );

  if (!Array.isArray(reviewerPayload?.applications)) {
    throw new Error("Expected reviewer session to receive merchant applications.");
  }

  console.log(
    JSON.stringify({
      basicSessionStatus: 403,
      noSessionStatus: 401,
      reviewerRole,
      reviewerSessionStatus: 200,
      status: "ok",
    }),
  );
} finally {
  await Promise.all(createdSessionIds.map((sessionId) => destroySession(sessionId)));
}
