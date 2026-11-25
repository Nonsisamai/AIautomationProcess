"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="narrow">
      <h1>Niečo sa pokazilo</h1>
      <p className="muted">Chybu sme zaznamenali. Skúste to prosím znova.</p>
      <button className="btn" onClick={() => reset()}>Skúsiť znova</button>
    </div>
  );
}
