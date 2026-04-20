export type OrderBuyer = {
  email?: string;
  name: string;
  sub: string;
};

export type StoredOrderItem = {
  productId: string;
  productName: string;
  quantity: number;
  slug: string;
  unitPrice: number;
};

export type CreateOrderInput = {
  buyer: OrderBuyer;
  deliveryAddress: string;
  idempotencyKey: string;
  inventoryReservationId?: string;
  items: StoredOrderItem[];
  notes?: string;
  paymentAuthorizationId?: string;
  shippingFee: number;
  subtotal: number;
  total: number;
};

export type StoredOrder = Omit<CreateOrderInput, "idempotencyKey"> & {
  id: string;
  idempotencyKey: string;
  placedAt: string;
  placedAtUnix: number;
  status: "paid";
};

export type ReserveOrderInventoryInput = {
  buyerSub: string;
  idempotencyKey: string;
  items: StoredOrderItem[];
};

export type StoredInventoryReservation = ReserveOrderInventoryInput & {
  createdAt: string;
  createdAtUnix: number;
  id: string;
  releaseReason?: string;
  releasedAt?: string;
  status: "released" | "reserved";
};

export type AuthorizeOrderPaymentInput = {
  amount: number;
  buyer: OrderBuyer;
  currency: "IDR";
  idempotencyKey: string;
};

export type StoredPaymentAuthorization = AuthorizeOrderPaymentInput & {
  authorizedAt: string;
  authorizedAtUnix: number;
  id: string;
  status: "authorized" | "voided";
  voidReason?: string;
  voidedAt?: string;
};
