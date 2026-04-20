import { cache } from "react";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  merchantOpsAccessScopeSchema,
  merchantOpsErrorResponseSchema,
  type MerchantOpsAccessScope,
  type MerchantOpsErrorResponse,
} from "@repo/merchant-ops-contract";

import { logWebEvent } from "@/features/observability/server/http";

const isInternalHostname = (hostname: string) =>
  ["localhost", "127.0.0.1", "::1"].includes(hostname) || !hostname.includes(".");

const getMerchantOpsServiceBaseUrl = cache(() => {
  const value = process.env.MERCHANT_OPS_SERVICE_URL ?? "http://127.0.0.1:4001";

  const url = new URL(value.endsWith("/") ? value : `${value}/`);

  if (
    process.env.NODE_ENV === "production" &&
    !isInternalHostname(url.hostname) &&
    url.protocol !== "https:"
  ) {
    throw new Error(
      "MERCHANT_OPS_SERVICE_URL must use https for non-local hosts in production",
    );
  }

  return url;
});

const buildServiceUrl = (path: string, searchParams?: URLSearchParams) => {
  const url = new URL(path.replace(/^\//, ""), getMerchantOpsServiceBaseUrl());

  if (searchParams) {
    url.search = searchParams.toString();
  }

  return url;
};

const getMerchantOpsServiceTimeoutMs = cache(() => {
  const parsed = Number(process.env.MERCHANT_OPS_SERVICE_TIMEOUT_MS ?? "5000");

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 5000;
});

const getMerchantOpsServiceAuthToken = cache(() => {
  const token = process.env.MERCHANT_OPS_SERVICE_AUTH_TOKEN?.trim();

  if (!token) {
    throw new Error("MERCHANT_OPS_SERVICE_AUTH_TOKEN must be configured");
  }

  if (
    process.env.NODE_ENV === "production" &&
    token.includes("replace-this")
  ) {
    throw new Error(
      "MERCHANT_OPS_SERVICE_AUTH_TOKEN must not use a development placeholder in production",
    );
  }

  return token;
});

type MerchantOpsServiceResult<T> =
  | {
      data: T;
      ok: true;
      requestId: string;
      status: number;
    }
  | {
      error: MerchantOpsErrorResponse;
      ok: false;
      requestId: string;
      status: number;
    };

export const callMerchantOpsService = async <T>({
  body,
  headers,
  method = "GET",
  path,
  requestId = randomUUID(),
  responseSchema,
  searchParams,
  scope,
}: {
  body?: unknown;
  headers?: Record<string, string | undefined>;
  method?: "GET" | "PATCH" | "POST";
  path: string;
  requestId?: string;
  responseSchema: z.ZodType<T>;
  searchParams?: URLSearchParams;
  scope: MerchantOpsAccessScope;
}): Promise<MerchantOpsServiceResult<T>> => {
  const normalizedScope = merchantOpsAccessScopeSchema.parse(scope);
  const startedAt = Date.now();

  try {
    const response = await fetch(buildServiceUrl(path, searchParams), {
      signal: AbortSignal.timeout(getMerchantOpsServiceTimeoutMs()),
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      headers: {
        ...(body === undefined ? {} : { "content-type": "application/json" }),
        authorization: `Bearer ${getMerchantOpsServiceAuthToken()}`,
        ...(headers ?? {}),
        "x-merchant-ops-scope": normalizedScope,
        "x-request-id": requestId,
      },
      method,
    });
    const json = (await response.json().catch(() => null)) as unknown;
    const serviceRequestId = response.headers.get("x-request-id") ?? requestId;

    logWebEvent("web.downstream_merchant_ops_completed", {
      durationMs: Date.now() - startedAt,
      method,
      path,
      requestId,
      scope: normalizedScope,
      serviceRequestId,
      status: response.status,
    });

    if (!response.ok) {
      const parsedError = merchantOpsErrorResponseSchema.safeParse(json);

      return {
        error: parsedError.success
          ? parsedError.data
          : {
              error: "internal_error",
              message: "Merchant Ops service mengembalikan error yang tidak dikenali.",
            },
        ok: false,
        requestId: serviceRequestId,
        status: response.status,
      };
    }

    const parsedResponse = responseSchema.safeParse(json);

    if (!parsedResponse.success) {
      return {
        error: {
          error: "internal_error",
          message: "Merchant Ops service mengembalikan response yang tidak valid.",
        },
        ok: false,
        requestId: serviceRequestId,
        status: 502,
      };
    }

    return {
      data: parsedResponse.data,
      ok: true,
      requestId: serviceRequestId,
      status: response.status,
    };
  } catch (error) {
    const isTimeoutError =
      error instanceof Error && error.name === "TimeoutError";

    logWebEvent("web.downstream_merchant_ops_failed", {
      durationMs: Date.now() - startedAt,
      error: error instanceof Error ? error.message : String(error),
      method,
      path,
      requestId,
      scope: normalizedScope,
      timeout: isTimeoutError,
    });

    return {
      error: {
        error: "internal_error",
        message: isTimeoutError
          ? "Merchant Ops service melebihi batas waktu respons."
          : "Merchant Ops service tidak dapat dihubungi.",
      },
      ok: false,
      requestId,
      status: isTimeoutError ? 504 : 502,
    };
  }
};
