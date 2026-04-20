import { closeAuthPool } from "./db.ts";
import { runAuthMigrations } from "./migrations.ts";

await runAuthMigrations();
await closeAuthPool();
