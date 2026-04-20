import { pathToFileURL } from "node:url";

import { merchantOpsServiceConfig } from "./config.ts";
import { createMerchantOpsHttpServer } from "./http.ts";
import { createLogger } from "./logger.ts";
import { checkMerchantOpsHealth, closeMerchantOpsPool } from "./merchant-ops.ts";
import { createMerchantOpsOutboxDispatcher } from "./outbox.ts";
import { createMerchantOpsEventTransport } from "./rabbitmq.ts";

const logger = createLogger(merchantOpsServiceConfig);
const eventTransport = createMerchantOpsEventTransport(
  merchantOpsServiceConfig.rabbitmq,
  logger,
);
const outboxDispatcher = createMerchantOpsOutboxDispatcher(
  merchantOpsServiceConfig.rabbitmq,
  logger,
  eventTransport,
);

const getRabbitMqLogContext = () => {
  try {
    const brokerUrl = new URL(merchantOpsServiceConfig.rabbitmq.url);

    return {
      rabbitMqHost: brokerUrl.hostname,
      rabbitMqPort: brokerUrl.port || "5672",
      rabbitMqProtocol: brokerUrl.protocol.replace(":", ""),
      rabbitMqVhost: merchantOpsServiceConfig.rabbitmq.vhost,
    };
  } catch {
    return {
      rabbitMqHost: "invalid-config",
      rabbitMqPort: "unknown",
      rabbitMqProtocol: "unknown",
      rabbitMqVhost: merchantOpsServiceConfig.rabbitmq.vhost,
    };
  }
};

export const startMerchantOpsService = async () => {
  await checkMerchantOpsHealth();
  await outboxDispatcher.start();
  const server = createMerchantOpsHttpServer(merchantOpsServiceConfig, logger);
  let shutdownStarted = false;

  server.on("error", (error) => {
    logger.error("merchant_ops.server_error", {
      error: error instanceof Error ? error.message : String(error),
    });
  });

  server.listen(merchantOpsServiceConfig.port, merchantOpsServiceConfig.host, () => {
    logger.info("merchant_ops.service_started", {
      host: merchantOpsServiceConfig.host,
      pgDatabase: merchantOpsServiceConfig.pg.database,
      pgHost: merchantOpsServiceConfig.pg.host,
      pgPort: merchantOpsServiceConfig.pg.port,
      pgSchema: merchantOpsServiceConfig.pg.schema,
      port: merchantOpsServiceConfig.port,
      rabbitMqEnabled: merchantOpsServiceConfig.rabbitmq.enabled,
      rabbitMqExchange: merchantOpsServiceConfig.rabbitmq.exchange,
      rabbitMqOutboxBatchSize: merchantOpsServiceConfig.rabbitmq.outboxBatchSize,
      rabbitMqOutboxPollIntervalMs:
        merchantOpsServiceConfig.rabbitmq.outboxPollIntervalMs,
      ...getRabbitMqLogContext(),
    });
  });

  const shutdown = async (signal: string) => {
    if (shutdownStarted) {
      return;
    }
    shutdownStarted = true;

    logger.info("merchant_ops.service_stopping", { signal });

    const forceShutdownTimer = setTimeout(() => {
      logger.error("merchant_ops.service_force_stopping", { signal });
      server.closeAllConnections();
      process.exit(1);
    }, 10_000);

    server.close(async () => {
      clearTimeout(forceShutdownTimer);

      await outboxDispatcher.close().catch((error) => {
        logger.error("merchant_ops.outbox_close_failed", {
          error: error instanceof Error ? error.message : String(error),
        });
      });

      await closeMerchantOpsPool().catch((error) => {
        logger.error("merchant_ops.pool_close_failed", {
          error: error instanceof Error ? error.message : String(error),
        });
      });

      process.exit(0);
    });
  };

  process.once("SIGINT", () => {
    void shutdown("SIGINT");
  });

  process.once("SIGTERM", () => {
    void shutdown("SIGTERM");
  });

  return server;
};

const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectExecution) {
  void startMerchantOpsService().catch((error) => {
    logger.error("merchant_ops.bootstrap_failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    process.exit(1);
  });
}
