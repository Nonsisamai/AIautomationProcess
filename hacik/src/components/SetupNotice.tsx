export default function SetupNotice({ missing }: { missing: string[] }) {
  return (
    <div className="narrow">
      <h1>Háčik sa pripravuje</h1>
      <p className="muted">Aplikácia je nasadená, ale prevádzkovateľ ešte dokončuje nastavenie. Skúste to prosím o chvíľu.</p>
      <div className="card soft small">
        <strong>Pre prevádzkovateľa – chýba:</strong>
        <ul>{missing.map((m) => <li key={m}>{m}</li>)}</ul>
        Databázu pripojíte vo Verceli: projekt → <em>Storage</em> → <em>Create Database</em> → <em>Neon</em> (Frankfurt) → <em>Connect</em>.
        Ostatné hodnoty doplníte v <em>Settings → Environment Variables</em>. Potom spustite <em>Redeploy</em> – tabuľky databázy sa vytvoria automaticky.
      </div>
    </div>
  );
}
