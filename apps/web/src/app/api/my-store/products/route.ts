import { getSession } from "@repo/identity-auth/server";

import { createProductForOwner } from "@/features/catalog/server/storefront";
import { createRequestContext } from "@/features/observability/server/http";
import {
  ensureSameOriginMutation,
  readJsonRequestBody,
  RequestBodyError,
} from "@/features/security/server/request-controls";
import { createProductSchema } from "@/features/store-management/lib/schemas";

export const runtime = "nodejs";

export const POST = async (request: Request) => {
  const ctx = createRequestContext(request, "/api/my-store/products");
  const session = await getSession(request);

  if (!session) {
    return ctx.json(
      { error: "unauthorized", message: "Silakan login untuk menambah produk." },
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

  const parsedPayload = createProductSchema.safeParse(body);

  if (!parsedPayload.success) {
    return ctx.json(
      {
        error: "invalid_payload",
        message:
          parsedPayload.error.issues[0]?.message ??
          "Payload produk tidak valid.",
      },
      { status: 400 },
      { error: "invalid_payload" },
    );
  }

  const result = await createProductForOwner(session.user.sub, parsedPayload.data);

  if ("error" in result) {
    const status = result.error === "store_not_found" ? 404 : 400;
    const message =
      result.error === "store_not_found"
        ? "Buka toko terlebih dahulu sebelum menambah produk."
        : "Kategori produk tidak ditemukan.";

    return ctx.json(
      { error: result.error, message },
      { status },
      { error: result.error },
    );
  }

  return ctx.json(
    {
      merchant: result.merchant,
      message: "Produk berhasil ditambahkan.",
      product: result.product,
    },
    { status: 201 },
    { auth: "session_present" },
  );
};
