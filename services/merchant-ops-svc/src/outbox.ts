import { randomUUID } from "node:crypto";

import type {
  StoredMerchantApplication,
  StoredMerchantCategory,
  StoredMerchantCategorySuggestion,
} from "@repo/merchant-ops-contract";
import type { PoolClient } from "pg";

import type { MerchantOpsRabbitMqConfig } from "./config.ts";
import { getMerchantOpsPool, merchantOpsTableName } from "./db.ts";
import type { Logger } from "./logger.ts";
import type {
  MerchantOpsEventPublishable,
  MerchantOpsEventTransport,
  MerchantOpsPublishResult,
} from "./rabbitmq.ts";

type MerchantOpsDomainEventEnvelope<TPayload> = {
  eventId: string;
  eventName: string;
  occurredAt: string;
  payload: TPayload;
  producer: "merchant-ops-svc";
  version: 1;
};

type MerchantOpsOutboxRecord = MerchantOpsEventPublishable & {
  attemptCount: number;
};

const outboxTableName = merchantOpsTableName("event_outbox");
const claimHoldMs = 30_000;
const maxRetryDelayMs = 300_000;

const truncateError = (value: string) =>
  value.length > 1000 ? `${value.slice(0, 997)}...` : value;

const toErrorMessage = (error: unknown) =>
  truncateError(error instanceof Error ? error.message : String(error));

const buildDomainEvent = <TPayload>(
  eventName: string,
  routingKey: string,
  payload: TPayload,
): MerchantOpsEventPublishable => {
  const eventId = randomUUID();

  return {
    eventName,
    eventPayload: {
      eventId,
      eventName,
      occurredAt: new Date().toISOString(),
      payload,
      producer: "merchant-ops-svc",
      version: 1,
    } satisfies MerchantOpsDomainEventEnvelope<TPayload>,
    id: eventId,
    routingKey,
  };
};

const insertOutboxEvent = async (
  client: PoolClient,
  event: MerchantOpsEventPublishable,
) => {
  await client.query(
    `
      INSERT INTO ${outboxTableName} (
        id,
        event_name,
        routing_key,
        event_payload,
        status,
        attempt_count,
        next_attempt_at,
        last_error,
        created_at,
        published_at
      ) VALUES (
        $1, $2, $3, $4::jsonb, 'pending', 0, now(), NULL, now(), NULL
      )
    `,
    [event.id, event.eventName, event.routingKey, JSON.stringify(event.eventPayload)],
  );
};

export const enqueueMerchantApplicationSubmittedEvent = async (
  client: PoolClient,
  application: StoredMerchantApplication,
) =>
  insertOutboxEvent(
    client,
    buildDomainEvent("merchant.application.submitted", "merchant.application.submitted", {
      application,
    }),
  );

export const enqueueMerchantCategorySuggestionSubmittedEvent = async (
  client: PoolClient,
  suggestion: StoredMerchantCategorySuggestion,
) =>
  insertOutboxEvent(
    client,
    buildDomainEvent(
      "merchant.category-suggestion.submitted",
      "merchant.category-suggestion.submitted",
      { suggestion },
    ),
  );

export const enqueueMerchantCategorySuggestionReviewedEvent = async (
  client: PoolClient,
  payload: {
    suggestedCategory: StoredMerchantCategory | null;
    suggestion: StoredMerchantCategorySuggestion;
  },
) =>
  insertOutboxEvent(
    client,
    buildDomainEvent(
      "merchant.category-suggestion.reviewed",
      "merchant.category-suggestion.reviewed",
      payload,
    ),
  );

const mapOutboxRow = (row: {
  attempt_count: number | string;
  event_name: string;
  event_payload: unknown;
  id: string;
  routing_key: string;
}): MerchantOpsOutboxRecord => ({
  attemptCount: Number(row.attempt_count),
  eventName: row.event_name,
  eventPayload: row.event_payload,
  id: row.id,
  routingKey: row.routing_key,
});

