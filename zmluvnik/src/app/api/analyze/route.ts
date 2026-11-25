import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { analyzeContract, AnalysisError, type AnalysisInput } from "@/lib/ai";
import { config, JURISDICTIONS, USER_ROLES } from "@/lib/config";
import { sha256Hex } from "@/lib/util";

export const runtime = "nodejs";
export const maxDuration = 300;

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return fail("Prihláste sa.", 401);
  if (user.role !== "client") return fail("Kontrolu zmluvy môže spustiť len klientsky účet.", 403);

  const [{ count }] = await sql<{ count: number }[]>`
    SELECT count(*)::int AS count FROM checks WHERE user_id = ${user.id} AND created_at > now() - interval '1 day'`;
  if (count >= config.freeChecksPerDay) {
    return fail(`Dosiahli ste denný limit ${config.freeChecksPerDay} bezplatných kontrol. Skúste to zajtra.`, 429);
  }

  const form = await req.formData();
  if (!form.get("consent")) return fail("Potrebujeme váš súhlas so spracovaním dokumentu.");
  const jurisdiction = String(form.get("jurisdiction") ?? "SK");
  const userRole = String(form.get("user_role") ?? "other");
  const situation = String(form.get("situation") ?? "").slice(0, 1000);
  let title = String(form.get("title") ?? "").trim().slice(0, 120);
  if (!(jurisdiction in JURISDICTIONS) || !(userRole in USER_ROLES)) return fail("Neplatné údaje formulára.");

  const file = form.get("file");
  const pasted = String(form.get("text") ?? "").trim();

  let input: AnalysisInput;
  let bytes: Buffer | null = null;
  let fileName: string | null = null;
  let fileMime: string | null = null;

  if (file instanceof File && file.size > 0) {
    if (file.size > config.maxUploadBytes) return fail("Súbor je príliš veľký (max. 4 MB).");
    bytes = Buffer.from(await file.arrayBuffer());
    fileName = file.name.slice(0, 200);
    fileMime = file.type;
    const isPdf = file.type === "application/pdf" || bytes.subarray(0, 5).toString() === "%PDF-";
    if (isPdf) {
      input = { kind: "pdf", base64: bytes.toString("base64") };
      fileMime = "application/pdf";
    } else if ((IMAGE_TYPES as readonly string[]).includes(file.type)) {
      input = { kind: "image", base64: bytes.toString("base64"), mediaType: file.type as (typeof IMAGE_TYPES)[number] };
    } else {
      return fail("Podporované sú súbory PDF, JPG, PNG alebo WEBP. Text zmluvy môžete aj vložiť.");
    }
  } else if (pasted.length >= 200) {
    input = { kind: "text", text: pasted.slice(0, 200_000) };
  } else {
    return fail("Nahrajte súbor alebo vložte text zmluvy (aspoň 200 znakov).");
  }

  let report;
  try {
    report = await analyzeContract(input, { jurisdiction, userRole, situation });
  } catch (e) {
    if (e instanceof AnalysisError) return fail(e.message, 502);
    console.error(e);
    return fail("Analýza zlyhala. Skúste to znova.", 500);
  }

  if (!title) title = report.contract_type || fileName || "Zmluva";
  const docHash = sha256Hex(bytes ?? pasted);

  const [row] = await sql<{ id: string }[]>`
    INSERT INTO checks (user_id, title, jurisdiction, user_role, situation, source_kind, file_name, file_mime,
                        file_data, text_content, doc_sha256, report, traffic_light, lawyer_need)
    VALUES (${user.id}, ${title}, ${jurisdiction}, ${userRole}, ${situation || null}, ${input.kind}, ${fileName}, ${fileMime},
            ${bytes}, ${input.kind === "text" ? pasted : null}, ${docHash}, ${sql.json(report)},
            ${report.traffic_light}, ${report.lawyer_recommendation.level})
    RETURNING id`;
  return NextResponse.json({ id: row.id });
}
