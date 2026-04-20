import {
  authorizeOrderPayment,
  createOrder,
  releaseOrderInventoryReservation,
  reserveOrderInventory,
  voidOrderPaymentAuthorization,
} from "@repo/order-management/server";

import { logCheckoutWorkerEvent } from "./observability";
import type { CheckoutActivities } from "./shared";

const withActivityLogging = async <T>(
  activityName: string,
  checkoutRequestKey: string,
  run: () => Promise<T>,
) => {
  const startedAt = Date.now();

  try {
    const result = await run();

    logCheckoutWorkerEvent("checkout.activity_completed", "info", {
      activityName,
      checkoutRequestKey,
      durationMs: Date.now() - startedAt,
    });

    return result;
  } catch (error) {
    logCheckoutWorkerEvent("checkout.activity_failed", "error", {
      activityName,
      checkoutRequestKey,
      durationMs: Date.now() - startedAt,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
};

export const checkoutActivities: CheckoutActivities = {
  async reserveInventory(input) {
    return withActivityLogging(
      "reserveInventory",
      input.checkoutRequestKey,
      () =>
        reserveOrderInventory({
          buyerSub: input.buyerSub,
          idempotencyKey: input.checkoutRequestKey,
          items: input.items,
        }),
    );
  },
  async authorizePayment(input) {
    return withActivityLogging("authorizePayment", input.checkoutRequestKey, () =>
      authorizeOrderPayment({
        amount: input.total,
        buyer: input.buyer,
        currency: "IDR",
        idempotencyKey: input.checkoutRequestKey,
      }),
    );
  },
  async createOrderRecord(input) {
    return withActivityLogging("createOrderRecord", input.checkoutRequestKey, () =>
      createOrder({
        buyer: input.buyer,
        deliveryAddress: input.deliveryAddress,
        idempotencyKey: input.checkoutRequestKey,
        inventoryReservationId: input.inventoryReservationId,
        items: input.items,
        notes: input.notes,
        paymentAuthorizationId: input.paymentAuthorizationId,
        shippingFee: input.shippingFee,
        subtotal: input.subtotal,
        total: input.total,
      }),
    );
  },
  async releaseInventoryReservation(input) {
    return withActivityLogging(
      "releaseInventoryReservation",
      input.checkoutRequestKey,
      () =>
        releaseOrderInventoryReservation(
          input.checkoutRequestKey,
          input.reason,
        ),
    );
  },
  async voidPaymentAuthorization(input) {
    return withActivityLogging(
      "voidPaymentAuthorization",
      input.checkoutRequestKey,
      () =>
        voidOrderPaymentAuthorization(input.checkoutRequestKey, input.reason),
    );
  },
};
