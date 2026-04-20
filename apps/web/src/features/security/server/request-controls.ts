import { createHash } from "node:crypto";

type RateLimitRecord = {
  count: number;
  resetAt: number;
};

type RateLimitResult = {
  limit: number;
  limited: boolean;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
};

type ReadJsonOptions = {
  maxBytes?: number;
  requireJsonContentType?: boolean;
};

type WebSecurityConfig = {
  apiMaxBodyBytes: number;
  authRateLimitMaxRequests: number;
  authRateLimitWindowMs: number;
  publicWriteRateLimitMaxRequests: number;
  publicWriteRateLimitWindowMs: number;
};

const RATE_LIMIT_STORE_KEY = "__monoWebRateLimitStore";

const getPositiveNumberEnv = (name: string, fallback: number) => {
  const rawValue = process.env[name];

  if (!rawValue) {
    return fallback;
  }

  const parsed = Number(rawValue);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

let cachedWebSecurityConfig: WebSecurityConfig | undefined;

const getWebSecurityConfig = (): WebSecurityConfig => {
  cachedWebSecurityConfig ??= {
  apiMaxBodyBytes: getPositiveNumberEnv("WEB_API_MAX_BODY_BYTES", 16_384),
  authRateLimitMaxRequests: getPositiveNumberEnv(
    "WEB_AUTH_RATE_LIMIT_MAX_REQUESTS",
    10,
  ),
  authRateLimitWindowMs: getPositiveNumberEnv(
    "WEB_AUTH_RATE_LIMIT_WINDOW_MS",
    60_000,
  ),
  publicWriteRateLimitMaxRequests: getPositiveNumberEnv(
    "WEB_PUBLIC_WRITE_RATE_LIMIT_MAX_REQUESTS",
    20,
  ),
  publicWriteRateLimitWindowMs: getPositiveNumberEnv(
    "WEB_PUBLIC_WRITE_RATE_LIMIT_WINDOW_MS",
    60_000,
  ),
  };

  return cachedWebSecurityConfig;
};

const getRateLimitStore = () => {
  const globalScope = globalThis as typeof globalThis & {
    [RATE_LIMIT_STORE_KEY]?: Map<string, RateLimitRecord>;
  };

  if (!globalScope[RATE_LIMIT_STORE_KEY]) {
    globalScope[RATE_LIMIT_STORE_KEY] = new Map<string, RateLimitRecord>();
  }

  return globalScope[RATE_LIMIT_STORE_KEY];
};

const getClientAddress = (request: Request) => {
  const forwardedFor = request.headers.get("x-forwarded-for");

  if (forwardedFor) {
    return forwardedFor.split(",")[0]?.trim() || "unknown";
  }

  return request.headers.get("x-real-ip")?.trim() || "unknown";
};

const buildRateLimitKey = (request: Request, bucket: string) =>
  createHash("sha256")
    .update(`${bucket}:${getClientAddress(request)}`)
    .digest("hex");

const toRetryAfterSeconds = (resetAt: number) =>
  Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));

const trimRateLimitStore = (store: Map<string, RateLimitRecord>, now: number) => {
  if (store.size < 5_000) {
    return;
  }

  for (const [key, record] of store.entries()) {
    if (record.resetAt <= now) {
      store.delete(key);
    }
  }
};

export const getWebAuthRateLimit = () => {
  const config = getWebSecurityConfig();
  return {
    maxRequests: config.authRateLimitMaxRequests,
    windowMs: config.authRateLimitWindowMs,
  };
};

export const getWebPublicWriteRateLimit = () => {
  const config = getWebSecurityConfig();
  return {
    maxRequests: config.publicWriteRateLimitMaxRequests,
    windowMs: config.publicWriteRateLimitWindowMs,
  };
};

