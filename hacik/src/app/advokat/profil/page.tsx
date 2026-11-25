import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { BARS, JURISDICTIONS } from "@/lib/config";
import { updateLawyerProfile } from "@/app/actions/lawyer";
import { SubmitButton } from "@/components/ClientBits";

export const metadata = { title: "Profil advokáta" };

type P = { bar: string; bar_number: string; firm: string | null; city: string | null; phone: string | null; jurisdictions: string[];
  specializations: string | null; bio: string | null; billing_info: string | null; terms_url: string | null; status: string };

export default async function Page({ searchParams }: { searchParams: Promise<{ ulozene?: string }> }) {
  const user = await requireUser(["lawyer"]);
  const { ulozene } = await searchParams;
  const [p] = await sql<P[]>`SELECT bar, bar_number, firm, city, phone, jurisdictions, specializations, bio, billing_info, terms_url, status
                             FROM lawyer_profiles WHERE user_id = ${user.id}`;
  if (!p) return <p>Profil sa nenašiel.</p>;
  return (
    <div className="narrow">
      <h1>Profil advokáta</h1>
      {ulozene && <div className="alert ok">Profil bol uložený.</div>}
      <p className="muted">{user.name} · {BARS[p.bar] ?? p.bar}, ev. č. {p.bar_number}. Zmenu mena alebo evidenčného čísla urobíme na požiadanie po overení.</p>
      <form action={updateLawyerProfile} className="card form">
        <label>Advokátska kancelária<input type="text" name="firm" defaultValue={p.firm ?? ""} /></label>
        <div className="grid two">
          <label>Mesto<input type="text" name="city" defaultValue={p.city ?? ""} /></label>
          <label>Telefón<input type="tel" name="phone" defaultValue={p.phone ?? ""} /></label>
        </div>
        <fieldset>
          <legend>Právo ktorých krajín posudzujete</legend>
          {Object.entries(JURISDICTIONS).filter(([k]) => k !== "OTHER").map(([k, v]) => (
            <label key={k} className="check"><input type="checkbox" name="jurisdictions" value={k} defaultChecked={p.jurisdictions.includes(k)} />{v}</label>
          ))}
        </fieldset>
        <label>Špecializácia <span className="hint">napr. obchodné právo, pracovné právo, nehnuteľnosti</span><input type="text" name="specializations" defaultValue={p.specializations ?? ""} maxLength={300} /></label>
        <label>Krátko o vás <span className="hint">klienti to uvidia pri ponuke</span><textarea name="bio" rows={4} defaultValue={p.bio ?? ""} maxLength={1500} /></label>
        <label>Platobné a fakturačné údaje <span className="hint">uvidí ich len klient, ktorý prijal vašu ponuku (napr. IBAN, fakturačné údaje kancelárie)</span>
          <textarea name="billing_info" rows={3} defaultValue={p.billing_info ?? ""} maxLength={1000} />
        </label>
        <label>Odkaz na vaše podmienky poskytovania právnych služieb <span className="hint">nepovinné, https://…</span><input type="url" name="terms_url" defaultValue={p.terms_url ?? ""} /></label>
        <div><SubmitButton label="Uložiť profil" pendingLabel="Ukladám…" /></div>
      </form>
    </div>
  );
}
