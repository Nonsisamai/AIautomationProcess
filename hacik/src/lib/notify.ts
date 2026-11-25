import "server-only";
import { sql } from "./db";
import { sendEmail } from "./email";
import { config } from "./config";

/**
 * Upozornenie v aplikácii + e-mail (ak je nastavený).
 * E-maily neobsahujú citlivý obsah zmluvy – len oznam a odkaz do aplikácie.
 */
export async function notify(userId: string, title: string, link: string, body?: string) {
  try {
    const [u] = await sql<{ email: string }[]>`
      WITH ins AS (
        INSERT INTO notifications (user_id, title, body, link) VALUES (${userId}, ${title}, ${body ?? null}, ${link})
      )
      SELECT email FROM users WHERE id = ${userId}`;
    if (u) await sendEmail(u.email, title, `${body ? body + "\n\n" : ""}Otvoriť: ${config.appUrl}${link}`);
  } catch (e) {
    console.error("notify failed", e);
  }
}

/** Upozorní všetkých schválených advokátov, ktorí posudzujú právo danej krajiny. */
export async function notifyLawyers(jurisdiction: string, title: string, link: string, body?: string) {
  const lawyers = await sql<{ user_id: string }[]>`
    SELECT user_id FROM lawyer_profiles
    WHERE status = 'approved' AND (${jurisdiction} = ANY(jurisdictions) OR ${jurisdiction} = 'OTHER')`;
  await Promise.all(lawyers.map((l) => notify(l.user_id, title, link, body)));
}
