import { randomUUID } from "node:crypto";

import type {
  AuthorizeOrderPaymentInput,
  CreateOrderInput,
  OrderBuyer,
  ReserveOrderInventoryInput,
  StoredInventoryReservation,
  StoredOrder,
  StoredOrderItem,
  StoredPaymentAuthorization,
} from "../index";
import {
  closeOrderManagementPool,
  getOrderManagementPool,
  orderManagementTableName,
} from "./db.ts";
import { runOrderManagementMigrations } from "./migrations.ts";

const isStoredOrderItem = (value: unknown): value is StoredOrderItem => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const item = value as Partial<StoredOrderItem>;
  return (
    typeof item.productId === "string" &&
    typeof item.productName === "string" &&
    typeof item.quantity === "number" &&
    typeof item.slug === "string" &&
    typeof item.unitPrice === "number"
  );
};

const normalizeBuyer = (value: unknown): OrderBuyer => {
  const buyer = (value ?? {}) as Partial<OrderBuyer>;
  return {
    email: typeof buyer.email === "string" ? buyer.email : undefined,
    name: typeof buyer.name === "string" ? buyer.name : "Buyer Mono Commerce",
    sub: typeof buyer.sub === "string" ? buyer.sub : "",
  };
};

const normalizeItems = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((item): item is StoredOrderItem => isStoredOrderItem(item))
    : [];

const mapStoredOrder = (row: {
  buyer: unknown;
  delivery_address: string;
  id: string;
  idempotency_key: string;
  inventory_reservation_id: string | null;
  items: unknown;
  notes: string | null;
  payment_authorization_id: string | null;
  placed_at: Date | string;
  placed_at_unix: number | string;
  shipping_fee: number | string;
  status: "paid";
  subtotal: number | string;
  total: number | string;
}): StoredOrder => ({
  buyer: normalizeBuyer(row.buyer),
  deliveryAddress: row.delivery_address,
  id: row.id,
  idempotencyKey: row.idempotency_key,
  inventoryReservationId: row.inventory_reservation_id ?? undefined,
  items: normalizeItems(row.items),
  notes: row.notes ?? undefined,
  paymentAuthorizationId: row.payment_authorization_id ?? undefined,
  placedAt: new Date(row.placed_at).toISOString(),
  placedAtUnix: Number(row.placed_at_unix),
  shippingFee: Number(row.shipping_fee),
  status: row.status,
  subtotal: Number(row.subtotal),
  total: Number(row.total),
});

const mapStoredInventoryReservation = (row: {
  buyer_sub: string;
  created_at: Date | string;
  created_at_unix: number | string;
  id: string;
  idempotency_key: string;
  items: unknown;
  release_reason: string | null;
  released_at: Date | string | null;
  status: "released" | "reserved";
}): StoredInventoryReservation => ({
  buyerSub: row.buyer_sub,
  createdAt: new Date(row.created_at).toISOString(),
  createdAtUnix: Number(row.created_at_unix),
  id: row.id,
  idempotencyKey: row.idempotency_key,
  items: normalizeItems(row.items),
  releaseReason: row.release_reason ?? undefined,
  releasedAt: row.released_at
    ? new Date(row.released_at).toISOString()
    : undefined,
  status: row.status,
});

const mapStoredPaymentAuthorization = (row: {
  amount: number | string;
  authorized_at: Date | string;
  authorized_at_unix: number | string;
  buyer: unknown;
  currency: "IDR";
  id: string;
  idempotency_key: string;
  status: "authorized" | "voided";
  void_reason: string | null;
  voided_at: Date | string | null;
}): StoredPaymentAuthorization => ({
  amount: Number(row.amount),
  authorizedAt: new Date(row.authorized_at).toISOString(),
  authorizedAtUnix: Number(row.authorized_at_unix),
  buyer: normalizeBuyer(row.buyer),
  currency: row.currency,
  id: row.id,
  idempotencyKey: row.idempotency_key,
  status: row.status,
  voidReason: row.void_reason ?? undefined,
  voidedAt: row.voided_at ? new Date(row.voided_at).toISOString() : undefined,
});

const getExistingOrder = async (idempotencyKey: string) => {
  const { rows } = await getOrderManagementPool().query<{
    buyer: unknown;
    delivery_address: string;
    id: string;
    idempotency_key: string;
    inventory_reservation_id: string | null;
    items: unknown;
    notes: string | null;
    payment_authorization_id: string | null;
    placed_at: Date | string;
    placed_at_unix: number | string;
    shipping_fee: number | string;
    status: "paid";
    subtotal: number | string;
    total: number | string;
  }>(
    `
      SELECT
        id,
        idempotency_key,
        buyer,
        delivery_address,
        items,
        notes,
        inventory_reservation_id,
        payment_authorization_id,
        shipping_fee,
        subtotal,
        total,
        status,
        placed_at,
        placed_at_unix
      FROM ${orderManagementTableName("orders")}
      WHERE idempotency_key = $1
      LIMIT 1
    `,
    [idempotencyKey],
  );

  return rows[0] ? mapStoredOrder(rows[0]) : null;
};

