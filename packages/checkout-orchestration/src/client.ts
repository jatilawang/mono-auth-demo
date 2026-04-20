import { randomUUID } from "node:crypto";

import { Client, Connection } from "@temporalio/client";

import type {
  CheckoutWorkflowInput,
  CheckoutWorkflowResult,
} from "./shared";
import { checkoutSagaTaskQueue, checkoutWorkflowName } from "./shared";

let temporalClientPromise: Promise<Client> | null = null;

const getTemporalConfig = () => ({
  address: process.env.TEMPORAL_ADDRESS ?? "127.0.0.1:7233",
  enabled: process.env.TEMPORAL_ENABLED === "true",
  namespace: process.env.TEMPORAL_NAMESPACE ?? "default",
  taskQueue: process.env.TEMPORAL_TASK_QUEUE ?? checkoutSagaTaskQueue,
});

const getTemporalClient = async () => {
  if (!temporalClientPromise) {
    temporalClientPromise = (async () => {
      const connection = await Connection.connect({
        address: getTemporalConfig().address,
      });

      return new Client({
        connection,
        namespace: getTemporalConfig().namespace,
      });
    })().catch((error) => {
      temporalClientPromise = null;
      throw error;
    });
  }

  return temporalClientPromise;
};

export const isCheckoutOrchestrationEnabled = () => getTemporalConfig().enabled;

export const executeCheckoutSaga = async (
  input: CheckoutWorkflowInput,
): Promise<CheckoutWorkflowResult> => {
  const client = await getTemporalClient();
  const temporalConfig = getTemporalConfig();

  return client.workflow.execute(checkoutWorkflowName, {
    args: [input],
    taskQueue: temporalConfig.taskQueue,
    workflowId: `checkout-${Date.now()}-${randomUUID().slice(0, 8)}`,
  });
};
