import {
  createMerchantCategorySuggestionResponseSchema,
  listMerchantCategorySuggestionsResponseSchema,
  merchantOpsServicePaths,
  merchantCategorySuggestionSchema,
} from "@repo/merchant-ops-contract";

import { createRequestContext } from "@/features/observability/server/http";
import { getMerchantOpsReviewerAccess } from "@/features/merchant-operations-console/server/access";
import { callMerchantOpsService } from "@/features/merchant-operations-console/server/service";
import {
  buildRateLimitedJsonResponse,
  consumeRateLimit,
  getWebPublicWriteRateLimit,
  readJsonRequestBody,
  RequestBodyError,
} from "@/features/security/server/request-controls";

export const runtime = "nodejs";

export const GET = async (request: Request) => {
  const ctx = createRequestContext(request, "/api/merchant-category-suggestions");
  const access = await getMerchantOpsReviewerAccess(request);

  if (!access.allowed) {
    return ctx.json(
      access.error,
      { status: access.status },
      { access: "reviewer_denied" },
    );
  }

  const searchParams = new URLSearchParams();
  const status = new URL(request.url).searchParams.get("status");

  if (status) {
    searchParams.set("status", status);
  }

  const result = await callMerchantOpsService({
    path: merchantOpsServicePaths.merchantCategorySuggestions,
    requestId: ctx.requestId,
    responseSchema: listMerchantCategorySuggestionsResponseSchema,
    searchParams,
    scope: "internal-review",
  });

  if (!result.ok) {
    return ctx.json(result.error, { status: result.status }, { scope: "internal-review" });
  }

  return ctx.json(result.data, { status: result.status }, { scope: "internal-review" });
};

export const POST = async (request: Request) => {
  const ctx = createRequestContext(request, "/api/merchant-category-suggestions");
  const rateLimit = consumeRateLimit(
    request,
    "merchant-category-suggestions:create",
    getWebPublicWriteRateLimit(),
  );

  if (rateLimit.limited) {
    return buildRateLimitedJsonResponse(
      "Terlalu banyak usulan kategori dari asal request ini. Coba lagi sebentar.",
      rateLimit,
    );
  }

  const body = await readJsonRequestBody(request, {
    requireJsonContentType: true,
  }).catch((error) => {
    if (error instanceof RequestBodyError) {
      return error;
    }

    throw error;
  });

  if (body instanceof RequestBodyError) {
    return ctx.json(
      {
        error: body.code,
        message: body.message,
      },
      {
        status:
          body.code === "payload_too_large"
            ? 413
            : body.code === "unsupported_media_type"
              ? 415
              : 400,
      },
      { error: body.code },
    );
  }

  const parsedPayload = merchantCategorySuggestionSchema.safeParse(body);

  if (!parsedPayload.success) {
    return ctx.json(
      {
        error: "invalid_payload",
        message:
          parsedPayload.error.issues[0]?.message ??
          "Payload usulan kategori tidak valid.",
      },
      { status: 400 },
      { error: "invalid_payload" },
    );
  }

  const result = await callMerchantOpsService({
    body: parsedPayload.data,
    method: "POST",
    path: merchantOpsServicePaths.merchantCategorySuggestions,
    requestId: ctx.requestId,
    responseSchema: createMerchantCategorySuggestionResponseSchema,
    scope: "public-onboarding",
  });

  if (!result.ok) {
    return ctx.json(result.error, { status: result.status }, { scope: "public-onboarding" });
  }

  return ctx.json(result.data, { status: result.status }, { scope: "public-onboarding" });
};
