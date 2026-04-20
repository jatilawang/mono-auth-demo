import { closeMerchantOpsPool } from "./db.ts";
import { runMerchantOpsMigrations } from "./migrations.ts";

await runMerchantOpsMigrations();
await closeMerchantOpsPool();
