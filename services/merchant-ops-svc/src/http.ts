import { createHash, randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

import {
  createMerchantApplicationResponseSchema,
  createMerchantCategorySuggestionResponseSchema,
  listMerchantApplicationsResponseSchema,
  listMerchantCategoriesResponseSchema,
  listMerchantCategorySuggestionsResponseSchema,
  merchantApplicationSchema,
  merchantOpsAccessScopeSchema,
  merchantCategoryReviewPolicy,
  merchantCategorySuggestionReviewResultSchema,
  merchantCategorySuggestionReviewSchema,
  merchantCategorySuggestionSchema,
  merchantOpsErrorResponseSchema,
  merchantOpsHealthResponseSchema,
  type MerchantOpsAccessScope,
  merchantOpsServicePaths,
} from "@repo/merchant-ops-contract";

import {
  isMerchantOpsServiceAuthTokenValid,
  type MerchantOpsServiceConfig,
} from "./config.ts";
import type { Logger } from "./logger.ts";
import {
  checkMerchantOpsHealth,
  createMerchantApplication,
  createMerchantCategorySuggestion,
  listMerchantApplications,
  listMerchantCategories,
  listMerchantCategorySuggestions,
  MerchantOpsServiceError,
  reviewMerchantCategorySuggestion,
} from "./merchant-ops.ts";

const sendJson = (
  response: ServerResponse,
  statusCode: number,
  payload: unknown,
  requestId: string,
  headers: Record<string, string> = {},
) => {
  response.statusCode = statusCode;
  response.setHeader("content-type", "application/json; charset=utf-8");
  response.setHeader("x-request-id", requestId);
  for (const [name, value] of Object.entries(headers)) {
    response.setHeader(name, value);
  }
  response.end(JSON.stringify(payload));
};

class RequestBodyError extends Error {
  public readonly code:
    | "invalid_payload"
    | "payload_too_large"
    | "unsupported_media_type";

  constructor(
    code: "invalid_payload" | "payload_too_large" | "unsupported_media_type",
    message: string,
  ) {
    super(message);
    this.code = code;
    this.name = "RequestBodyError";
  }
}

type RateLimitRecord = {
  count: number;
  resetAt: number;
};

const ACTOR_DISPLAY_HEADER = "x-merchant-ops-actor-display";
const ACTOR_SUBJECT_HEADER = "x-merchant-ops-actor-subject";
const RATE_LIMIT_STORE_KEY = "__merchantOpsServiceRateLimitStore";

const getRateLimitStore = () => {
  const globalScope = globalThis as typeof globalThis & {
    [RATE_LIMIT_STORE_KEY]?: Map<string, RateLimitRecord>;
  };

  if (!globalScope[RATE_LIMIT_STORE_KEY]) {
    globalScope[RATE_LIMIT_STORE_KEY] = new Map<string, RateLimitRecord>();
  }

  return globalScope[RATE_LIMIT_STORE_KEY];
};

const trimRateLimitStore = (store: Map<string, RateLimitRecord>, now: number) => {
  if (store.size < 5_000) {
    return;
  }

  for (const [key, value] of store.entries()) {
    if (value.resetAt <= now) {
      store.delete(key);
    }
  }
};

const getRequestAddress = (request: IncomingMessage) => {
  const forwardedFor = request.headers["x-forwarded-for"]?.toString();

  if (forwardedFor) {
    return forwardedFor.split(",")[0]?.trim() || "unknown";
  }

  return request.socket.remoteAddress || "unknown";
};

const hashRateLimitKey = (bucket: string, request: IncomingMessage) =>
  createHash("sha256")
    .update(`${bucket}:${getRequestAddress(request)}`)
    .digest("hex");

const consumeRateLimit = (
  request: IncomingMessage,
  bucket: string,
  {
    maxRequests,
    windowMs,
  }: {
    maxRequests: number;
    windowMs: number;
  },
) => {
  const now = Date.now();
  const store = getRateLimitStore();
  const key = hashRateLimitKey(bucket, request);
  const existing = store.get(key);

  trimRateLimitStore(store, now);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    store.set(key, { count: 1, resetAt });
    return {
      limited: false,
      retryAfterSeconds: Math.max(1, Math.ceil(windowMs / 1000)),
    };
  }

  existing.count += 1;
  store.set(key, existing);

  return {
    limited: existing.count > maxRequests,
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((existing.resetAt - now) / 1000),
    ),
  };
};

