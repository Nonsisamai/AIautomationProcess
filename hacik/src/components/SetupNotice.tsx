export default function SetupNotice() {
  return (
    <div className="narrow">
      <h1>Háčik sa pripravuje</h1>
      <p className="muted">Aplikácia je nasadená, ale ešte nemá pripojenú databázu. Prevádzkovateľ ju práve nastavuje.</p>
      <div className="card soft small">
        <strong>Pre prevádzkovateľa:</strong> vo Verceli otvorte projekt → <em>Storage</em> → <em>Create Database</em> → <em>Neon</em> (región Frankfurt) →
        pripojte k projektu a spustite nové nasadenie (Redeploy). Databázové tabuľky sa vytvoria automaticky.
      </div>
    </div>
  );
}