const claimMerchantOpsOutboxBatch = async (limit: number) => {
  const { rows } = await getMerchantOpsPool().query<{
    attempt_count: number | string;
    event_name: string;
    event_payload: unknown;
    id: string;
    routing_key: string;
  }>(
    `
      WITH claimed AS (
        SELECT id
        FROM ${outboxTableName}
        WHERE status = 'pending'
          AND next_attempt_at <= now()
        ORDER BY created_at ASC
        LIMIT $1
        FOR UPDATE SKIP LOCKED
      )
      UPDATE ${outboxTableName} AS outbox
      SET
        attempt_count = outbox.attempt_count + 1,
        next_attempt_at = now() + ($2::bigint * interval '1 millisecond'),
        last_error = NULL
      WHERE outbox.id IN (SELECT id FROM claimed)
      RETURNING
        outbox.id,
        outbox.event_name,
        outbox.routing_key,
        outbox.event_payload,
        outbox.attempt_count
    `,
    [limit, claimHoldMs],
  );

  return rows.map(mapOutboxRow);
};

const markMerchantOpsOutboxEventPublished = async (id: string) => {
  await getMerchantOpsPool().query(
    `
      UPDATE ${outboxTableName}
      SET
        status = 'published',
        published_at = now(),
        last_error = NULL
      WHERE id = $1
    `,
    [id],
  );
};

const computeRetryDelayMs = (attemptCount: number) =>
  Math.min(1_000 * 2 ** Math.max(attemptCount - 1, 0), maxRetryDelayMs);

const markMerchantOpsOutboxEventFailed = async (
  id: string,
  attemptCount: number,
  reason: string,
) => {
  await getMerchantOpsPool().query(
    `
      UPDATE ${outboxTableName}
      SET
        next_attempt_at = now() + ($2::bigint * interval '1 millisecond'),
        last_error = $3
      WHERE id = $1
    `,
    [id, computeRetryDelayMs(attemptCount), truncateError(reason)],
  );
};

const toPublishFailureReason = (result: MerchantOpsPublishResult) =>
  result.ok ? null : result.error;

const dispatchMerchantOpsOutboxBatch = async (
  config: MerchantOpsRabbitMqConfig,
  logger: Logger,
  transport: MerchantOpsEventTransport,
) => {
  const claimedEvents = await claimMerchantOpsOutboxBatch(config.outboxBatchSize);

  for (const event of claimedEvents) {
    const result = await transport.publish(event);
    const failureReason = toPublishFailureReason(result);

    if (!failureReason) {
      await markMerchantOpsOutboxEventPublished(event.id);
      logger.info("merchant_ops.outbox_event_published", {
        attemptCount: event.attemptCount,
        eventId: event.id,
        eventName: event.eventName,
        routingKey: event.routingKey,
      });
      continue;
    }

    await markMerchantOpsOutboxEventFailed(
      event.id,
      event.attemptCount,
      failureReason,
    );
    logger.warn("merchant_ops.outbox_event_publish_failed", {
      attemptCount: event.attemptCount,
      error: failureReason,
      eventId: event.id,
      eventName: event.eventName,
      routingKey: event.routingKey,
    });
  }
};

export const createMerchantOpsOutboxDispatcher = (
  config: MerchantOpsRabbitMqConfig,
  logger: Logger,
  transport: MerchantOpsEventTransport,
) => {
  let closed = false;
  let timer: NodeJS.Timeout | null = null;
  let runningPromise: Promise<void> | null = null;

  const scheduleNextRun = () => {
    if (closed) {
      return;
    }

    timer = setTimeout(() => {
      void runLoop();
    }, config.outboxPollIntervalMs);
  };

  const runLoop = async () => {
    if (closed || runningPromise) {
      return;
    }

    runningPromise = dispatchMerchantOpsOutboxBatch(config, logger, transport)
      .catch((error) => {
        logger.warn("merchant_ops.outbox_dispatch_failed", {
          error: toErrorMessage(error),
        });
      })
      .finally(() => {
        runningPromise = null;
      });

    await runningPromise;
    scheduleNextRun();
  };

  return {
    close: async () => {
      if (!config.enabled) {
        return;
      }

      closed = true;

      if (timer) {
        clearTimeout(timer);
        timer = null;
      }

      await runningPromise;
      await transport.close();
    },
    start: async () => {
      if (!config.enabled) {
        logger.info("merchant_ops.outbox_disabled");
        return;
      }

      await transport.initialize();
      await runLoop();
    },
  };
};
