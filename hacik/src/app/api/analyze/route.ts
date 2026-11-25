import { NextResponse, after } from "next/server";
import { getUser } from "@/lib/auth";
import { sql, audit } from "@/lib/db";
import { encrypt, encryptText, sha256Hex } from "@/lib/crypto";
import { processCheck } from "@/lib/jobs";
import { allow } from "@/lib/ratelimit";
import { config, features, JURISDICTIONS, USER_ROLES } from "@/lib/config";
import { sameOrigin } from "@/lib/util";

export const runtime = "nodejs";
export const maxDuration = 300;

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Neplatná požiadavka.", 403);
  if (!features.ai()) return fail("AI analýza ešte nie je zapnutá (chýba API kľúč).", 503);
  const user = await getUser();
  if (!user) return fail("Prihláste sa, prosím.", 401);
  if (user.role !== "client") return fail("Kontrolu zmluvy môže spustiť len účet klienta.", 403);

  if (!(await allow(`analyze:${user.id}:min`, 3, 60))) return fail("Príliš veľa pokusov naraz. Skúste to o minútu.", 429);

  const [{ mine, all }] = await sql<{ mine: number; all: number }[]>`
    SELECT count(*) FILTER (WHERE user_id = ${user.id} AND created_at > now() - interval '24 hours' AND status <> 'failed')::int AS mine,
           count(*) FILTER (WHERE created_at >= date_trunc('day', now()))::int AS all
    FROM checks WHERE created_at > now() - interval '24 hours'`;
  if (mine >= config.freeChecksPerDay) {
    return fail(`Dosiahli ste limit ${config.freeChecksPerDay} bezplatných kontrol za 24 hodín. Skúste to prosím zajtra.`, 429);
  }
  if (all >= config.globalChecksPerDay) {
    return fail("Dnes sme dosiahli kapacitu bezplatných kontrol. Skúste to prosím zajtra – ďakujeme za pochopenie.", 503);
  }

  const form = await req.formData();
  if (!form.get("consent")) return fail("Potrebujeme váš súhlas so spracovaním dokumentu.");
  const jurisdiction = String(form.get("jurisdiction") ?? "SK");
  const userRole = String(form.get("user_role") ?? "other");
  const situation = String(form.get("situation") ?? "").trim().slice(0, 1000);
  let title = String(form.get("title") ?? "").trim().slice(0, 120);
  const sourceKind = String(form.get("source_kind") ?? "pdf");
  const pageCount = Math.min(Number(form.get("page_count") ?? 0) || 0, 500);
  if (!(jurisdiction in JURISDICTIONS) || !(userRole in USER_ROLES) || !["pdf", "photos", "text"].includes(sourceKind)) {
    return fail("Neplatné údaje formulára.");
  }

  let bytes: Buffer;
  let mime: string;
  let fileName: string | null = null;
  if (sourceKind === "text") {
    const text = String(form.get("text") ?? "").trim();
    if (text.length < 200) return fail("Vložte celý text zmluvy (aspoň 200 znakov).");
    if (text.length > 200_000) return fail("Text je príliš dlhý (max. 200 000 znakov).");
    bytes = Buffer.from(text, "utf8");
    mime = "text/plain";
  } else {
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return fail("Nahrajte zmluvu ako PDF alebo ju odfoťte.");
    if (file.size > config.maxUploadBytes) return fail("Súbor je väčší ako 4 MB. Odfoťte zmluvu priamo v aplikácii alebo vložte jej text.");
    bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.subarray(0, 5).toString("latin1") !== "%PDF-") return fail("Súbor nie je PDF. Fotky nahrajte cez možnosť „Odfotiť zmluvu“.");
    mime = "application/pdf";
    fileName = file.name.slice(0, 200) || "zmluva.pdf";
  }

  // Bez vlastného názvu dostane zmluva názov podľa typu, ktorý rozpozná AI.
  const titleAuto = !title;
  if (!title) title = sourceKind === "pdf" && fileName ? fileName.replace(/\.pdf$/i, "").slice(0, 120) : "Nová zmluva";
  const docHash = sha256Hex(bytes);

  const [row] = await sql<{ id: string }[]>`
    INSERT INTO checks (user_id, title, title_auto, jurisdiction, user_role, situation_enc, source_kind, page_count, doc_sha256, doc_size, status)
    VALUES (${user.id}, ${title}, ${titleAuto}, ${jurisdiction}, ${userRole}, ${situation ? encryptText(situation) : null}, ${sourceKind},
            ${pageCount || null}, ${docHash}, ${bytes.length}, 'queued')
    RETURNING id`;
  await sql`INSERT INTO documents (check_id, mime, file_name, data_enc) VALUES (${row.id}, ${mime}, ${fileName}, ${encrypt(bytes)})`;
  await audit(user.id, "check.created", row.id, { source: sourceKind, size: bytes.length });

  after(() => processCheck(row.id));
  return NextResponse.json({ id: row.id });
}
