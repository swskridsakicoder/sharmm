import { applyMigrations, getDb } from "../src/lib/db";

await applyMigrations();
console.log("Схема применена.");
await (await getDb()).close();
