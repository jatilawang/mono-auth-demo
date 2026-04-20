import { setTimeout as delay } from "node:timers/promises";

import {
  connect,
  type ChannelModel,
  type ConfirmChannel,
  type Options,
} from "amqplib";

import type { MerchantOpsRabbitMqConfig } from "./config.ts";
import type { Logger } from "./logger.ts";

export type MerchantOpsEventPublishable = {
  eventName: string;
  eventPayload: unknown;
  id: string;
  routingKey: string;
};

export type MerchantOpsPublishResult =
  | { ok: true }
  | { error: string; ok: false };

export type MerchantOpsEventTransport = {
  close: () => Promise<void>;
  initialize: () => Promise<void>;
  publish: (event: MerchantOpsEventPublishable) => Promise<MerchantOpsPublishResult>;
};

const toErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

const createNoopTransport = (): MerchantOpsEventTransport => ({
  close: async () => {},
  initialize: async () => {},
  publish: async () => ({ ok: false, error: "RabbitMQ transport is disabled." }),
});

export const createMerchantOpsEventTransport = (
  config: MerchantOpsRabbitMqConfig,
  logger: Logger,
): MerchantOpsEventTransport => {
  if (!config.enabled) {
    return createNoopTransport();
  }

  let connection: ChannelModel | null = null;
  let channel: ConfirmChannel | null = null;
  let readyPromise: Promise<ConfirmChannel | null> | null = null;
  let closed = false;

  const resetTransport = () => {
    channel = null;
    connection = null;
    readyPromise = null;
  };

  const publishWithConfirm = async (
    activeChannel: ConfirmChannel,
    event: MerchantOpsEventPublishable,
  ) =>
    new Promise<void>((resolve, reject) => {
      const options: Options.Publish = {
        contentType: "application/json",
        deliveryMode: 2,
        headers: {
          eventName: event.eventName,
          outboxEventId: event.id,
        },
      };

      activeChannel.publish(
        config.exchange,
        event.routingKey,
        Buffer.from(JSON.stringify(event.eventPayload), "utf8"),
        options,
        (error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        },
      );
    });

  const ensureChannel = async () => {
    if (channel) {
      return channel;
    }

    if (!readyPromise) {
      readyPromise = (async () => {
        const nextConnection = await connect(config.url, {
          heartbeat: config.heartbeatSeconds,
          password: config.password,
          timeout: config.publishTimeoutMs,
          username: config.username,
          vhost: config.vhost,
        });

        const onConnectionClosed = () => {
          if (!closed) {
            logger.warn("merchant_ops.rabbitmq_connection_closed", {
              exchange: config.exchange,
              url: config.url,
              vhost: config.vhost,
            });
          }

          resetTransport();
        };

        const onConnectionError = (error: unknown) => {
          logger.warn("merchant_ops.rabbitmq_connection_error", {
            error: toErrorMessage(error),
            exchange: config.exchange,
            url: config.url,
            vhost: config.vhost,
          });
        };

        nextConnection.on("close", onConnectionClosed);
        nextConnection.on("error", onConnectionError);

        const nextChannel = await nextConnection.createConfirmChannel();
        await nextChannel.assertExchange(config.exchange, "topic", {
          autoDelete: false,
          durable: true,
          internal: false,
        });

        nextChannel.on("close", resetTransport);
        nextChannel.on("error", (error) => {
          logger.warn("merchant_ops.rabbitmq_channel_error", {
            error: toErrorMessage(error),
            exchange: config.exchange,
          });
        });

        connection = nextConnection;
        channel = nextChannel;

        logger.info("merchant_ops.rabbitmq_exchange_ready", {
          exchange: config.exchange,
          url: config.url,
          vhost: config.vhost,
        });

        return nextChannel;
      })().catch((error) => {
        resetTransport();
        logger.warn("merchant_ops.rabbitmq_exchange_unavailable", {
          error: toErrorMessage(error),
          exchange: config.exchange,
          url: config.url,
          vhost: config.vhost,
        });
        return null;
      });
    }

    const activeChannel = await readyPromise;
    return activeChannel;
  };

  return {
    close: async () => {
      closed = true;
      readyPromise = null;

      const activeChannel = channel;
      const activeConnection = connection;

      resetTransport();

      await activeChannel?.close().catch(() => undefined);
      await activeConnection?.close().catch(() => undefined);
    },
    initialize: async () => {
      await ensureChannel();
    },
    publish: async (event) => {
      const activeChannel = await ensureChannel();

      if (!activeChannel) {
        return { ok: false, error: "RabbitMQ exchange is unavailable." };
      }

      try {
        await Promise.race([
          publishWithConfirm(activeChannel, event),
          delay(config.publishTimeoutMs).then(() => {
            throw new Error("RabbitMQ publish timed out.");
          }),
        ]);

        return { ok: true };
      } catch (error) {
        resetTransport();

        return {
          error: toErrorMessage(error),
          ok: false,
        };
      }
    },
  };
};
