import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { config, dateSk, dayOnly, euro, features, BARS, JURISDICTIONS, REQUEST_STATUS, USER_ROLES, VERDICTS } from "@/lib/config";
import { decryptJson, decryptText } from "@/lib/crypto";
import { verifyCheckout } from "@/lib/payments";
import { isUuid } from "@/lib/util";
import type { Analysis } from "@/lib/ai";
import Report, { NEED_TEXT } from "@/components/Report";
import Messages from "@/components/Messages";
import { ConfirmSubmit, PrintButton, StatusPoller, SubmitButton } from "@/components/ClientBits";
import { acceptQuote, cancelRequest, deleteCheck, requestReview, retryCheck } from "@/app/actions/client";

export const metadata = { title: "Kontrola zmluvy" };

type Check = {
  id: string; title: string; jurisdiction: string; user_role: string; status: string; error: string | null; report_enc: Buffer | null;
  created_at: Date; doc_sha256: string; lawyer_need: string | null; source_kind: string; page_count: number | null; has_doc: boolean;
};
type Req = { id: string; status: string; note: string | null; accepted_quote_id: string | null; platform_fee_cents: number; paid_at: Date | null; deadline: Date | null };
type Quote = {
  id: string; lawyer_id: string; price_cents: number; delivery_days: number; message: string; name: string; firm: string | null; city: string | null;
  bar: string; bar_number: string; specializations: string | null; bio: string | null; done: number;
};
type Lawyer = { name: string; email: string; phone: string | null; firm: string | null; bar: string; bar_number: string; billing_info: string | null; terms_url: string | null };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ platba?: string; chyba?: string }> }) {
  const user = await requireUser(["client"]);
  const { id } = await params;
  const sp = await searchParams;
  if (!isUuid(id)) notFound();

  let [req] = await sql<Req[]>`
    SELECT id, status, note, accepted_quote_id, platform_fee_cents, paid_at, deadline FROM review_requests WHERE check_id = ${id} AND client_id = ${user.id}`;
  if (req?.status === "awaiting_payment" && sp.platba === "ok") {
    await verifyCheckout(req.id);
    [req] = await sql<Req[]>`SELECT id, status, note, accepted_quote_id, platform_fee_cents, paid_at, deadline FROM review_requests WHERE id = ${req.id}`;
  }

  const [check] = await sql<Check[]>`
    SELECT c.id, c.title, c.jurisdiction, c.user_role, c.status, c.error, c.report_enc, c.created_at, c.doc_sha256, c.lawyer_need,
           c.source_kind, c.page_count, EXISTS (SELECT 1 FROM documents d WHERE d.check_id = c.id) AS has_doc
    FROM checks c WHERE c.id = ${id} AND c.user_id = ${user.id}`;
  if (!check) notFound();
  const report = decryptJson<Analysis>(check.report_enc);

  const quotes = req
    ? await sql<Quote[]>`
        SELECT q.id, q.lawyer_id, q.price_cents, q.delivery_days, q.message, u.name, lp.firm, lp.city, lp.bar, lp.bar_number,
               lp.specializations, lp.bio,
               (SELECT count(*)::int FROM review_requests x WHERE x.lawyer_id = q.lawyer_id AND x.status = 'delivered') AS done
        FROM quotes q JOIN users u ON u.id = q.lawyer_id JOIN lawyer_profiles lp ON lp.user_id = q.lawyer_id
        WHERE q.request_id = ${req.id} AND lp.status = 'approved' ORDER BY q.price_cents`
    : [];
  const accepted = req?.accepted_quote_id ? quotes.find((q) => q.id === req.accepted_quote_id) : undefined;
  const [lawyer] =
    req && accepted && (req.status === "in_progress" || req.status === "delivered")
      ? await sql<Lawyer[]>`
          SELECT u.name, u.email, lp.phone, lp.firm, lp.bar, lp.bar_number, lp.billing_info, lp.terms_url
          FROM users u JOIN lawyer_profiles lp ON lp.user_id = u.id WHERE u.id = ${accepted.lawyer_id}`
      : [];
  const [opinion] = req ? await sql<{ verdict: string; body_enc: Buffer; created_at: Date }[]>`SELECT verdict, body_enc, created_at FROM opinions WHERE request_id = ${req.id}` : [];
  const [cert] = req ? await sql<{ code: string; revoked_at: Date | null }[]>`SELECT code, revoked_at FROM certificates WHERE request_id = ${req.id}` : [];
  const reqActive = req && req.status !== "cancelled";

  return (
    <>
      <p className="small no-print"><Link href="/prehlad">← Prehľad</Link></p>
      <div className="row">
        <h1 className="mt0" style={{ marginBottom: 0 }}>{check.title}</h1>
        {check.status === "done" && <div className="no-print"><PrintButton /></div>}
      </div>
      <p className="muted small">
        {JURISDICTIONS[check.jurisdiction]} · vaša rola: {USER_ROLES[check.user_role]} · {dateSk(check.created_at)}
        {check.source_kind === "photos" && check.page_count ? ` · ${check.page_count} ${check.page_count === 1 ? "strana" : "strán"} z fotiek` : ""}
      </p>

      {sp.platba === "ok" && req?.status === "in_progress" && <div className="alert ok">Platba prebehla. Advokát dostal prístup k zmluve a ozve sa vám.</div>}
      {sp.platba === "ok" && req?.status === "awaiting_payment" && <div className="alert info">Platbu ešte overujeme. Obnovte stránku o chvíľu.</div>}
      {sp.platba === "zrusena" && <div className="alert info">Platba bola zrušená. Advokáta si môžete vybrať znova.</div>}
      {sp.chyba === "suhlas" && <div className="alert error">Na sprístupnenie zmluvy advokátovi potrebujeme váš súhlas.</div>}
      {sp.chyba === "prebieha" && <div className="alert error">Zmluvu nemožno vymazať, kým na nej advokát pracuje.</div>}

      {opinion && (
        <section className="card" style={{ borderColor: "var(--primary)" }}>
          <h2 className="mt0">Posúdenie advokátom</h2>
          <p><span className="badge primary">{VERDICTS[opinion.verdict]}</span></p>
          {lawyer && <p className="small muted">{lawyer.name}{lawyer.firm ? `, ${lawyer.firm}` : ""} · {BARS[lawyer.bar] ?? lawyer.bar}, ev. č. {lawyer.bar_number} · {dateSk(opinion.created_at)}</p>}
          <div style={{ whiteSpace: "pre-wrap" }}>{decryptText(opinion.body_enc)}</div>
          {cert && !cert.revoked_at && (
            <div className="alert ok">
              <strong>Potvrdenie o kontrole advokátom:</strong> <span className="code">{cert.code}</span><br />
              Pošlite druhej strane tento kód a odkaz <Link href={`/overenie/${cert.code}`}>{config.appUrl.replace(/^https?:\/\//, "")}/overenie/{cert.code}</Link>.
              Potvrdenie platí len pre presne tento súbor – <a href={`/api/dokument/${check.id}`}>stiahnite si ho</a> a pošlite ho spolu s kódom.
            </div>
          )}
          {cert?.revoked_at && <div className="alert error">Potvrdenie {cert.code} bolo zrušené.</div>}
        </section>
      )}

      {(check.status === "queued" || check.status === "processing") && <StatusPoller checkId={check.id} initialStatus={check.status} />}

      {check.status === "failed" && (
        <div className="card">
          <div className="alert error mt0">{check.error ?? "Analýza sa nepodarila."}</div>
          {check.has_doc && features.ai() && (
            <form action={retryCheck}>
              <input type="hidden" name="check_id" value={check.id} />
              <SubmitButton label="Skúsiť znova" pendingLabel="Spúšťam…" />
            </form>
          )}
        </div>
      )}

      {check.status === "done" && report && <Report r={report} />}
      {check.status === "done" && !report && <div className="alert info">Analýza bola vymazaná.</div>}

      {check.status === "done" && report?.is_contract && (
        <section id="advokat" className="no-print">
          <h2>Kontrola advokátom</h2>
          {!reqActive ? (
            <form action={requestReview} className="card form">
              <input type="hidden" name="check_id" value={check.id} />
              <p className="mt0">
                {check.lawyer_need === "strongly_recommended" && <><strong>{NEED_TEXT.strongly_recommended}.</strong> </>}
                Overení advokáti uvidia <strong>len typ zmluvy, krajinu, počet rizík a vašu poznámku</strong> – nie dokument ani vaše meno.
                Pošlú vám pevnú cenu a termín. Nič neplatíte, kým si nevyberiete.
              </p>
              <label>Poznámka pre advokátov <span className="hint">čo potrebujete, kedy podpisujete… Neuvádzajte mená ani osobné údaje.</span>
                <textarea name="note" rows={3} maxLength={2000} />
              </label>
              <label>Do kedy potrebujete výsledok? <span className="hint">nepovinné</span><input type="date" name="deadline" /></label>
              <div><SubmitButton label="Požiadať o cenové ponuky" pendingLabel="Odosielam…" /></div>
            </form>
          ) : (
            <div className="card">
              <div className="row">
                <strong>{REQUEST_STATUS[req!.status]}</strong>
                {(req!.status === "open" || req!.status === "awaiting_payment") && (
                  <form action={cancelRequest}>
                    <input type="hidden" name="request_id" value={req!.id} />
                    <button className="linkbtn small">Zrušiť požiadavku</button>
                  </form>
                )}
              </div>

              {req!.status === "open" && quotes.length === 0 && (
                <p className="muted" style={{ marginTop: 8 }}>Požiadavku sme poslali advokátom. Zvyčajne odpovedajú do 1–2 pracovných dní – dáme vám vedieť.</p>
              )}

              {(req!.status === "open" || req!.status === "awaiting_payment") && quotes.length > 0 && (
                <ul className="clean" style={{ marginTop: 12 }}>
                  {quotes.map((q) => (
                    <li key={q.id}>
                      <div className="row">
                        <strong>{q.name}{q.firm ? `, ${q.firm}` : ""}</strong>
                        <span><strong>{euro(q.price_cents)}</strong> · do {q.delivery_days} {q.delivery_days === 1 ? "dňa" : "dní"}</span>
                      </div>
                      <div className="small muted">
                        {BARS[q.bar] ?? q.bar}, ev. č. {q.bar_number}{q.city ? ` · ${q.city}` : ""} · dokončené posúdenia: {q.done}
                        {q.specializations ? ` · ${q.specializations}` : ""}
                      </div>
                      <p style={{ whiteSpace: "pre-wrap", marginTop: 8 }}>{q.message}</p>
                      <form action={acceptQuote} className="form card soft">
                        <input type="hidden" name="quote_id" value={q.id} />
                        <input type="hidden" name="check_id" value={check.id} />
                        <label className="check">
                          <input type="checkbox" name="share_consent" required />
                          <span>
                            Súhlasím so sprístupnením zmluvy, AI analýzy a môjho kontaktu tomuto advokátovi. Prijatím ponuky uzatváram s advokátom zmluvu
                            o poskytnutí právnej služby; jeho odmenu {euro(q.price_cents)} uhradím priamo advokátovi.
                            {features.stripe() && !req!.paid_at && <> Platforme teraz zaplatím poplatok {euro(req!.platform_fee_cents)}.</>}
                          </span>
                        </label>
                        <div>
                          <SubmitButton
                            label={req!.paid_at ? "Vybrať tohto advokáta" : features.stripe() ? `Vybrať a zaplatiť ${euro(req!.platform_fee_cents)}` : "Vybrať tohto advokáta"}
                            pendingLabel="Pokračujem…"
                          />
                        </div>
                      </form>
                    </li>
                  ))}
                </ul>
              )}

              {lawyer && (
                <div style={{ marginTop: 12 }}>
                  <dl className="kv">
                    <dt>Advokát</dt><dd>{lawyer.name}{lawyer.firm ? `, ${lawyer.firm}` : ""}</dd>
                    <dt>Komora a ev. číslo</dt><dd>{BARS[lawyer.bar] ?? lawyer.bar}, {lawyer.bar_number}</dd>
                    <dt>Kontakt</dt><dd><a href={`mailto:${lawyer.email}`}>{lawyer.email}</a>{lawyer.phone ? ` · ${lawyer.phone}` : ""}</dd>
                    {accepted && <><dt>Odmena advokáta</dt><dd>{euro(accepted.price_cents)} – platíte priamo advokátovi</dd></>}
                    {lawyer.billing_info && <><dt>Platobné údaje</dt><dd style={{ whiteSpace: "pre-wrap" }}>{lawyer.billing_info}</dd></>}
                    {lawyer.terms_url && <><dt>Podmienky advokáta</dt><dd><a href={lawyer.terms_url} target="_blank" rel="noopener noreferrer">otvoriť</a></dd></>}
                  </dl>
                </div>
              )}
            </div>
          )}

          {req && (req.status === "in_progress" || req.status === "delivered") && (
            <Messages requestId={req.id} meId={user.id} open />
          )}
        </section>
      )}

      <h2 className="no-print">Vaše údaje</h2>
      <div className="card no-print">
        <p className="small mt0">
          Odtlačok dokumentu (SHA-256): <span className="code">{check.doc_sha256}</span>
        </p>
        <div className="row start">
          {check.has_doc ? (
            <a className="btn secondary small" href={`/api/dokument/${check.id}`}>Stiahnuť dokument</a>
          ) : (
            <span className="small muted">Originál dokumentu bol podľa zásad uchovávania vymazaný.</span>
          )}
          <form action={deleteCheck}>
            <input type="hidden" name="check_id" value={check.id} />
            <ConfirmSubmit label="Vymazať zmluvu a analýzu" confirmText="Naozaj vymazať zmluvu, analýzu aj prípadné posúdenie advokáta? Potvrdenie advokáta prestane byť overiteľné." />
          </form>
        </div>
        <p className="small muted" style={{ marginBottom: 0, marginTop: 10 }}>Originál automaticky mažeme {dayOnly(new Date(check.created_at.getTime() + config.documentRetentionDays * 86400000))}.</p>
      </div>
    </>
  );
}
