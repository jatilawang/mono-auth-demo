import { closeOrderManagementPool } from "./db.ts";
import { runOrderManagementMigrations } from "./migrations.ts";

await runOrderManagementMigrations();
await closeOrderManagementPool();
