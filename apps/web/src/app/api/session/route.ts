import { getSession, hasSessionRole } from "@repo/identity-auth/server";

import { createRequestContext } from "@/features/observability/server/http";

export const runtime = "nodejs";

export const GET = async (request: Request) => {
  const ctx = createRequestContext(request, "/api/session");
  const session = await getSession(request);
  const reviewerRole =
    process.env.MERCHANT_OPS_REVIEWER_ROLE ?? "merchant-ops-reviewer";

  return ctx.json(
    {
      isMerchantOpsReviewer: hasSessionRole(session, reviewerRole),
      session,
    },
    { status: 200 },
    { auth: session ? "session_present" : "missing_session" },
  );
};
