import { getUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { isUuid } from "@/lib/util";

export const runtime = "nodejs";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  const { id } = await params;
  if (!user || !isUuid(id)) return new Response("Nenájdené", { status: 404 });
  const [doc] = await sql<{ file_data: Buffer | null; file_mime: string | null; file_name: string | null; text_content: string | null }[]>`
    SELECT c.file_data, c.file_mime, c.file_name, c.text_content
    FROM checks c LEFT JOIN review_requests rr ON rr.check_id = c.id
    WHERE c.id = ${id} AND (
      c.user_id = ${user.id}
      OR (rr.lawyer_id = ${user.id} AND rr.status IN ('in_progress','delivered'))
    )`;
  if (!doc) return new Response("Nenájdené", { status: 404 });
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  if (doc.file_data) {
    const name = encodeURIComponent(doc.file_name ?? "zmluva");
    return new Response(new Uint8Array(doc.file_data), {
      headers: { ...headers, "Content-Type": doc.file_mime ?? "application/octet-stream", "Content-Disposition": `attachment; filename*=UTF-8''${name}` },
    });
  }
  if (doc.text_content) {
    return new Response(doc.text_content, { headers: { ...headers, "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": "attachment; filename=zmluva.txt" } });
  }
  return new Response("Dokument bol vymazaný", { status: 410 });
}