const assertJsonContentType = (request: IncomingMessage) => {
  const contentType = request.headers["content-type"]?.toString();

  if (!contentType || contentType.toLowerCase().includes("application/json")) {
    return;
  }

  throw new RequestBodyError(
    "unsupported_media_type",
    "Content-Type harus application/json.",
  );
};

const readRequestBody = async (
  request: IncomingMessage,
  maxBodyBytes: number,
) => {
  const contentLength = Number(request.headers["content-length"] ?? "");

  if (Number.isFinite(contentLength) && contentLength > maxBodyBytes) {
    throw new RequestBodyError(
      "payload_too_large",
      `Payload melebihi batas ${maxBodyBytes} byte.`,
    );
  }

  const chunks: Buffer[] = [];
  let totalBytes = 0;

  for await (const chunk of request) {
    const normalizedChunk = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += normalizedChunk.byteLength;

    if (totalBytes > maxBodyBytes) {
      throw new RequestBodyError(
        "payload_too_large",
        `Payload melebihi batas ${maxBodyBytes} byte.`,
      );
    }

    chunks.push(normalizedChunk);
  }

  if (chunks.length === 0) {
    return null;
  }

  const rawBody = Buffer.concat(chunks).toString("utf8");

  if (rawBody.length === 0) {
    return null;
  }

  try {
    return JSON.parse(rawBody) as unknown;
  } catch {
    throw new RequestBodyError(
      "invalid_payload",
      "Payload JSON tidak valid.",
    );
  }
};

const toUnexpectedError = (error: unknown) =>
  error instanceof Error
    ? { message: error.message, name: error.name }
    : { error: "unknown_error" };

const buildInvalidPayloadResponse = (message: string) =>
  merchantOpsErrorResponseSchema.parse({
    error: "invalid_payload",
    message,
  });

const buildInternalErrorResponse = (message: string) =>
  merchantOpsErrorResponseSchema.parse({
    error: "internal_error",
    message,
  });

const buildUnauthorizedResponse = () =>
  merchantOpsErrorResponseSchema.parse({
    error: "unauthorized",
    message: "Merchant Ops service token tidak valid.",
  });

const buildTooManyRequestsResponse = () =>
  merchantOpsErrorResponseSchema.parse({
    error: "too_many_requests",
    message:
      "Terlalu banyak request publik ke Merchant Ops service dari asal request ini.",
  });

const buildReviewerIdentityMissingResponse = () =>
  merchantOpsErrorResponseSchema.parse({
    error: "invalid_payload",
    message:
      "Identitas reviewer wajib diteruskan oleh boundary internal yang terpercaya.",
  });

const buildScopeUnauthorizedResponse = (scope: string | null) =>
  merchantOpsErrorResponseSchema.parse({
    error: "unauthorized",
    message: scope
      ? `Scope akses Merchant Ops tidak diizinkan: ${scope}.`
      : "Scope akses Merchant Ops wajib dikirim.",
  });

const getBearerToken = (authorizationHeader: string | undefined) => {
  if (!authorizationHeader) {
    return null;
  }

  const [scheme, token] = authorizationHeader.split(" ", 2);

  if (scheme !== "Bearer" || !token?.trim()) {
    return null;
  }

  return token.trim();
};

