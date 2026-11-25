import Link from "next/link";
import { notFound } from "next/navigation";
import { requireApprovedLawyer } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dateSk, euro, JURISDICTIONS, USER_ROLES, VERDICTS } from "@/lib/config";
import { isUuid } from "@/lib/util";
import type { Analysis } from "@/lib/ai";
import Report from "@/components/Report";
import { submitOpinion, submitQuote } from "@/app/actions/lawyer";

type Row = {
  id: string; status: string; note: string | null; lawyer_id: string | null; created_at: Date;
  check_id: string; title: string; jurisdiction: string; user_role: string; situation: string | null; report: Analysis | null;
  source_kind: string; client_name: string; client_email: string;
};

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ chyba?: string }> }) {
  const user = await requireApprovedLawyer();
  const { id } = await params;
  const { chyba } = await searchParams;
  if (!isUuid(id)) notFound();
  const [r] = await sql<Row[]>`
    SELECT rr.id, rr.status, rr.note, rr.lawyer_id, rr.created_at,
           c.id AS check_id, c.title, c.jurisdiction, c.user_role, c.situation, c.report, c.source_kind,
           u.name AS client_name, u.email AS client_email
    FROM review_requests rr JOIN checks c ON c.id = rr.check_id JOIN users u ON u.id = rr.client_id
    JOIN lawyer_profiles lp ON lp.user_id = ${user.id}
    WHERE rr.id = ${id} AND (
      rr.lawyer_id = ${user.id}
      OR (rr.status = 'open' AND (c.jurisdiction = ANY(lp.jurisdictions) OR c.jurisdiction = 'OTHER'))
    )`;
  if (!r) notFound();
  const assigned = r.lawyer_id === user.id && (r.status === "in_progress" || r.status === "delivered");
  const [myQuote] = await sql<{ price_cents: number; delivery_days: number; message: string }[]>`
    SELECT price_cents, delivery_days, message FROM quotes WHERE request_id = ${id} AND lawyer_id = ${user.id}`;
  const [opinion] = await sql<{ verdict: string; body: string; created_at: Date }[]>`SELECT verdict, body, created_at FROM opinions WHERE request_id = ${id}`;
  const [cert] = await sql<{ code: string }[]>`SELECT code FROM certificates WHERE request_id = ${id}`;
  const rep = r.report;
  const sevCount = (s: string) => rep?.risks.filter((x) => x.severity === s).length ?? 0;

  return (
    <>
      <p className="small"><Link href="/advokat">← Späť</Link></p>
      {chyba && <div className="alert error">Skontrolujte vyplnené údaje (cena, termín a text musia byť vyplnené).</div>}

      {!assigned ? (
        <>
          <h1>{rep?.contract_type ?? "Zmluva"}</h1>
          <p className="muted">Anonymizovaný prehľad. Dokument a údaje klienta uvidíte až po prijatí vašej ponuky.</p>
          <div className="card">
            <table><tbody>
              <tr><th>Krajina</th><td>{JURISDICTIONS[r.jurisdiction]}</td></tr>
              <tr><th>Rola klienta</th><td>{USER_ROLES[r.user_role]}</td></tr>
              <tr><th>AI semafor</th><td>{rep?.traffic_light}</td></tr>
              <tr><th>Riziká</th><td>kritické {sevCount("critical")}, vysoké {sevCount("high")}, stredné {sevCount("medium")}, nízke {sevCount("low")}</td></tr>
              <tr><th>Odporúčaná špecializácia</th><td>{rep?.lawyer_recommendation.suggested_specialization}</td></tr>
              <tr><th>Cezhraničný prvok</th><td>{rep?.cross_border_notes.length ? "áno" : "nie"}</td></tr>
              <tr><th>Formát</th><td>{r.source_kind === "text" ? "text" : r.source_kind.toUpperCase()}</td></tr>
              <tr><th>Poznámka klienta</th><td style={{ whiteSpace: "pre-wrap" }}>{r.note ?? "—"}</td></tr>
              <tr><th>Zadané</th><td>{dateSk(r.created_at)}</td></tr>
            </tbody></table>
          </div>
          <h2>{myQuote ? "Upraviť ponuku" : "Poslať cenovú ponuku"}</h2>
          <form action={submitQuote} className="card stack">
            <input type="hidden" name="request_id" value={r.id} />
            <label>Vaša odmena (€ vrátane DPH)<input type="number" name="price" min={1} step="0.01" required defaultValue={myQuote ? myQuote.price_cents / 100 : undefined} /></label>
            <label>Termín dodania (pracovné dni)<input type="number" name="days" min={1} max={60} required defaultValue={myQuote?.delivery_days ?? 3} /></label>
            <label>Správa pre klienta <span className="hint">čo posúdenie zahŕňa, či zahŕňa aj návrh úprav, konzultáciu…</span>
              <textarea name="message" rows={5} required minLength={10} defaultValue={myQuote?.message} />
            </label>
            <p className="small muted" style={{ margin: 0 }}>Odmenu fakturujete klientovi priamo. Platforma si z vašej odmeny nič nestrháva.</p>
            <div><button className="btn">{myQuote ? "Uložiť zmeny" : "Odoslať ponuku"}</button></div>
          </form>
          {myQuote && <p className="small muted">Aktuálna ponuka: {euro(myQuote.price_cents)} / {myQuote.delivery_days} dní.</p>}
        </>
      ) : (
        <>
          <h1>{r.title}</h1>
          <div className="card">
            <p style={{ margin: 0 }}><strong>Klient:</strong> {r.client_name} · <a href={`mailto:${r.client_email}`}>{r.client_email}</a></p>
            <p className="small muted">Pred začatím práce uzavrite s klientom zmluvu o poskytovaní právnych služieb a vykonajte identifikáciu podľa vašich stavovských predpisov.</p>
            <p style={{ margin: 0 }}><a className="btn secondary" href={`/api/dokument/${r.check_id}`}>Stiahnuť zmluvu</a></p>
            {r.situation && <p><strong>Situácia klienta:</strong> {r.situation}</p>}
            {r.note && <p><strong>Poznámka:</strong> {r.note}</p>}
          </div>

          {opinion ? (
            <section className="card">
              <h2 style={{ marginTop: 0 }}>Vaše posúdenie ({dateSk(opinion.created_at)})</h2>
              <p><span className="badge">{VERDICTS[opinion.verdict]}</span></p>
              <div style={{ whiteSpace: "pre-wrap" }}>{opinion.body}</div>
              {cert && <p className="alert ok">Vydaný certifikát: <Link href={`/overenie/${cert.code}`} className="code">{cert.code}</Link></p>}
            </section>
          ) : (
            <form action={submitOpinion} className="card stack">
              <h2 style={{ marginTop: 0 }}>Odovzdať posúdenie</h2>
              <input type="hidden" name="request_id" value={r.id} />
              <label>Záver
                <select name="verdict" required defaultValue="">
                  <option value="" disabled>Vyberte…</option>
                  {Object.entries(VERDICTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <label>Stanovisko pre klienta<textarea name="body" rows={12} required minLength={30} /></label>
              <label className="check"><input type="checkbox" name="certify" />
                <span>Vydať certifikát „Overené advokátom“ viazaný na odtlačok (SHA-256) presne tohto dokumentu. Certifikát bude verejne overiteľný s mojím menom a ev. číslom.
                  Nevydáva sa pri závere „Neodporúčam podpísať“.</span>
              </label>
              <div><button className="btn">Odovzdať klientovi</button></div>
            </form>
          )}

          <h2>AI analýza (pomôcka)</h2>
          {rep ? <Report r={rep} /> : <p className="muted">Analýza bola vymazaná.</p>}
        </>
      )}
    </>
  );
}
