import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { config, dateSk, euro, JURISDICTIONS, VERDICTS } from "@/lib/config";
import { isUuid } from "@/lib/util";
import type { Analysis } from "@/lib/ai";
import Report from "@/components/Report";
import { acceptQuote, cancelRequest, deleteCheck, requestReview } from "@/app/actions/client";

type Check = { id: string; title: string; jurisdiction: string; report: Analysis | null; created_at: Date; doc_sha256: string; lawyer_need: string };
type Req = { id: string; status: string; note: string | null; accepted_quote_id: string | null; platform_fee_cents: number; paid_at: Date | null };
type Quote = { id: string; price_cents: number; delivery_days: number; message: string; created_at: Date; lawyer_name: string; firm: string | null; sak_number: string; bar: string };

const STATUS: Record<string, string> = {
  open: "Čaká sa na ponuky advokátov",
  awaiting_payment: "Čaká sa na úhradu poplatku platformy",
  in_progress: "Advokát pracuje na posúdení",
  delivered: "Posúdenie je hotové",
  cancelled: "Zrušené",
};

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ platba?: string; chyba?: string }> }) {
  const user = await requireUser(["client"]);
  const { id } = await params;
  const sp = await searchParams;
  if (!isUuid(id)) notFound();
  const [check] = await sql<Check[]>`SELECT id, title, jurisdiction, report, created_at, doc_sha256, lawyer_need FROM checks WHERE id = ${id} AND user_id = ${user.id}`;
  if (!check) notFound();
  const [req] = await sql<Req[]>`SELECT id, status, note, accepted_quote_id, platform_fee_cents, paid_at FROM review_requests WHERE check_id = ${id}`;
  const quotes = req
    ? await sql<Quote[]>`
        SELECT q.id, q.price_cents, q.delivery_days, q.message, q.created_at, u.name AS lawyer_name, lp.firm, lp.sak_number, lp.bar
        FROM quotes q JOIN users u ON u.id = q.lawyer_id JOIN lawyer_profiles lp ON lp.user_id = q.lawyer_id
        WHERE q.request_id = ${req.id} ORDER BY q.price_cents`
    : [];
  const [opinion] = req
    ? await sql<{ verdict: string; body: string; created_at: Date }[]>`SELECT verdict, body, created_at FROM opinions WHERE request_id = ${req.id}`
    : [];
  const [cert] = req ? await sql<{ code: string }[]>`SELECT code FROM certificates WHERE request_id = ${req.id} AND revoked_at IS NULL` : [];
  const accepted = quotes.find((q) => q.id === req?.accepted_quote_id);

  return (
    <>
      <p className="small"><Link href="/moje">← Moje zmluvy</Link></p>
      <h1>{check.title}</h1>
      <p className="muted small">{JURISDICTIONS[check.jurisdiction]} · skontrolované {dateSk(check.created_at)}</p>
      {sp.platba === "ok" && <div className="alert ok">Platba prebehla. Advokát dostal prístup k zmluve.</div>}
      {sp.platba === "zrusena" && <div className="alert info">Platba bola zrušená. Ponuku môžete prijať znova.</div>}
      {sp.chyba === "suhlas" && <div className="alert error">Na sprístupnenie zmluvy advokátovi potrebujeme váš súhlas.</div>}

      {opinion && (
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Posúdenie advokátom</h2>
          <p><span className="badge">{VERDICTS[opinion.verdict]}</span></p>
          {accepted && <p className="small muted">{accepted.lawyer_name}{accepted.firm ? `, ${accepted.firm}` : ""} · ev. č. {accepted.bar} {accepted.sak_number} · {dateSk(opinion.created_at)}</p>}
          <div style={{ whiteSpace: "pre-wrap" }}>{opinion.body}</div>
          {cert && (
            <div className="alert ok">
              Certifikát overenia: <strong className="code">{cert.code}</strong> · <Link href={`/overenie/${cert.code}`}>verejný odkaz pre druhú stranu</Link>
            </div>
          )}
        </section>
      )}

      {check.report ? <Report r={check.report} /> : <div className="alert info">Dokument a analýza boli vymazané. Certifikát zostáva platný.</div>}

      <h2>Kontrola advokátom</h2>
      {!req || req.status === "cancelled" ? (
        <form action={requestReview} className="card stack">
          <input type="hidden" name="check_id" value={check.id} />
          <p style={{ margin: 0 }}>Overení advokáti uvidia <strong>len typ zmluvy, krajinu, rozsah rizík a vašu poznámku</strong>, nie samotný dokument. Pošlú vám pevnú cenu a termín.
            Poplatok platformy je {euro(config.platformReviewFeeCents)} a platíte ho až po výbere advokáta.</p>
          <label>Poznámka pre advokátov <span className="hint">čo potrebujete, termín podpisu… Neuvádzajte mená ani osobné údaje.</span>
            <textarea name="note" rows={3} maxLength={2000} />
          </label>
          <button className="btn">Požiadať o cenové ponuky</button>
        </form>
      ) : (
        <div className="card">
          <div className="row"><strong>{STATUS[req.status]}</strong>
            {(req.status === "open" || req.status === "awaiting_payment") && (
              <form action={cancelRequest}><input type="hidden" name="request_id" value={req.id} /><button className="linkbtn">Zrušiť požiadavku</button></form>
            )}
          </div>
          {req.status === "open" && quotes.length === 0 && <p className="muted">Zatiaľ žiadne ponuky. Advokáti zvyčajne odpovedajú do 1–2 pracovných dní.</p>}
          {accepted && req.status !== "open" && (
            <p>Vybraný advokát: <strong>{accepted.lawyer_name}</strong> · odmena {euro(accepted.price_cents)} · do {accepted.delivery_days} dní</p>
          )}
          {(req.status === "open" || req.status === "awaiting_payment") && quotes.length > 0 && (
            <ul className="clean">
              {quotes.map((q) => (
                <li key={q.id}>
                  <div className="row"><strong>{q.lawyer_name}{q.firm ? `, ${q.firm}` : ""}</strong><span><strong>{euro(q.price_cents)}</strong> · do {q.delivery_days} dní</span></div>
                  <div className="muted small">Ev. č. {q.bar} {q.sak_number}</div>
                  <p style={{ whiteSpace: "pre-wrap" }}>{q.message}</p>
                  <form action={acceptQuote} className="stack">
                    <input type="hidden" name="quote_id" value={q.id} />
                    <input type="hidden" name="check_id" value={check.id} />
                    <label className="check"><input type="checkbox" name="share_consent" required />
                      <span>Súhlasím so sprístupnením zmluvy a AI analýzy tomuto advokátovi. Odmenu {euro(q.price_cents)} uhradím priamo advokátovi na základe jeho faktúry;
                        platforme teraz zaplatím poplatok {euro(req.platform_fee_cents)}.</span>
                    </label>
                    <div><button className="btn">{config.stripeEnabled ? "Vybrať a zaplatiť poplatok" : "Vybrať advokáta (DEMO – bez platby)"}</button></div>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <h2>Vaše údaje</h2>
      <form action={deleteCheck} className="card row">
        <input type="hidden" name="check_id" value={check.id} />
        <span className="small muted">Odtlačok dokumentu (SHA-256): <span className="code">{check.doc_sha256}</span></span>
        <button className="btn danger">Vymazať zmluvu a analýzu</button>
      </form>
    </>
  );
}
