import { requireUser } from "@/lib/auth";
import NewCheckForm from "@/components/NewCheckForm";

export default async function Page() {
  await requireUser(["client"]);
  return (
    <div style={{ maxWidth: 640 }}>
      <h1>Nová kontrola zmluvy</h1>
      <p className="muted">Dokument vidíte len vy. Advokátom ho sprístupníme až vtedy, keď si sami vyberiete advokáta a potvrdíte objednávku.</p>
      <NewCheckForm />
    </div>
  );
}
