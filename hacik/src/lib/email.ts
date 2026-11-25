import "server-only";
import { config, features } from "./config";

/** Odoslanie e-mailu cez Resend (https://resend.com). Ak nie je nastavený, e-mail sa len zapíše do logu. */
export async function sendEmail(to: string, subject: string, text: string): Promise<boolean> {
  if (!features.email()) {
    console.info(`[email:vypnutý] ${to} | ${subject}`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [to],
        subject,
        text: `${text}\n\n—\n${config.appName} · ${config.appUrl}\nTento e-mail bol odoslaný automaticky. Nastavenia upozornení nájdete v aplikácii.`,
      }),
    });
    if (!res.ok) console.error("Resend error", res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error("Resend failed", e);
    return false;
  }
}
