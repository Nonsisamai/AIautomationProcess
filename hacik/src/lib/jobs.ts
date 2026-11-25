import "server-only";
import { sql, audit } from "./db";
import { decrypt, decryptText, encryptJson } from "./crypto";
import { analyzeContract, AnalysisError, RetryableAnalysisError, type Analysis, type AnalysisInput } from "./ai";
import { notify } from "./notify";

const MAX_ATTEMPTS = 3;

function riskSummary(a: Analysis) {
  const count = (s: string) => a.risks.filter((r) => r.severity === s).length;
  return {
    critical: count("critical"),
    high: count("high"),
    medium: count("medium"),
    low: count("low"),
    cross_border: a.cross_border_notes.length > 0,
    specialization: a.lawyer_recommendation.suggested_specialization,
  };
}

/**
 * Spracuje jednu kontrolu zmluvy. Bezpečné pri súbežnom volaní – úlohu si "zamkne" len jeden proces.
 * Pri dočasnej chybe (preťaženie AI) sa úloha vráti do fronty s odstupom a skúsi sa znova.
 */
export async function processCheck(checkId: string) {
  const [job] = await sql<{ id: string; user_id: string; jurisdiction: string; user_role: string; situation_enc: Buffer | null; attempts: number }[]>`
    UPDATE checks SET status = 'processing', locked_until = now() + interval '6 minutes', attempts = attempts + 1
    WHERE id = ${checkId}
      AND ((status = 'queued' AND (next_attempt_at IS NULL OR next_attempt_at <= now()))
           OR (status = 'processing' AND locked_until < now()))
    RETURNING id, user_id, jurisdiction, user_role, situation_enc, attempts`;
  if (!job) return;

  try {
    const [doc] = await sql<{ mime: string; data_enc: Buffer }[]>`SELECT mime, data_enc FROM documents WHERE check_id = ${checkId}`;
    if (!doc) throw new AnalysisError("Dokument už nie je k dispozícii.");
    const bytes = decrypt(doc.data_enc);
    const input: AnalysisInput = doc.mime === "application/pdf" ? { kind: "pdf", data: bytes } : { kind: "text", text: bytes.toString("utf8") };

    const result = await analyzeContract(input, {
      jurisdiction: job.jurisdiction,
      userRole: job.user_role,
      situation: decryptText(job.situation_enc),
    });
    const a = result.analysis;
    await sql`
      UPDATE checks SET status = 'done', report_enc = ${encryptJson(a)}, contract_type = ${a.contract_type.slice(0, 200)},
        title = CASE WHEN title_auto AND ${a.is_contract} THEN ${a.contract_type.slice(0, 120)} ELSE title END, title_auto = false,
        traffic_light = ${a.is_contract ? a.traffic_light : null}, lawyer_need = ${a.lawyer_recommendation.level},
        risk_summary = ${sql.json(riskSummary(a))}, model = ${result.model}, input_tokens = ${result.inputTokens},
        output_tokens = ${result.outputTokens}, completed_at = now(), locked_until = NULL, error = NULL
      WHERE id = ${checkId}`;
    await notify(job.user_id, "Analýza zmluvy je hotová", `/kontrola/${checkId}`);
  } catch (e) {
    if (e instanceof RetryableAnalysisError && job.attempts < MAX_ATTEMPTS) {
      const delaySeconds = 30 * 2 ** (job.attempts - 1); // 30 s, 60 s
      await sql`UPDATE checks SET status = 'queued', locked_until = NULL, error = ${e.message},
                next_attempt_at = now() + make_interval(secs => ${delaySeconds}) WHERE id = ${checkId}`;
      return;
    }
    const message =
      e instanceof AnalysisError
        ? e.message
        : "Analýzu sa nepodarilo dokončiť. Skúste to prosím o chvíľu znova – denný limit sa vám za neúspešnú kontrolu nezapočíta.";
    if (!(e instanceof AnalysisError)) console.error("processCheck failed", checkId, e);
    await sql`UPDATE checks SET status = 'failed', locked_until = NULL, error = ${message} WHERE id = ${checkId}`;
    await audit(null, "check.failed", checkId, { reason: e instanceof Error ? e.message : String(e) });
    await notify(job.user_id, "Analýza zmluvy sa nepodarila", `/kontrola/${checkId}`);
  }
}
