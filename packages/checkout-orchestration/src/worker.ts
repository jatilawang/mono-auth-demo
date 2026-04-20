import { fileURLToPath } from "node:url";

import { NativeConnection, Worker } from "@temporalio/worker";

import { checkoutActivities } from "./activities";
import { logCheckoutWorkerEvent } from "./observability";
import { checkoutSagaTaskQueue } from "./shared";

const getWorkerConfig = () => ({
  temporalAddress: process.env.TEMPORAL_ADDRESS ?? "127.0.0.1:7233",
  temporalNamespace: process.env.TEMPORAL_NAMESPACE ?? "default",
  temporalTaskQueue:
    process.env.TEMPORAL_TASK_QUEUE ?? checkoutSagaTaskQueue,
});

async function run() {
  const workerConfig = getWorkerConfig();
  logCheckoutWorkerEvent("checkout_worker.starting", "info", workerConfig);

  const connection = await NativeConnection.connect({
    address: workerConfig.temporalAddress,
  });

  const worker = await Worker.create({
    activities: checkoutActivities,
    connection,
    namespace: workerConfig.temporalNamespace,
    taskQueue: workerConfig.temporalTaskQueue,
    workflowsPath: fileURLToPath(new URL("./workflows.ts", import.meta.url)),
  });

  let shutdownSignal: string | null = null;

  const shutdown = async (signal: string) => {
    if (shutdownSignal) {
      return;
    }

    shutdownSignal = signal;
    logCheckoutWorkerEvent("checkout_worker.shutdown_requested", "info", {
      signal,
    });
    worker.shutdown();
  };

  process.once("SIGINT", () => {
    void shutdown("SIGINT");
  });

  process.once("SIGTERM", () => {
    void shutdown("SIGTERM");
  });

  try {
    logCheckoutWorkerEvent("checkout_worker.ready", "info", workerConfig);
    await worker.run();
    logCheckoutWorkerEvent("checkout_worker.stopped", "info", {
      signal: shutdownSignal ?? "worker_completed",
    });
  } finally {
    await connection.close();
  }
}

void run().catch((error) => {
  logCheckoutWorkerEvent("checkout_worker.bootstrap_failed", "error", {
    error: error instanceof Error ? error.message : String(error),
  });
  process.exit(1);
});
