import { cache } from "react";
// eslint-disable-next-line no-restricted-imports -- auth gate for reviewer UI still lives on the server boundary in this repo.
import { getSession, hasSessionRole } from "@repo/identity-auth/server";
import type { MerchantOpsErrorResponse } from "@repo/merchant-ops-contract";

const getMerchantOpsReviewerRole = cache(
  () => process.env.MERCHANT_OPS_REVIEWER_ROLE?.trim() || "merchant-ops-reviewer",
);

export const isMerchantOpsReviewer = async (request: Request) => {
  const session = await getSession(request);

  return hasSessionRole(session, getMerchantOpsReviewerRole());
};

export const getMerchantOpsReviewerAccess = async (
  request: Request,
): Promise<
  | {
      allowed: true;
      session: NonNullable<Awaited<ReturnType<typeof getSession>>>;
      status: 200;
    }
  | {
      allowed: false;
      error: MerchantOpsErrorResponse;
      status: 401 | 403;
    }
> => {
  const session = await getSession(request);

  if (!session) {
    return {
      allowed: false,
      error: {
        error: "unauthorized",
        message: "Session merchant reviewer tidak ditemukan.",
      },
      status: 401,
    };
  }

  if (!hasSessionRole(session, getMerchantOpsReviewerRole())) {
    return {
      allowed: false,
      error: {
        error: "forbidden",
        message: `Akun ini tidak memiliki role ${getMerchantOpsReviewerRole()}.`,
      },
      status: 403,
    };
  }

  return {
    allowed: true,
    session,
    status: 200,
  };
};