const getMerchantOpsScope = (
  scopeHeader: string | undefined,
): MerchantOpsAccessScope | null => {
  const parsedScope = merchantOpsAccessScopeSchema.safeParse(scopeHeader?.trim());
  return parsedScope.success ? parsedScope.data : null;
};

const isScopeAllowed = (
  allowedScopes: MerchantOpsAccessScope[],
  requestScope: MerchantOpsAccessScope | null,
) => requestScope !== null && allowedScopes.includes(requestScope);

const getReviewerIdentity = (request: IncomingMessage) => {
  const actorDisplay = request.headers[ACTOR_DISPLAY_HEADER]?.toString().trim();
  const actorSubject = request.headers[ACTOR_SUBJECT_HEADER]?.toString().trim();

  if (!actorDisplay || !actorSubject) {
    return null;
  }

  return {
    reviewerDisplay: actorDisplay,
    reviewerSubject: actorSubject,
  };
};

export const createMerchantOpsHttpServer = (
  config: MerchantOpsServiceConfig,
  logger: Logger,
) =>
  createServer(async (request, response) => {
    const requestId = request.headers["x-request-id"]?.toString() ?? randomUUID();
    const startedAt = Date.now();
    const method = request.method ?? "GET";
    const url = new URL(
      request.url ?? "/",
      `http://${request.headers.host ?? `${config.host}:${config.port}`}`,
    );
    let statusCode = 500;

    try {
      if (
        (method === "GET" || method === "HEAD") &&
        url.pathname === merchantOpsServicePaths.healthz
      ) {
        await checkMerchantOpsHealth();
        const payload = merchantOpsHealthResponseSchema.parse({
          service: config.serviceName,
          status: "ok",
        });
        statusCode = 200;
        if (method === "HEAD") {
          response.statusCode = statusCode;
          response.setHeader("x-request-id", requestId);
          response.end();
          return;
        }

        sendJson(response, statusCode, payload, requestId);
        return;
      }

      const bearerToken = getBearerToken(request.headers.authorization);
      const requestScope = getMerchantOpsScope(
        request.headers["x-merchant-ops-scope"]?.toString(),
      );

      if (!isMerchantOpsServiceAuthTokenValid(config, bearerToken)) {
        statusCode = 401;
        sendJson(response, statusCode, buildUnauthorizedResponse(), requestId);
        return;
      }

      if (method === "GET" && url.pathname === merchantOpsServicePaths.merchantCategories) {
        if (!isScopeAllowed(["internal-review", "public-onboarding"], requestScope)) {
          statusCode = 401;
          sendJson(
            response,
            statusCode,
            buildScopeUnauthorizedResponse(requestScope),
            requestId,
          );
          return;
        }

        statusCode = 200;
        sendJson(
          response,
          statusCode,
          listMerchantCategoriesResponseSchema.parse({
            categories: await listMerchantCategories(),
            policy: merchantCategoryReviewPolicy,
          }),
          requestId,
        );
        return;
      }

      if (
        method === "GET" &&
        url.pathname === merchantOpsServicePaths.merchantApplications
      ) {
        if (!isScopeAllowed(["internal-review"], requestScope)) {
          statusCode = 401;
          sendJson(
            response,
            statusCode,
            buildScopeUnauthorizedResponse(requestScope),
            requestId,
          );
          return;
        }

        statusCode = 200;
        sendJson(
          response,
          statusCode,
          listMerchantApplicationsResponseSchema.parse({
            applications: await listMerchantApplications(),
          }),
          requestId,
        );
        return;
      }

      if (
        method === "POST" &&
        url.pathname === merchantOpsServicePaths.merchantApplications
      ) {
        if (!isScopeAllowed(["public-onboarding"], requestScope)) {
          statusCode = 401;
          sendJson(
            response,
            statusCode,
            buildScopeUnauthorizedResponse(requestScope),
            requestId,
          );
          return;
        }

        const rateLimit = consumeRateLimit(request, "merchant_applications:create", {
          maxRequests: config.publicRateLimitMaxRequests,
          windowMs: config.publicRateLimitWindowMs,
        });

        if (rateLimit.limited) {
          statusCode = 429;
          sendJson(
            response,
            statusCode,
            buildTooManyRequestsResponse(),
            requestId,
            { "retry-after": String(rateLimit.retryAfterSeconds) },
          );
          return;
        }

        const body = await (async () => {
          assertJsonContentType(request);
          return readRequestBody(request, config.maxBodyBytes);
        })().catch((error) => error);

        if (body instanceof RequestBodyError) {
          statusCode =
            body.code === "payload_too_large"
              ? 413
              : body.code === "unsupported_media_type"
                ? 415
                : 400;
          sendJson(
            response,
            statusCode,
            merchantOpsErrorResponseSchema.parse({
              error: body.code,
              message: body.message,
            }),
            requestId,
          );
          return;
        }

        const parsedPayload = merchantApplicationSchema.safeParse(body);

        if (!parsedPayload.success) {
          statusCode = 400;
          sendJson(
            response,
            statusCode,
            buildInvalidPayloadResponse(
              parsedPayload.error.issues[0]?.message ??
                "Payload pengajuan merchant tidak valid.",
            ),
            requestId,
          );
          return;
        }

        statusCode = 201;
        sendJson(
          response,
          statusCode,
          createMerchantApplicationResponseSchema.parse({
            application: await createMerchantApplication(
              parsedPayload.data,
              {
                requestId,
                requestScope: "public-onboarding",
              },
            ),
          }),
          requestId,
        );
        return;
      }

      if (
        method === "GET" &&
        url.pathname === merchantOpsServicePaths.merchantCategorySuggestions
      ) {
        if (!isScopeAllowed(["internal-review"], requestScope)) {
          statusCode = 401;
          sendJson(
            response,
            statusCode,
            buildScopeUnauthorizedResponse(requestScope),
            requestId,
          );
          return;
        }

        statusCode = 200;
        sendJson(
          response,
          statusCode,
          listMerchantCategorySuggestionsResponseSchema.parse({
            suggestions: await listMerchantCategorySuggestions(
              url.searchParams.get("status") ?? undefined,
            ),
          }),
          requestId,
        );
        return;
      }

      if (
        method === "POST" &&
        url.pathname === merchantOpsServicePaths.merchantCategorySuggestions
      ) {
        if (!isScopeAllowed(["public-onboarding"], requestScope)) {
          statusCode = 401;
          sendJson(
            response,
            statusCode,
            buildScopeUnauthorizedResponse(requestScope),
            requestId,
          );
          return;
        }

        const rateLimit = consumeRateLimit(
          request,
          "merchant_category_suggestions:create",
          {
            maxRequests: config.publicRateLimitMaxRequests,
            windowMs: config.publicRateLimitWindowMs,
          },
        );

        if (rateLimit.limited) {
          statusCode = 429;
          sendJson(
            response,
            statusCode,
            buildTooManyRequestsResponse(),
            requestId,
            { "retry-after": String(rateLimit.retryAfterSeconds) },
          );
          return;
        }

        const body = await (async () => {
          assertJsonContentType(request);
          return readRequestBody(request, config.maxBodyBytes);
        })().catch((error) => error);

        if (body instanceof RequestBodyError) {
          statusCode =
            body.code === "payload_too_large"
              ? 413
              : body.code === "unsupported_media_type"
                ? 415
                : 400;
          sendJson(
            response,
            statusCode,
            merchantOpsErrorResponseSchema.parse({
              error: body.code,
              message: body.message,
            }),
            requestId,
          );
          return;
        }

        const parsedPayload = merchantCategorySuggestionSchema.safeParse(body);

        if (!parsedPayload.success) {
          statusCode = 400;
          sendJson(
            response,
            statusCode,
            buildInvalidPayloadResponse(
              parsedPayload.error.issues[0]?.message ??
                "Payload usulan kategori tidak valid.",
            ),
            requestId,
          );
          return;
        }

        statusCode = 201;
        sendJson(
          response,
          statusCode,
          createMerchantCategorySuggestionResponseSchema.parse({
            suggestion: await createMerchantCategorySuggestion(
              parsedPayload.data,
              {
                requestId,
                requestScope: "public-onboarding",
              },
            ),
          }),
          requestId,
        );
        return;
      }

      const reviewRouteMatch = url.pathname.match(
        /^\/merchant-category-suggestions\/([^/]+)\/review$/,
      );

      if (method === "PATCH" && reviewRouteMatch) {
        if (!isScopeAllowed(["internal-review"], requestScope)) {
          statusCode = 401;
          sendJson(
            response,
            statusCode,
            buildScopeUnauthorizedResponse(requestScope),
            requestId,
          );
          return;
        }

        const suggestionId = reviewRouteMatch[1] ?? "";
        const reviewerIdentity = getReviewerIdentity(request);

        if (!reviewerIdentity) {
          statusCode = 400;
          sendJson(
            response,
            statusCode,
            buildReviewerIdentityMissingResponse(),
            requestId,
          );
          return;
        }

        const body = await (async () => {
          assertJsonContentType(request);
          return readRequestBody(request, config.maxBodyBytes);
        })().catch((error) => error);

        if (body instanceof RequestBodyError) {
          statusCode =
            body.code === "payload_too_large"
              ? 413
              : body.code === "unsupported_media_type"
                ? 415
                : 400;
          sendJson(
            response,
            statusCode,
            merchantOpsErrorResponseSchema.parse({
              error: body.code,
              message: body.message,
            }),
            requestId,
          );
          return;
        }

        const parsedPayload = merchantCategorySuggestionReviewSchema.safeParse(body);

        if (!parsedPayload.success) {
          statusCode = 400;
          sendJson(
            response,
            statusCode,
            buildInvalidPayloadResponse(
              parsedPayload.error.issues[0]?.message ??
                "Payload review kategori tidak valid.",
            ),
            requestId,
          );
          return;
        }

        statusCode = 200;
        sendJson(
          response,
          statusCode,
            merchantCategorySuggestionReviewResultSchema.parse(
              await reviewMerchantCategorySuggestion(
                suggestionId,
                parsedPayload.data,
                {
                  ...reviewerIdentity,
                  requestId,
                  requestScope: "internal-review",
                },
              ),
            ),
          requestId,
        );
        return;
      }

      statusCode = 404;
      sendJson(
        response,
        statusCode,
        {
          error: "not_found",
          message: "Endpoint merchant ops tidak ditemukan.",
        },
        requestId,
      );
    } catch (error) {
      if (error instanceof MerchantOpsServiceError) {
        statusCode = error.statusCode;
        sendJson(
          response,
          statusCode,
          merchantOpsErrorResponseSchema.parse({
            error: error.code,
            message: error.message,
          }),
          requestId,
        );
      } else {
        statusCode = url.pathname === merchantOpsServicePaths.healthz ? 503 : 500;
        logger.error("merchant_ops.request_failed", {
          error: toUnexpectedError(error),
          method,
          path: url.pathname,
          requestId,
        });
        sendJson(
          response,
          statusCode,
          buildInternalErrorResponse(
            url.pathname === merchantOpsServicePaths.healthz
              ? "Merchant Ops service belum siap."
              : "Terjadi kegagalan internal pada Merchant Ops service.",
          ),
          requestId,
        );
      }
    } finally {
      logger.info("merchant_ops.request_completed", {
        durationMs: Date.now() - startedAt,
        method,
        path: url.pathname,
        requestId,
        scope: getMerchantOpsScope(
          request.headers["x-merchant-ops-scope"]?.toString(),
        ),
        statusCode,
      });
    }
  });
