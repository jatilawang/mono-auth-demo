import { Pool } from "pg";

import { getAuthConfig } from "./config.ts";

let authPool: Pool | null = null;

export const quoteIdentifier = (value: string) => `"${value}"`;

export const authSchemaName = quoteIdentifier(
  getAuthConfig().authSessionPg.schema,
);

export const authTableName = (tableName: string) =>
  `${authSchemaName}.${quoteIdentifier(tableName)}`;

export const getAuthPool = () => {
  if (!authPool) {
    const { authSessionPg } = getAuthConfig();
    authPool = new Pool({
      database: authSessionPg.database,
      host: authSessionPg.host,
      password: authSessionPg.password,
      port: authSessionPg.port,
      ssl:
        authSessionPg.sslMode === "require"
          ? { rejectUnauthorized: false }
          : undefined,
      user: authSessionPg.user,
    });
  }

  return authPool;
};

export const closeAuthPool = async () => {
  if (!authPool) {
    return;
  }

  await authPool.end();
  authPool = null;
};
