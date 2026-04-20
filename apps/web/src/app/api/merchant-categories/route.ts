import {
  listMerchantCategoriesResponseSchema,
  merchantOpsServicePaths,
} from "@repo/merchant-ops-contract";

import { createRequestContext } from "@/features/observability/server/http";
import { callMerchantOpsService } from "@/features/merchant-operations-console/server/service";

export const runtime = "nodejs";

export const GET = async (request: Request) => {
  const ctx = createRequestContext(request, "/api/merchant-categories");
  const result = await callMerchantOpsService({
    path: merchantOpsServicePaths.merchantCategories,
    requestId: ctx.requestId,
    responseSchema: listMerchantCategoriesResponseSchema,
    scope: "public-onboarding",
  });

  if (!result.ok) {
    return ctx.json(result.error, { status: result.status }, { scope: "public-onboarding" });
  }

  return ctx.json(result.data, { status: result.status }, { scope: "public-onboarding" });
};
