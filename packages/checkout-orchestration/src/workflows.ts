import { proxyActivities, workflowInfo } from "@temporalio/workflow";

import type {
  CheckoutActivities,
  CheckoutWorkflowInput,
  CheckoutWorkflowResult,
} from "./shared";

const checkoutActivities = proxyActivities<CheckoutActivities>({
  retry: {
    maximumAttempts: 3,
  },
  startToCloseTimeout: "15 seconds",
});

export async function checkoutWorkflow(
  input: CheckoutWorkflowInput,
): Promise<CheckoutWorkflowResult> {
  const checkoutRequestKey = workflowInfo().workflowId;
  let inventoryReservationId: string | undefined;
  let paymentAuthorizationId: string | undefined;

  try {
    const inventoryReservation = await checkoutActivities.reserveInventory({
      buyerSub: input.buyer.sub,
      checkoutRequestKey,
      items: input.items,
    });
    inventoryReservationId = inventoryReservation.id;

    const paymentAuthorization = await checkoutActivities.authorizePayment({
      ...input,
      checkoutRequestKey,
    });
    paymentAuthorizationId = paymentAuthorization.id;

    return await checkoutActivities.createOrderRecord({
      ...input,
      checkoutRequestKey,
      inventoryReservationId,
      paymentAuthorizationId,
    });
  } catch (error) {
    if (paymentAuthorizationId) {
      await checkoutActivities.voidPaymentAuthorization({
        checkoutRequestKey,
        reason: "checkout_workflow_failed",
      });
    }

    if (inventoryReservationId) {
      await checkoutActivities.releaseInventoryReservation({
        checkoutRequestKey,
        reason: "checkout_workflow_failed",
      });
    }

    throw error;
  }
}
