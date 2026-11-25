import Link from "next/link";
import { notFound } from "next/navigation";
import { requireApprovedLawyer } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dateSk, dayOnly, euro, JURISDICTIONS, USER_ROLES, VERDICTS } from "@/lib/config";
import { decryptJson, decryptText } from "@/lib/crypto";
import { isUuid } from "@/lib/util";
import type { Analysis } from "@/lib/ai";
import Report from "@/components/Report";
import Messages from "@/components/Messages";
import { ConfirmSubmit, SubmitButton } from "@/components/ClientBits";
import { declineAssignment, submitOpinion, submitQuote, withdrawQuote } from "@/app/actions/lawyer";

export const metadata = { title: "Požiadavka na kontrolu" };

type Row = {
  id: string; status: string; note: string | null; deadline: Date | null; lawyer_id: string | null; created_at: Date; assigned_at: Date | null;
  check_id: string; title: string; jurisdiction: string; user_role: string; situation_enc: Buffer | null; report_enc: Buffer | null;
  contract_type: string | null; traffic_light: string | null; risk_summary: { critical: number; high: number; medium: number; low: number; cross_border: boolean; specialization: string } | null;
  source_kind: string; page_count: number | null; doc_size: number; has_doc: boolean; client_name: string; client_email: string;
};

