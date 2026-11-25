import type { Analysis } from "@/lib/ai";

const LIGHT_TEXT = {
  green: "Nízke riziko – štandardná zmluva",
  orange: "Stredné riziko – niektoré body treba vyjasniť",
  red: "Vysoké riziko – neodporúčame podpísať bez advokáta",
};
const NEED_TEXT = {
  not_needed: "Advokát spravidla nie je nutný",
  recommended: "Odporúčame konzultáciu s advokátom",
  strongly_recommended: "Dôrazne odporúčame advokáta",
};
const SEV = { low: "nízka", medium: "stredná", high: "vysoká", critical: "kritická" };
const AFFECTS = { user: "vás", other_party: "druhú stranu", both: "obe strany" };
const FAVORS = {
  balanced: "Zmluva je približne vyvážená",
  user: "Zmluva je skôr výhodnejšia pre vás",
  other_party: "Zmluva je skôr výhodnejšia pre druhú stranu",
  unclear: "Vyváženosť sa nedá jednoznačne posúdiť",
};

export default function Report({ r }: { r: Analysis }) {
  if (!r.is_contract) {
    return <div className="alert info">Dokument zrejme nie je zmluva. {r.summary}</div>;
  }
  return (
    <>
      <div className={`light ${r.traffic_light}`}><span className="dot" />{LIGHT_TEXT[r.traffic_light]}</div>

      <div className="card">
        <div className="row"><strong>{r.contract_type}</strong><span className="badge">{NEED_TEXT[r.lawyer_recommendation.level]}</span></div>
        <p>{r.summary}</p>
        <p className="muted small">Rozhodné právo / súd: {r.governing_law}</p>
        {r.parties.length > 0 && (
          <p className="small">Strany: {r.parties.map((p) => `${p.name} (${p.role})`).join(", ")}</p>
        )}
      </div>

      <h2>Celkové hodnotenie</h2>
      <p>{r.overall_assessment}</p>
      <p><strong>{FAVORS[r.balance.favors]}.</strong> {r.balance.explanation}</p>

      <h2>Riziká ({r.risks.length})</h2>
      <ul className="clean card">
        {r.risks.map((x, i) => (
          <li key={i}>
            <div className="row"><strong>{x.title}</strong><span className={`small sev-${x.severity}`}>závažnosť: {SEV[x.severity]} · týka sa: {AFFECTS[x.affects]}</span></div>
            <div className="muted small">{x.clause_reference}</div>
            <p style={{ margin: "6px 0" }}>{x.explanation}</p>
            <p style={{ margin: 0 }}><em>Návrh:</em> {x.suggestion}</p>
          </li>
        ))}
        {r.risks.length === 0 && <li className="muted">Nenašli sme významné riziká.</li>}
      </ul>

      {r.cross_border_notes.length > 0 && (
        <>
          <h2>Cezhraničné upozornenia</h2>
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
        <p>{r.lawyer_recommendation.reason}</p>
        <p className="muted small">Vhodná špecializácia: {r.lawyer_recommendation.suggested_specialization}</p>
      </div>

      <p className="disclaimer">Toto je automatická informačná analýza, nie právna rada. Môže obsahovať chyby alebo niečo prehliadnuť. Pred podpisom dôležitej zmluvy sa poraďte s advokátom.</p>
    </>
  );
}
