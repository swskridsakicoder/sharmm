import { applyMigrations, getDb, resetDb } from "../src/lib/db";

await resetDb();
await applyMigrations();
console.log("База сброшена и схема применена.");
await (await getDb()).close();
