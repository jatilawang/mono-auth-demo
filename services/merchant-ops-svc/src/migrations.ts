import { readdir, readFile } from "node:fs/promises";

import { merchantOpsServiceConfig } from "./config.ts";
import {
  closeMerchantOpsPool,
  getMerchantOpsPool,
  quoteIdentifier,
} from "./db.ts";

let migrationsPromise: Promise<void> | null = null;

const migrationsTableName = `${quoteIdentifier(
  merchantOpsServiceConfig.pg.schema,
)}.${quoteIdentifier("schema_migrations")}`;

const getMigrationsDir = () => new URL("../migrations/", import.meta.url);

const getMigrationLockKey = () =>
  `merchant-ops:${merchantOpsServiceConfig.pg.database}:${merchantOpsServiceConfig.pg.schema}`;

export const runMerchantOpsMigrations = async () => {
  if (!migrationsPromise) {
    const pool = getMerchantOpsPool();
    migrationsPromise = (async () => {
      const client = await pool.connect();

      try {
        await client.query("SELECT pg_advisory_lock(hashtext($1))", [
          getMigrationLockKey(),
        ]);
        await client.query(
          `CREATE SCHEMA IF NOT EXISTS ${quoteIdentifier(merchantOpsServiceConfig.pg.schema)}`,
        );
        await client.query(`
          CREATE TABLE IF NOT EXISTS ${migrationsTableName} (
            version TEXT PRIMARY KEY,
            applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
          )
        `);

        const migrationEntries = (await readdir(getMigrationsDir(), {
          withFileTypes: true,
        }))
          .filter((entry) => entry.isFile() && entry.name.endsWith(".sql"))
          .sort((left, right) => left.name.localeCompare(right.name));

        for (const entry of migrationEntries) {
          const version = entry.name;
          const { rowCount } = await client.query(
            `SELECT 1 FROM ${migrationsTableName} WHERE version = $1 LIMIT 1`,
            [version],
          );

          if (rowCount && rowCount > 0) {
            continue;
          }

          const sql = await readFile(new URL(entry.name, getMigrationsDir()), "utf8");

          await client.query("BEGIN");
          try {
            await client.query(sql);
            await client.query(
              `INSERT INTO ${migrationsTableName} (version) VALUES ($1)`,
              [version],
            );
            await client.query("COMMIT");
          } catch (error) {
            await client.query("ROLLBACK");
            throw error;
          }
        }
      } finally {
        await client.query("SELECT pg_advisory_unlock(hashtext($1))", [
          getMigrationLockKey(),
        ]).catch(() => undefined);
        client.release();
      }
    })().catch((error) => {
      migrationsPromise = null;
      throw error;
    });
  }

  await migrationsPromise;
};

export const resetMerchantOpsMigrations = async () => {
  migrationsPromise = null;
  await closeMerchantOpsPool();
};
