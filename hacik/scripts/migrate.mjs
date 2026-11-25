// Spúšťa SQL migrácie z db/migrations v abecednom poradí. Každá sa spustí práve raz.
// Spúšťa sa automaticky pri každom builde (npm run build). Bez DATABASE_URL sa preskočí.
import { readdirSync, readFileSync } from "node:fs";
import postgres from "postgres";

const url =
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL;

if (!url) {
  console.warn("[migrate] DATABASE_URL nie je nastavená – migrácie preskakujem (aplikácia zobrazí návod na dokončenie nastavenia).");
  process.exit(0);
}

const dir = new URL("../db/migrations/", import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const sql = postgres(url, { max: 1, onnotice: () => {}, connect_timeout: 15 });

try {
  await sql`SELECT pg_advisory_lock(727274)`;
  await sql`CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`;
  const done = new Set((await sql`SELECT version FROM schema_migrations`).map((r) => r.version));
  for (const file of files) {
    if (done.has(file)) continue;
    const body = readFileSync(new URL(file, dir), "utf8");
    await sql.begin(async (tx) => {
      await tx.unsafe(body);
      await tx`INSERT INTO schema_migrations (version) VALUES (${file})`;
    });
    console.log(`[migrate] aplikovaná ${file}`);
  }
  console.log("[migrate] databáza je aktuálna");
} catch (err) {
  console.error("[migrate] CHYBA:", err.message);
  process.exitCode = 1;
} finally {
  await sql`SELECT pg_advisory_unlock(727274)`.catch(() => {});
  await sql.end();
}