const getExistingInventoryReservation = async (idempotencyKey: string) => {
  const { rows } = await getOrderManagementPool().query<{
    buyer_sub: string;
    created_at: Date | string;
    created_at_unix: number | string;
    id: string;
    idempotency_key: string;
    items: unknown;
    release_reason: string | null;
    released_at: Date | string | null;
    status: "released" | "reserved";
  }>(
    `
      SELECT
        id,
        idempotency_key,
        buyer_sub,
        items,
        created_at,
        created_at_unix,
        released_at,
        release_reason,
        status
      FROM ${orderManagementTableName("inventory_reservations")}
      WHERE idempotency_key = $1
      LIMIT 1
    `,
    [idempotencyKey],
  );

  return rows[0] ? mapStoredInventoryReservation(rows[0]) : null;
};

const getExistingPaymentAuthorization = async (idempotencyKey: string) => {
  const { rows } = await getOrderManagementPool().query<{
    amount: number | string;
    authorized_at: Date | string;
    authorized_at_unix: number | string;
    buyer: unknown;
    currency: "IDR";
    id: string;
    idempotency_key: string;
    status: "authorized" | "voided";
    void_reason: string | null;
    voided_at: Date | string | null;
  }>(
    `
      SELECT
        id,
        idempotency_key,
        amount,
        buyer,
        currency,
        authorized_at,
        authorized_at_unix,
        status,
        void_reason,
        voided_at
      FROM ${orderManagementTableName("payment_authorizations")}
      WHERE idempotency_key = $1
      LIMIT 1
    `,
    [idempotencyKey],
  );

  return rows[0] ? mapStoredPaymentAuthorization(rows[0]) : null;
};

const ensureOrderManagementReady = async () => {
  await runOrderManagementMigrations();
};

export const createOrder = async (
  input: CreateOrderInput,
): Promise<StoredOrder> => {
  await ensureOrderManagementReady();

  const existingOrder = await getExistingOrder(input.idempotencyKey);

  if (existingOrder) {
    return existingOrder;
  }

  const placedAt = new Date();
  const order: StoredOrder = {
    ...input,
    id: `ORD-${placedAt.getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`,
    placedAt: placedAt.toISOString(),
    placedAtUnix: Math.floor(placedAt.getTime() / 1000),
    status: "paid",
  };

  await getOrderManagementPool().query(
    `
      INSERT INTO ${orderManagementTableName("orders")} (
        id,
        idempotency_key,
        buyer_sub,
        buyer,
        delivery_address,
        items,
        notes,
        inventory_reservation_id,
        payment_authorization_id,
        shipping_fee,
        subtotal,
        total,
        status,
        placed_at,
        placed_at_unix
      ) VALUES (
        $1, $2, $3, $4::jsonb, $5, $6::jsonb, $7, $8, $9, $10, $11, $12, $13, $14, $15
      )
      ON CONFLICT (idempotency_key) DO NOTHING
    `,
    [
      order.id,
      order.idempotencyKey,
      order.buyer.sub,
      JSON.stringify(order.buyer),
      order.deliveryAddress,
      JSON.stringify(order.items),
      order.notes ?? null,
      order.inventoryReservationId ?? null,
      order.paymentAuthorizationId ?? null,
      order.shippingFee,
      order.subtotal,
      order.total,
      order.status,
      order.placedAt,
      order.placedAtUnix,
    ],
  );

  return (await getExistingOrder(input.idempotencyKey)) ?? order;
};

export const listOrdersForUser = async (buyerSub: string, limit = 5) => {
  await ensureOrderManagementReady();

  const { rows } = await getOrderManagementPool().query<{
    buyer: unknown;
    delivery_address: string;
    id: string;
    idempotency_key: string;
    inventory_reservation_id: string | null;
    items: unknown;
    notes: string | null;
    payment_authorization_id: string | null;
    placed_at: Date | string;
    placed_at_unix: number | string;
    shipping_fee: number | string;
    status: "paid";
    subtotal: number | string;
    total: number | string;
  }>(
    `
      SELECT
        id,
        idempotency_key,
        buyer,
        delivery_address,
        items,
        notes,
        inventory_reservation_id,
        payment_authorization_id,
        shipping_fee,
        subtotal,
        total,
        status,
        placed_at,
        placed_at_unix
      FROM ${orderManagementTableName("orders")}
      WHERE buyer_sub = $1
      ORDER BY placed_at_unix DESC
      LIMIT $2
    `,
    [buyerSub, limit],
  );

  return rows.map(mapStoredOrder);
};

