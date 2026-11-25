import { getUser } from "@/lib/auth";
import { sql, audit } from "@/lib/db";
import { decrypt } from "@/lib/crypto";
import { isUuid } from "@/lib/util";

export const runtime = "nodejs";

/** Stiahnutie dokumentu: len vlastník alebo advokát, ktorému klient zmluvu sprístupnil (po úhrade). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  const { id } = await params;
  if (!user || !isUuid(id)) return new Response("Nenájdené", { status: 404 });
  const [doc] = await sql<{ data_enc: Buffer; mime: string; file_name: string | null; title: string; owner: boolean }[]>`
    SELECT d.data_enc, d.mime, d.file_name, c.title, (c.user_id = ${user.id}) AS owner
    FROM documents d JOIN checks c ON c.id = d.check_id
    LEFT JOIN review_requests rr ON rr.check_id = c.id
    WHERE d.check_id = ${id} AND (
      c.user_id = ${user.id}
      OR (rr.lawyer_id = ${user.id} AND rr.status IN ('in_progress','delivered'))
    )`;
  if (!doc) return new Response("Dokument neexistuje alebo k nemu nemáte prístup.", { status: 404 });
  if (!doc.owner) await audit(user.id, "document.download", id);
  const ext = doc.mime === "application/pdf" ? "pdf" : "txt";
  const name = encodeURIComponent(`${doc.title.replace(/[^\p{L}\p{N} _-]/gu, "").slice(0, 60) || "zmluva"}.${ext}`);
  return new Response(new Uint8Array(decrypt(doc.data_enc)), {
    headers: {
      "Content-Type": doc.mime === "application/pdf" ? "application/pdf" : "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename*=UTF-8''${name}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
