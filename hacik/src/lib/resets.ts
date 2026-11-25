import "server-only";
import { sql } from "./db";
import { randomToken, sha256Hex } from "./crypto";
import { config } from "./config";

/** Vytvorí jednorazový odkaz na obnovu hesla (platný 1 hodinu). Nie je to server action – volá sa len zo servera. */
export async function createResetLink(userId: string): Promise<string> {
  const token = randomToken();
  await sql`INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (${sha256Hex(token)}, ${userId}, now() + interval '1 hour')`;
  return `${config.appUrl}/obnova-hesla?t=${token}`;
}
