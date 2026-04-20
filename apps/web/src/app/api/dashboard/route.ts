import { getSession, hasSessionRole } from "@repo/identity-auth/server";

import { getOwnedStoreDashboard } from "@/features/catalog/server/storefront";
import { createRequestContext } from "@/features/observability/server/http";
import { listOrdersForUser } from "@/features/orders/server/orders";

export const runtime = "nodejs";

export const GET = async (request: Request) => {
  const ctx = createRequestContext(request, "/api/dashboard");
  const session = await getSession(request);

  if (!session) {
    return ctx.json(
      { error: "unauthorized", message: "Session buyer tidak ditemukan." },
      { status: 401 },
      { auth: "missing_session" },
    );
  }

  const [recentOrders, ownedStore] = await Promise.all([
    listOrdersForUser(session.user.sub, 4),
    getOwnedStoreDashboard(session.user.sub),
  ]);

  return ctx.json(
    {
      isMerchantOpsReviewer: hasSessionRole(
        session,
        process.env.MERCHANT_OPS_REVIEWER_ROLE ?? "merchant-ops-reviewer",
      ),
      ownedStore,
      recentOrders,
      session,
    },
    { status: 200 },
    { auth: "session_present" },
  );
};
