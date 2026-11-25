import Link from "next/link";

export default function NotFound() {
  return (
    <div className="narrow">
      <h1>Stránka sa nenašla</h1>
      <p className="muted">Odkaz je neplatný alebo k obsahu nemáte prístup.</p>
      <Link className="btn" href="/">Na úvod</Link>
    </div>
  );
}
