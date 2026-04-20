import type {
  CreateOrderInput,
  StoredInventoryReservation,
  StoredOrder,
  StoredPaymentAuthorization,
} from "@repo/order-management";

export const checkoutSagaTaskQueue = "checkout-saga";
export const checkoutWorkflowName = "checkoutWorkflow";

export type CheckoutWorkflowInput = Omit<
  CreateOrderInput,
  "idempotencyKey"
>;

export type CheckoutWorkflowResult = StoredOrder;

export type CheckoutActivities = {
  authorizePayment(input: CheckoutWorkflowInput & {
    checkoutRequestKey: string;
  }): Promise<StoredPaymentAuthorization>;
  createOrderRecord(
    input: CheckoutWorkflowInput & {
      checkoutRequestKey: string;
      inventoryReservationId: string;
      paymentAuthorizationId: string;
    },
  ): Promise<StoredOrder>;
  releaseInventoryReservation(input: {
    checkoutRequestKey: string;
    reason: string;
  }): Promise<StoredInventoryReservation | null>;
  reserveInventory(input: {
    buyerSub: string;
    checkoutRequestKey: string;
    items: CheckoutWorkflowInput["items"];
  }): Promise<StoredInventoryReservation>;
  voidPaymentAuthorization(input: {
    checkoutRequestKey: string;
    reason: string;
  }): Promise<StoredPaymentAuthorization | null>;
};
