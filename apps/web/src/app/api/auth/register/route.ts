import { startRegistrationFlow } from "@repo/identity-auth/server";

import { createRequestContext } from "@/features/observability/server/http";
import {
  buildRateLimitedRedirectResponse,
  consumeRateLimit,
  getWebAuthRateLimit,
} from "@/features/security/server/request-controls";

export const runtime = "nodejs";

export const GET = async (request: Request) => {
  const ctx = createRequestContext(request, "/api/auth/register");
  const rateLimit = consumeRateLimit(
    request,
    "auth:register",
    getWebAuthRateLimit(),
  );

  if (rateLimit.limited) {
    return buildRateLimitedRedirectResponse(request, "/?authError=rate_limited", rateLimit);
  }

  const response = startRegistrationFlow(request);
  ctx.complete(response.status, { authFlow: "register_start" });
  return response;
};
