import { Pool } from "pg";

import { merchantOpsServiceConfig } from "./config.ts";

let merchantOpsPool: Pool | null = null;

export const quoteIdentifier = (value: string) => `"${value}"`;

export const merchantOpsSchemaName = quoteIdentifier(
  merchantOpsServiceConfig.pg.schema,
);

export const merchantOpsTableName = (tableName: string) =>
  `${merchantOpsSchemaName}.${quoteIdentifier(tableName)}`;

export const getMerchantOpsPool = () => {
  if (!merchantOpsPool) {
    merchantOpsPool = new Pool({
      database: merchantOpsServiceConfig.pg.database,
      host: merchantOpsServiceConfig.pg.host,
      password: merchantOpsServiceConfig.pg.password,
      port: merchantOpsServiceConfig.pg.port,
      ssl:
        merchantOpsServiceConfig.pg.sslMode === "require"
          ? { rejectUnauthorized: false }
          : undefined,
      user: merchantOpsServiceConfig.pg.user,
    });
  }

  return merchantOpsPool;
};

export const closeMerchantOpsPool = async () => {
  if (!merchantOpsPool) {
    return;
  }

  await merchantOpsPool.end();
  merchantOpsPool = null;
};
