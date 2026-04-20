import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  closeOrderManagementPool,
  getOrderManagementPool,
  quoteIdentifier,
} from "./db.ts";
import { orderManagementPgConfig } from "./config.ts";

let migrationsPromise: Promise<void> | null = null;

const migrationsTableName = `${quoteIdentifier(
  orderManagementPgConfig.schema,
)}.${quoteIdentifier("schema_migrations")}`;

const getMigrationsDir = () =>
  path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "..",
    "migrations",
  );

const getMigrationLockKey = () =>
  `order-management:${orderManagementPgConfig.database}:${orderManagementPgConfig.schema}`;

export const runOrderManagementMigrations = async () => {
  if (!migrationsPromise) {
    const pool = getOrderManagementPool();
    migrationsPromise = (async () => {
      const client = await pool.connect();

      try {
        await client.query("SELECT pg_advisory_lock(hashtext($1))", [
          getMigrationLockKey(),
        ]);
        await client.query(
          `CREATE SCHEMA IF NOT EXISTS ${quoteIdentifier(orderManagementPgConfig.schema)}`,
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

          const sql = await readFile(
            path.join(getMigrationsDir(), entry.name),
            "utf8",
          );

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

export const resetOrderManagementMigrations = async () => {
  migrationsPromise = null;
  await closeOrderManagementPool();
};
