import "server-only";
import { sql } from "./db";

/**
 * Jednoduchý limit počtu pokusov v pevnom časovom okne (uložený v databáze, funguje naprieč serverless inštanciami).
 * Vráti true, ak je pokus ešte povolený.
 */
export async function allow(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const windowStart = Math.floor(Date.now() / 1000 / windowSeconds) * windowSeconds;
  const [row] = await sql<{ count: number }[]>`
    INSERT INTO rate_limits (key, window_start, count) VALUES (${key}, to_timestamp(${windowStart}), 1)
    ON CONFLICT (key, window_start) DO UPDATE SET count = rate_limits.count + 1
    RETURNING count`;
  return row.count <= limit;
}
