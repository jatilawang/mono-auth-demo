import {
  merchantCategorySuggestionReviewResultSchema,
  merchantCategorySuggestionReviewSchema,
  merchantOpsServicePaths,
} from "@repo/merchant-ops-contract";

import { createRequestContext } from "@/features/observability/server/http";
import { getMerchantOpsReviewerAccess } from "@/features/merchant-operations-console/server/access";
import { callMerchantOpsService } from "@/features/merchant-operations-console/server/service";
import {
  ensureSameOriginMutation,
  readJsonRequestBody,
  RequestBodyError,
} from "@/features/security/server/request-controls";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ suggestionId: string }>;
}

export const PATCH = async (
  request: Request,
  { params }: RouteContext,
) => {
  const ctx = createRequestContext(
    request,
    "/api/merchant-category-suggestions/[suggestionId]/review",
  );
  const access = await getMerchantOpsReviewerAccess(request);

  if (!access.allowed) {
    return ctx.json(
      access.error,
      { status: access.status },
      { access: "reviewer_denied" },
    );
  }

  const originResponse = ensureSameOriginMutation(request);

  if (originResponse) {
    return originResponse;
  }

  const { suggestionId } = await params;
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

  const parsedPayload = merchantCategorySuggestionReviewSchema.safeParse(body);

  if (!parsedPayload.success) {
    return ctx.json(
      {
        error: "invalid_payload",
        message:
          parsedPayload.error.issues[0]?.message ??
          "Payload review kategori tidak valid.",
      },
      { status: 400 },
      { error: "invalid_payload" },
    );
  }

  const result = await callMerchantOpsService({
    body: parsedPayload.data,
    headers: {
      "x-merchant-ops-actor-display":
        access.session.user.name ??
        access.session.user.preferredUsername ??
        access.session.user.email ??
        access.session.user.sub,
      "x-merchant-ops-actor-subject": access.session.user.sub,
    },
    method: "PATCH",
    path: merchantOpsServicePaths.merchantCategorySuggestionReview(suggestionId),
    requestId: ctx.requestId,
    responseSchema: merchantCategorySuggestionReviewResultSchema,
    scope: "internal-review",
  });

  if (!result.ok) {
    return ctx.json(result.error, { status: result.status }, { scope: "internal-review" });
  }

  return ctx.json(result.data, { status: result.status }, { scope: "internal-review" });
};