export const reserveOrderInventory = async (
  input: ReserveOrderInventoryInput,
): Promise<StoredInventoryReservation> => {
  await ensureOrderManagementReady();

  const existingReservation = await getExistingInventoryReservation(
    input.idempotencyKey,
  );

  if (existingReservation) {
    return existingReservation;
  }

  const createdAt = new Date();
  const reservation: StoredInventoryReservation = {
    ...input,
    createdAt: createdAt.toISOString(),
    createdAtUnix: Math.floor(createdAt.getTime() / 1000),
    id: `INV-${randomUUID().slice(0, 8).toUpperCase()}`,
    status: "reserved",
  };

  await getOrderManagementPool().query(
    `
      INSERT INTO ${orderManagementTableName("inventory_reservations")} (
        id,
        idempotency_key,
        buyer_sub,
        items,
        created_at,
        created_at_unix,
        released_at,
        release_reason,
        status
      ) VALUES (
        $1, $2, $3, $4::jsonb, $5, $6, NULL, NULL, $7
      )
      ON CONFLICT (idempotency_key) DO NOTHING
    `,
    [
      reservation.id,
      reservation.idempotencyKey,
      reservation.buyerSub,
      JSON.stringify(reservation.items),
      reservation.createdAt,
      reservation.createdAtUnix,
      reservation.status,
    ],
  );

  return (await getExistingInventoryReservation(input.idempotencyKey)) ?? reservation;
};

export const releaseOrderInventoryReservation = async (
  idempotencyKey: string,
  releaseReason: string,
) => {
  await ensureOrderManagementReady();

  const reservation = await getExistingInventoryReservation(idempotencyKey);

  if (!reservation || reservation.status === "released") {
    return reservation;
  }

  const { rows } = await getOrderManagementPool().query<{
    buyer_sub: string;
    created_at: Date | string;
    created_at_unix: number | string;
    id: string;
    idempotency_key: string;
    items: unknown;
    release_reason: string | null;
    released_at: Date | string | null;
    status: "released" | "reserved";
  }>(
    `
      UPDATE ${orderManagementTableName("inventory_reservations")}
      SET
        release_reason = $2,
        released_at = $3,
        status = 'released'
      WHERE idempotency_key = $1
      RETURNING
        id,
        idempotency_key,
        buyer_sub,
        items,
        created_at,
        created_at_unix,
        released_at,
        release_reason,
        status
    `,
    [idempotencyKey, releaseReason, new Date().toISOString()],
  );

  return rows[0] ? mapStoredInventoryReservation(rows[0]) : null;
};

export const authorizeOrderPayment = async (
  input: AuthorizeOrderPaymentInput,
): Promise<StoredPaymentAuthorization> => {
  await ensureOrderManagementReady();

  const existingAuthorization = await getExistingPaymentAuthorization(
    input.idempotencyKey,
  );

  if (existingAuthorization) {
    return existingAuthorization;
  }

  const authorizedAt = new Date();
  const authorization: StoredPaymentAuthorization = {
    ...input,
    authorizedAt: authorizedAt.toISOString(),
    authorizedAtUnix: Math.floor(authorizedAt.getTime() / 1000),
    id: `PAY-${randomUUID().slice(0, 8).toUpperCase()}`,
    status: "authorized",
  };

  await getOrderManagementPool().query(
    `
      INSERT INTO ${orderManagementTableName("payment_authorizations")} (
        id,
        idempotency_key,
        amount,
        buyer,
        currency,
        authorized_at,
        authorized_at_unix,
        status,
        void_reason,
        voided_at
      ) VALUES (
        $1, $2, $3, $4::jsonb, $5, $6, $7, $8, NULL, NULL
      )
      ON CONFLICT (idempotency_key) DO NOTHING
    `,
    [
      authorization.id,
      authorization.idempotencyKey,
      authorization.amount,
      JSON.stringify(authorization.buyer),
      authorization.currency,
      authorization.authorizedAt,
      authorization.authorizedAtUnix,
      authorization.status,
    ],
  );

  return (
    (await getExistingPaymentAuthorization(input.idempotencyKey)) ?? authorization
  );
};

export const voidOrderPaymentAuthorization = async (
  idempotencyKey: string,
  voidReason: string,
) => {
  await ensureOrderManagementReady();

  const authorization = await getExistingPaymentAuthorization(idempotencyKey);

  if (!authorization || authorization.status === "voided") {
    return authorization;
  }

  const { rows } = await getOrderManagementPool().query<{
    amount: number | string;
    authorized_at: Date | string;
    authorized_at_unix: number | string;
    buyer: unknown;
    currency: "IDR";
    id: string;
    idempotency_key: string;
    status: "authorized" | "voided";
    void_reason: string | null;
    voided_at: Date | string | null;
  }>(
    `
      UPDATE ${orderManagementTableName("payment_authorizations")}
      SET
        status = 'voided',
        void_reason = $2,
        voided_at = $3
      WHERE idempotency_key = $1
      RETURNING
        id,
        idempotency_key,
        amount,
        buyer,
        currency,
        authorized_at,
        authorized_at_unix,
        status,
        void_reason,
        voided_at
    `,
    [idempotencyKey, voidReason, new Date().toISOString()],
  );

  return rows[0] ? mapStoredPaymentAuthorization(rows[0]) : null;
};

export const checkOrderManagementHealth = async () => {
  await ensureOrderManagementReady();
  await getOrderManagementPool().query("SELECT 1");
};

export { closeOrderManagementPool };