const LIGHT: Record<string, string> = { green: "nízke", orange: "stredné", red: "vysoké" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ chyba?: string }> }) {
  const user = await requireApprovedLawyer();
  const { id } = await params;
  const { chyba } = await searchParams;
  if (!isUuid(id)) notFound();
  const [r] = await sql<Row[]>`
    SELECT rr.id, rr.status, rr.note, rr.deadline, rr.lawyer_id, rr.created_at, rr.assigned_at,
           c.id AS check_id, c.title, c.jurisdiction, c.user_role, c.situation_enc, c.report_enc, c.contract_type, c.traffic_light,
           c.risk_summary, c.source_kind, c.page_count, c.doc_size, EXISTS (SELECT 1 FROM documents d WHERE d.check_id = c.id) AS has_doc,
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
  const [opinion] = assigned ? await sql<{ verdict: string; body_enc: Buffer; created_at: Date }[]>`SELECT verdict, body_enc, created_at FROM opinions WHERE request_id = ${id}` : [];
  const [cert] = assigned ? await sql<{ code: string; revoked_at: Date | null }[]>`SELECT code, revoked_at FROM certificates WHERE request_id = ${id}` : [];
  const rs = r.risk_summary;

  if (!assigned) {
    return (
      <div className="narrow">
        <p className="small"><Link href="/advokat">← Zákazky</Link></p>
        <h1>{r.contract_type ?? "Zmluva"}</h1>
        <p className="muted">Anonymizovaný prehľad. Dokument, meno a kontakt klienta uvidíte až po prijatí vašej ponuky.</p>
        {chyba === "ponuka" && <div className="alert error">Skontrolujte ponuku: cena aspoň 1 €, termín 1–60 dní a správa aspoň 20 znakov.</div>}
        <div className="card">
          <dl className="kv">
            <dt>Krajina</dt><dd>{JURISDICTIONS[r.jurisdiction]}</dd>
            <dt>Rola klienta</dt><dd>{USER_ROLES[r.user_role]}</dd>
            <dt>AI odhad rizika</dt><dd>{r.traffic_light ? LIGHT[r.traffic_light] : "—"}</dd>
            {rs && <><dt>Riziká</dt><dd>kritické {rs.critical} · vysoké {rs.high} · stredné {rs.medium} · nízke {rs.low}</dd></>}
            {rs && <><dt>Odporúčaná špecializácia</dt><dd>{rs.specialization}</dd></>}
            {rs && <><dt>Cezhraničný prvok</dt><dd>{rs.cross_border ? "áno" : "nie"}</dd></>}
            <dt>Rozsah</dt><dd>{r.source_kind === "text" ? `text (${Math.round(r.doc_size / 1000)} tis. znakov)` : `PDF${r.page_count ? `, ${r.page_count} strán` : ""} (${(r.doc_size / 1024 / 1024).toFixed(1)} MB)`}</dd>
            <dt>Termín klienta</dt><dd>{r.deadline ? dayOnly(r.deadline) : "neuvedený"}</dd>
            <dt>Poznámka klienta</dt><dd style={{ whiteSpace: "pre-wrap" }}>{r.note ?? "—"}</dd>
            <dt>Zadané</dt><dd>{dateSk(r.created_at)}</dd>
          </dl>
        </div>

        {r.status === "open" ? (
          <>
            <h2>{myQuote ? "Upraviť ponuku" : "Poslať cenovú ponuku"}</h2>
            <form action={submitQuote} className="card form">
              <input type="hidden" name="request_id" value={r.id} />
              <div className="grid two">
                <label>Vaša odmena (€ vrátane DPH)<input type="number" name="price" min={1} step="0.01" required defaultValue={myQuote ? myQuote.price_cents / 100 : undefined} /></label>
                <label>Termín (pracovné dni)<input type="number" name="days" min={1} max={60} required defaultValue={myQuote?.delivery_days ?? 3} /></label>
              </div>
              <label>Správa pre klienta <span className="hint">čo zahŕňa posúdenie (návrh úprav, konzultácia…), za akých podmienok</span>
                <textarea name="message" rows={5} required minLength={20} defaultValue={myQuote?.message} />
              </label>
              <p className="small muted mt0">Odmenu fakturujete klientovi priamo. Platforma si z nej nič nestrháva a za ponuku nič neplatíte.</p>
              <div className="row start">
                <SubmitButton label={myQuote ? "Uložiť zmeny" : "Odoslať ponuku"} />
              </div>
            </form>
            {myQuote && (
              <form action={withdrawQuote}>
                <input type="hidden" name="request_id" value={r.id} />
                <p className="small">Aktuálna ponuka: {euro(myQuote.price_cents)} / {myQuote.delivery_days} dní · <button className="linkbtn">stiahnuť ponuku</button></p>
              </form>
            )}
          </>
        ) : (
          <div className="alert info">Táto požiadavka už nie je otvorená.</div>
        )}
      </div>
    );
  }

  return (
    <>
      <p className="small"><Link href="/advokat">← Zákazky</Link></p>
      <h1>{r.title}</h1>
      {chyba === "stanovisko" && <div className="alert error">Vyberte záver a napíšte stanovisko (aspoň 50 znakov).</div>}
      <div className="grid two">
        <div className="card">
          <h3 className="mt0">Klient</h3>
          <dl className="kv">
            <dt>Meno</dt><dd>{r.client_name}</dd>
            <dt>E-mail</dt><dd><a href={`mailto:${r.client_email}`}>{r.client_email}</a></dd>
            <dt>Rola v zmluve</dt><dd>{USER_ROLES[r.user_role]}</dd>
            <dt>Krajina</dt><dd>{JURISDICTIONS[r.jurisdiction]}</dd>
            {r.deadline && <><dt>Termín klienta</dt><dd>{dayOnly(r.deadline)}</dd></>}
          </dl>
          {r.situation_enc && <p className="small" style={{ marginTop: 10 }}><strong>Situácia:</strong> {decryptText(r.situation_enc)}</p>}
          {r.note && <p className="small"><strong>Poznámka:</strong> {r.note}</p>}
        </div>
        <div className="card">
          <h3 className="mt0">Dokument</h3>
          {r.has_doc ? <a className="btn" href={`/api/dokument/${r.check_id}`}>Stiahnuť zmluvu</a> : <p className="muted">Dokument bol vymazaný.</p>}
          <p className="small muted" style={{ marginTop: 10, marginBottom: 0 }}>
            Pred začatím práce si overte konflikt záujmov (strany zmluvy nájdete v dokumente), uzavrite s klientom zmluvu o poskytnutí právnych služieb a vykonajte
            povinnú identifikáciu podľa predpisov, ktoré sa na vás vzťahujú.
          </p>
          {r.status === "in_progress" && !opinion && (
            <form action={declineAssignment} className="form" style={{ marginTop: 12 }}>
              <input type="hidden" name="request_id" value={r.id} />
              <input type="text" name="reason" placeholder="Dôvod (napr. konflikt záujmov)" maxLength={500} />
              <ConfirmSubmit label="Odmietnuť zákazku" className="btn secondary small" confirmText="Odmietnuť zákazku? Klient si vyberie iného advokáta." />
            </form>
          )}
        </div>
      </div>

      {opinion ? (
        <section className="card">
          <h2 className="mt0">Vaše posúdenie · {dateSk(opinion.created_at)}</h2>
          <p><span className="badge primary">{VERDICTS[opinion.verdict]}</span></p>
          <div style={{ whiteSpace: "pre-wrap" }}>{decryptText(opinion.body_enc)}</div>
          {cert && <p className="alert ok">Vydané potvrdenie: <Link href={`/overenie/${cert.code}`} className="code">{cert.code}</Link>{cert.revoked_at ? " (zrušené)" : ""}</p>}
        </section>
      ) : (
        <form action={submitOpinion} className="card form">
          <h2 className="mt0">Odovzdať posúdenie klientovi</h2>
          <input type="hidden" name="request_id" value={r.id} />
          <label>Záver
            <select name="verdict" required defaultValue="">
              <option value="" disabled>Vyberte…</option>
              {Object.entries(VERDICTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Stanovisko <span className="hint">klient ho uvidí v aplikácii; uložené je šifrovane</span><textarea name="body" rows={14} required minLength={50} /></label>
          <label className="check"><input type="checkbox" name="certify" />
            <span>Vydať potvrdenie „Skontrolované advokátom“ viazané na odtlačok (SHA-256) presne tohto dokumentu. Potvrdenie bude verejne overiteľné s mojím menom
              a evidenčným číslom. Nevydáva sa pri závere „Neodporúčam podpísať“.</span>
          </label>
          <div><SubmitButton label="Odovzdať klientovi" pendingLabel="Odovzdávam…" /></div>
        </form>
      )}

      <Messages requestId={r.id} meId={user.id} open />

      <h2>AI analýza (pomôcka)</h2>
      {(() => {
        const rep = decryptJson<Analysis>(r.report_enc);
        return rep ? <Report r={rep} /> : <p className="muted">Analýza nie je k dispozícii.</p>;
      })()}
    </>
  );
}
