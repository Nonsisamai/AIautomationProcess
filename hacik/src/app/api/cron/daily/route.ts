import { sql } from "@/lib/db";
import { config } from "@/lib/config";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Denná údržba (Vercel Cron): mazanie starých dokumentov podľa zásad uchovávania a upratovanie. */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const days = config.documentRetentionDays;
  const deleted = await sql`
    DELETE FROM documents d USING checks c
    WHERE d.check_id = c.id AND c.created_at < now() - make_interval(days => ${days})
      AND NOT EXISTS (SELECT 1 FROM review_requests rr WHERE rr.check_id = c.id AND rr.status IN ('awaiting_payment','in_progress'))
    RETURNING d.check_id`;
  if (deleted.length) {
    await sql`UPDATE checks SET document_deleted_at = now() WHERE id IN ${sql(deleted.map((r) => r.check_id as string))}`;
  }
  await sql`DELETE FROM rate_limits WHERE window_start < now() - interval '2 days'`;
  await sql`DELETE FROM password_resets WHERE expires_at < now() - interval '1 day'`;
  await sql`DELETE FROM notifications WHERE read_at IS NOT NULL AND created_at < now() - interval '180 days'`;
  await sql`DELETE FROM audit_log WHERE created_at < now() - interval '730 days'`;
  await sql`UPDATE checks SET status = 'failed', error = 'Analýza sa nedokončila. Skúste to prosím znova.', locked_until = NULL
            WHERE status IN ('queued','processing') AND created_at < now() - interval '1 hour'`;
  return Response.json({ ok: true, documentsDeleted: deleted.length });
}
