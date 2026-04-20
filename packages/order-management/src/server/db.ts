import { Pool } from "pg";

import { orderManagementPgConfig } from "./config.ts";

let orderManagementPool: Pool | null = null;

export const quoteIdentifier = (value: string) => `"${value}"`;

export const orderManagementSchemaName = quoteIdentifier(
  orderManagementPgConfig.schema,
);

export const orderManagementTableName = (tableName: string) =>
  `${orderManagementSchemaName}.${quoteIdentifier(tableName)}`;

export const getOrderManagementPool = () => {
  if (!orderManagementPool) {
    orderManagementPool = new Pool({
      database: orderManagementPgConfig.database,
      host: orderManagementPgConfig.host,
      password: orderManagementPgConfig.password,
      port: orderManagementPgConfig.port,
      ssl:
        orderManagementPgConfig.sslMode === "require"
          ? { rejectUnauthorized: false }
          : undefined,
      user: orderManagementPgConfig.user,
    });
  }

  return orderManagementPool;
};

export const closeOrderManagementPool = async () => {
  if (!orderManagementPool) {
    return;
  }

  await orderManagementPool.end();
  orderManagementPool = null;
};
