import { handleAuthCallback } from "@repo/identity-auth/server";

import { createRequestContext } from "@/features/observability/server/http";
import {
  buildRateLimitedRedirectResponse,
  consumeRateLimit,
  getWebAuthRateLimit,
} from "@/features/security/server/request-controls";

export const runtime = "nodejs";

export const GET = async (request: Request) => {
  const ctx = createRequestContext(request, "/api/auth/callback");
  const rateLimit = consumeRateLimit(
    request,
    "auth:callback",
    getWebAuthRateLimit(),
  );

  if (rateLimit.limited) {
    return buildRateLimitedRedirectResponse(request, "/?authError=rate_limited", rateLimit);
  }

  const response =
    (await handleAuthCallback(request)) ??
    Response.redirect(new URL("/?authError=callback_failed", request.url), 303);
  ctx.complete(response.status, { authFlow: "callback" });
  return response;
};
