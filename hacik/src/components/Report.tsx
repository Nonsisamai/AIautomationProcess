import type { Analysis } from "@/lib/ai";

const LIGHT_TEXT = {
  green: "Nízke riziko – bežná zmluva bez závažných problémov",
  orange: "Stredné riziko – niektoré body treba vyjasniť alebo vyjednať",
  red: "Vysoké riziko – neodporúčame podpísať bez advokáta",
};
export const NEED_TEXT = {
  not_needed: "Advokát spravidla nie je nutný",
  recommended: "Odporúčame konzultáciu s advokátom",
  strongly_recommended: "Dôrazne odporúčame advokáta",
};
const NEED_BADGE = { not_needed: "green", recommended: "orange", strongly_recommended: "red" } as const;
const SEV = { low: "nízka", medium: "stredná", high: "vysoká", critical: "kritická" };
const AFFECTS = { user: "vás", other_party: "druhú stranu", both: "obe strany" };
const FAVORS = {
  balanced: "Zmluva je približne vyvážená",
  user: "Zmluva je skôr výhodnejšia pre vás",
  other_party: "Zmluva je skôr výhodnejšia pre druhú stranu",
  unclear: "Vyváženosť sa nedá jednoznačne posúdiť",
};
const SEV_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };

export default function Report({ r }: { r: Analysis }) {
  if (!r.is_contract) {
    return (
      <div className="alert info">
        <strong>Tento dokument zrejme nie je zmluva.</strong> {r.summary}
      </div>
    );
  }
  const risks = [...r.risks].sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity]);
  return (
    <>
      <div className={`light ${r.traffic_light}`} role="status"><span className="dot" />{LIGHT_TEXT[r.traffic_light]}</div>

      <div className="card">
        <div className="row">
          <strong>{r.contract_type}</strong>
          <span className={`badge ${NEED_BADGE[r.lawyer_recommendation.level]}`}>{NEED_TEXT[r.lawyer_recommendation.level]}</span>
        </div>
        <p style={{ marginTop: 10 }}>{r.summary}</p>
        {r.parties.length > 0 && <p className="small muted mt0">Strany: {r.parties.map((p) => `${p.name} (${p.role})`).join(" · ")}</p>}
      </div>

      {r.next_steps.length > 0 && (
        <div className="card soft">
          <h3 className="mt0">Čo urobiť teraz</h3>
          <ol style={{ margin: 0, paddingLeft: 20 }}>{r.next_steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
        </div>
      )}

      <h2>Celkové hodnotenie</h2>
      <p>{r.overall_assessment}</p>
      <p><strong>{FAVORS[r.balance.favors]}.</strong> {r.balance.explanation}</p>

      {r.key_terms.length > 0 && (
        <>
          <h2>Kľúčové podmienky</h2>
          <div className="card">
            <dl className="kv">
              {r.key_terms.map((t, i) => (<div key={i} style={{ display: "contents" }}><dt>{t.label}</dt><dd>{t.value}</dd></div>))}
              <dt>Rozhodné právo</dt><dd>{r.governing_law}</dd>
            </dl>
          </div>
        </>
      )}

      <h2>Riziká ({risks.length})</h2>
      {risks.length === 0 ? (
        <p className="muted">Nenašli sme významné riziká.</p>
      ) : (
        <ul className="clean card">
          {risks.map((x, i) => (
            <li key={i}>
              <div className="row">
                <strong>{x.title}</strong>
                <span className={`sev sev-${x.severity}`}>{SEV[x.severity]} · týka sa: {AFFECTS[x.affects]}</span>
              </div>
              <div className="muted small">{x.clause_reference}</div>
              <p style={{ margin: "6px 0" }}>{x.explanation}</p>
              <p className="mt0" style={{ marginBottom: 0 }}><em>Návrh:</em> {x.suggestion}</p>
            </li>
          ))}
        </ul>
      )}

      {r.cross_border_notes.length > 0 && (
        <>
          <h2>Práca alebo podnikanie v zahraničí</h2>
          <ul>{r.cross_border_notes.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </>
      )}
      {r.missing_clauses.length > 0 && (
        <>
          <h2>Čo v zmluve chýba</h2>
          <ul>{r.missing_clauses.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </>
      )}
      {r.questions_for_other_party.length > 0 && (
        <>
          <h2>Otázky pre druhú stranu</h2>
          <ul>{r.questions_for_other_party.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </>
      )}

      <h2>Treba advokáta?</h2>
      <div className="card">
        <strong>{NEED_TEXT[r.lawyer_recommendation.level]}</strong>
        <p style={{ marginTop: 6 }}>{r.lawyer_recommendation.reason}</p>
        <p className="muted small mt0" style={{ marginBottom: 0 }}>Vhodná špecializácia: {r.lawyer_recommendation.suggested_specialization}</p>
      </div>

      <p className="disclaimer">
        Toto je automatická informačná analýza, nie právna rada. Môže obsahovať chyby alebo niečo prehliadnuť a nenahrádza posúdenie advokátom.
        Pred podpisom dôležitej zmluvy sa poraďte s advokátom.
      </p>
    </>
  );
}
