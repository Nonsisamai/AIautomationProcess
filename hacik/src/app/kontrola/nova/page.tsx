import { requireUser } from "@/lib/auth";
import { features } from "@/lib/config";
import NewCheckForm from "@/components/NewCheckForm";

export const metadata = { title: "Nová kontrola zmluvy" };

export default async function Page() {
  await requireUser(["client"]);
  return (
    <div className="narrow" style={{ margin: "0 auto" }}>
      <h1>Nová kontrola zmluvy</h1>
      <p className="muted">Dokument vidíte len vy. Advokátovi ho sprístupníme, až keď si ho sami vyberiete a potvrdíte to.</p>
      <NewCheckForm aiReady={features.ai()} />
    </div>
  );
}
