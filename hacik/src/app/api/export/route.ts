import { getUser } from "@/lib/auth";
import { sql, audit } from "@/lib/db";
import { decryptJson, decryptText } from "@/lib/crypto";

export const runtime = "nodejs";

/** Export osobných údajov používateľa (právo na prenosnosť podľa GDPR). */
export async function GET() {
  const user = await getUser();
  if (!user) return new Response("Prihláste sa", { status: 401 });
  const checks = await sql`
    SELECT id, title, jurisdiction, user_role, situation_enc, source_kind, doc_sha256, status, report_enc, created_at, completed_at
    FROM checks WHERE user_id = ${user.id} ORDER BY created_at`;
  const requests = await sql`
    SELECT rr.id, rr.check_id, rr.status, rr.note, rr.platform_fee_cents, rr.paid_at, rr.created_at,
           o.verdict, o.body_enc AS opinion_enc, cert.code AS certificate_code
    FROM review_requests rr LEFT JOIN opinions o ON o.request_id = rr.id LEFT JOIN certificates cert ON cert.request_id = rr.id
    WHERE rr.client_id = ${user.id} OR rr.lawyer_id = ${user.id}`;
  const messages = await sql`SELECT request_id, body_enc, created_at FROM messages WHERE sender_id = ${user.id} ORDER BY created_at`;
  const data = {
    exported_at: new Date().toISOString(),
    account: { id: user.id, email: user.email, name: user.name, role: user.role },
    checks: checks.map((c) => ({ ...c, situation: decryptText(c.situation_enc), situation_enc: undefined, report: decryptJson(c.report_enc), report_enc: undefined })),
    review_requests: requests.map((r) => ({ ...r, opinion: decryptText(r.opinion_enc), opinion_enc: undefined })),
    messages_sent: messages.map((m) => ({ request_id: m.request_id, created_at: m.created_at, body: decryptText(m.body_enc) })),
  };
  await audit(user.id, "account.export");
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="hacik-moje-udaje.json"', "Cache-Control": "no-store" },
  });
}
