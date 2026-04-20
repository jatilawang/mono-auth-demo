import {
  executeCheckoutSaga,
  isCheckoutOrchestrationEnabled,
} from "@repo/checkout-orchestration/client";
import { getSession } from "@repo/identity-auth/server";

import { getProductById } from "@/features/catalog/server/storefront";
import { checkoutPayloadSchema } from "@/features/checkout/lib/checkout-schema";
import { createRequestContext } from "@/features/observability/server/http";
import { createOrder } from "@/features/orders/server/orders";
import {
  ensureSameOriginMutation,
  readJsonRequestBody,
  RequestBodyError,
} from "@/features/security/server/request-controls";

export const runtime = "nodejs";

export const POST = async (request: Request) => {
  const ctx = createRequestContext(request, "/api/orders/checkout");
  const session = await getSession(request);

  if (!session) {
    return ctx.json(
      { error: "unauthorized", message: "Session buyer tidak ditemukan." },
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

  const parsedPayload = checkoutPayloadSchema.safeParse(body);

  if (!parsedPayload.success) {
    return ctx.json(
      {
        error: "invalid_payload",
        message:
          parsedPayload.error.issues[0]?.message ??
          "Payload checkout tidak valid.",
      },
      { status: 400 },
      { error: "invalid_payload" },
    );
  }

  const { deliveryAddress, items, notes, shippingMethod, storePickupAddress } =
    parsedPayload.data;
  const finalAddress =
    shippingMethod === "pickup"
      ? (storePickupAddress?.trim() ?? "Pickup di toko")
      : (deliveryAddress?.trim() ?? "");

  if (!finalAddress) {
    return ctx.json(
      {
        error: "missing_delivery_address",
        message: "Alamat pengiriman atau titik pickup wajib diisi.",
      },
      { status: 400 },
      { error: "missing_delivery_address" },
    );
  }

  const aggregatedItems = items.reduce<Map<string, number>>((acc, item) => {
    acc.set(item.productId, (acc.get(item.productId) ?? 0) + item.quantity);
    return acc;
  }, new Map());

  const orderItems = Array.from(aggregatedItems.entries()).map(
    async ([productId, quantity]) => {
      const product = await getProductById(productId);
      if (!product) {
        return null;
      }

      return {
        productId: product.id,
        productName: product.name,
        quantity,
        slug: product.slug,
        unitPrice: product.price,
      };
    },
  );
  const resolvedOrderItems = await Promise.all(orderItems);

  if (resolvedOrderItems.some((item) => item === null)) {
    return ctx.json(
      {
        error: "unknown_product",
        message: "Ada produk yang tidak dikenali dalam payload checkout.",
      },
      { status: 400 },
      { error: "unknown_product" },
    );
  }

  const normalizedItems = resolvedOrderItems.filter(
    (
      item,
    ): item is NonNullable<(typeof resolvedOrderItems)[number]> => Boolean(item),
  );
  const subtotal = normalizedItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const shippingFee = subtotal >= 500_000 ? 0 : 18_000;
  const total = subtotal + shippingFee;
  const orderInput = {
    buyer: {
      email: session.user.email,
      name:
        session.user.name ??
        session.user.preferredUsername ??
        "Buyer Mono Commerce",
      sub: session.user.sub,
    },
    deliveryAddress: finalAddress,
    items: normalizedItems,
    notes,
    shippingFee,
    subtotal,
    total,
  };

  try {
    const order = await (isCheckoutOrchestrationEnabled()
      ? executeCheckoutSaga(orderInput)
      : createOrder({
          ...orderInput,
          idempotencyKey: `fallback-${Date.now()}`,
        }));

    return ctx.json(
      { order },
      { status: 201 },
      { orchestrationEnabled: isCheckoutOrchestrationEnabled() },
    );
  } catch (error) {
    return ctx.json(
      {
        error: "checkout_failed",
        message:
          error instanceof Error
            ? error.message
            : "Checkout gagal diproses.",
      },
      { status: 500 },
      {
        error:
          error instanceof Error ? error.message : "checkout_failed_unknown",
        orchestrationEnabled: isCheckoutOrchestrationEnabled(),
      },
    );
  }
};
