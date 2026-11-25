import Link from "next/link";
import LoginForm from "@/components/LoginForm";

export default function Page() {
  return (
    <div style={{ maxWidth: 440 }}>
      <h1>Prihlásenie</h1>
      <LoginForm />
      <p className="muted">Nemáte účet? <Link href="/registracia">Zaregistrujte sa</Link>.</p>
    </div>
  );
}
