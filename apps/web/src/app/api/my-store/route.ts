import { getSession } from "@repo/identity-auth/server";

import { createRequestContext } from "@/features/observability/server/http";
import {
  ensureSameOriginMutation,
  readJsonRequestBody,
  RequestBodyError,
} from "@/features/security/server/request-controls";
import { createStoreSchema } from "@/features/store-management/lib/schemas";
import { createStoreForOwner, getOwnedStoreDashboard } from "@/features/catalog/server/storefront";

export const runtime = "nodejs";

export const GET = async (request: Request) => {
  const ctx = createRequestContext(request, "/api/my-store");
  const session = await getSession(request);

  if (!session) {
    return ctx.json(
      { error: "unauthorized", message: "Silakan login untuk melihat toko Anda." },
      { status: 401 },
      { auth: "missing_session" },
    );
  }

  const dashboard = await getOwnedStoreDashboard(session.user.sub);

  return ctx.json(
    {
      merchant: dashboard?.merchant ?? null,
      products: dashboard?.products ?? [],
    },
    { status: 200 },
    { auth: "session_present" },
  );
};

export const POST = async (request: Request) => {
  const ctx = createRequestContext(request, "/api/my-store");
  const session = await getSession(request);

  if (!session) {
    return ctx.json(
      { error: "unauthorized", message: "Silakan login untuk membuka toko." },
      { status: 401 },
      { auth: "missing_session" },
    );
  }

  const originResponse = ensureSameOriginMutation(request);

  if (originResponse) {
    return originResponse;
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

  const parsedPayload = createStoreSchema.safeParse(body);

  if (!parsedPayload.success) {
    return ctx.json(
      {
        error: "invalid_payload",
        message:
          parsedPayload.error.issues[0]?.message ??
          "Payload buka toko tidak valid.",
      },
      { status: 400 },
      { error: "invalid_payload" },
    );
  }

  const result = await createStoreForOwner(
    {
      ownerName:
        session.user.name ?? session.user.preferredUsername ?? session.user.email,
      ownerSub: session.user.sub,
    },
    parsedPayload.data,
  );

  if ("error" in result) {
    return ctx.json(
      {
        error: result.error,
        merchant: result.merchant,
        message: "Akun ini sudah memiliki toko.",
        products: result.products,
      },
      { status: 409 },
      { error: result.error },
    );
  }

  return ctx.json(
    {
      merchant: result.merchant,
      message: "Toko berhasil dibuka.",
      products: result.products,
    },
    { status: 201 },
    { auth: "session_present" },
  );
};
