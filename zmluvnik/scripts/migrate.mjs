import { readFileSync } from "node:fs";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Chýba DATABASE_URL");
  process.exit(1);
}
const sql = postgres(url, { max: 1 });
const schema = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");
await sql.unsafe(schema);
console.log("Schéma databázy je pripravená.");
await sql.end();