export const consumeRateLimit = (
  request: Request,
  bucket: string,
  {
    maxRequests,
    windowMs,
  }: {
    maxRequests: number;
    windowMs: number;
  },
): RateLimitResult => {
  const now = Date.now();
  const store = getRateLimitStore();
  const key = buildRateLimitKey(request, bucket);
  const existing = store.get(key);

  trimRateLimitStore(store, now);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    store.set(key, { count: 1, resetAt });
    return {
      limit: maxRequests,
      limited: false,
      remaining: Math.max(maxRequests - 1, 0),
      resetAt,
      retryAfterSeconds: toRetryAfterSeconds(resetAt),
    };
  }

  existing.count += 1;
  store.set(key, existing);

  return {
    limit: maxRequests,
    limited: existing.count > maxRequests,
    remaining: Math.max(maxRequests - existing.count, 0),
    resetAt: existing.resetAt,
    retryAfterSeconds: toRetryAfterSeconds(existing.resetAt),
  };
};

const buildRateLimitHeaders = (result: RateLimitResult) => ({
  "cache-control": "no-store",
  "retry-after": String(result.retryAfterSeconds),
  "x-rate-limit-limit": String(result.limit),
  "x-rate-limit-remaining": String(result.remaining),
  "x-rate-limit-reset": String(Math.ceil(result.resetAt / 1000)),
});

export const buildRateLimitedJsonResponse = (
  message: string,
  result: RateLimitResult,
) =>
  Response.json(
    {
      error: "too_many_requests",
      message,
    },
    {
      headers: buildRateLimitHeaders(result),
      status: 429,
    },
  );

export const buildRateLimitedRedirectResponse = (
  request: Request,
  redirectPath: string,
  result: RateLimitResult,
) => {
  const response = Response.redirect(new URL(redirectPath, request.url), 303);

  for (const [name, value] of Object.entries(buildRateLimitHeaders(result))) {
    response.headers.set(name, value);
  }

  return response;
};

export class RequestBodyError extends Error {
  public readonly code:
    | "invalid_json"
    | "payload_too_large"
    | "unsupported_media_type";

  constructor(
    code: "invalid_json" | "payload_too_large" | "unsupported_media_type",
    message: string,
  ) {
    super(message);
    this.code = code;
    this.name = "RequestBodyError";
  }
}

export const readJsonRequestBody = async (
  request: Request,
  options: ReadJsonOptions = {},
) => {
  const maxBytes = options.maxBytes ?? getWebSecurityConfig().apiMaxBodyBytes;
  const contentType = request.headers.get("content-type");

  if (
    options.requireJsonContentType &&
    contentType &&
    !contentType.toLowerCase().includes("application/json")
  ) {
    throw new RequestBodyError(
      "unsupported_media_type",
      "Content-Type harus application/json.",
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? "");

  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new RequestBodyError(
      "payload_too_large",
      `Payload melebihi batas ${maxBytes} byte.`,
    );
  }

  const rawBody = await request.text();

  if (Buffer.byteLength(rawBody, "utf8") > maxBytes) {
    throw new RequestBodyError(
      "payload_too_large",
      `Payload melebihi batas ${maxBytes} byte.`,
    );
  }

  if (rawBody.trim().length === 0) {
    return null;
  }

  try {
    return JSON.parse(rawBody) as unknown;
  } catch {
    throw new RequestBodyError(
      "invalid_json",
      "Payload JSON tidak valid.",
    );
  }
};

export const ensureSameOriginMutation = (request: Request) => {
  if (!["PATCH", "POST", "PUT", "DELETE"].includes(request.method)) {
    return null;
  }

  const origin = request.headers.get("origin");

  if (!origin) {
    return null;
  }

  if (origin !== new URL(request.url).origin) {
    return Response.json(
      {
        error: "forbidden_origin",
        message: "Origin request tidak diizinkan.",
      },
      {
        headers: {
          "cache-control": "no-store",
        },
        status: 403,
      },
    );
  }

  return null;
};
