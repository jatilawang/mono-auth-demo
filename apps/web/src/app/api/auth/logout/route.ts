import { handleAuthLogout } from "@repo/identity-auth/server";

import { createRequestContext } from "@/features/observability/server/http";

export const runtime = "nodejs";

export const GET = async (request: Request) => {
  const ctx = createRequestContext(request, "/api/auth/logout");
  const response = await handleAuthLogout(request);
  ctx.complete(response.status, { authFlow: "logout" });
  return response;
};
