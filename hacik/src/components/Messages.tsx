import { sql } from "@/lib/db";
import { decryptText } from "@/lib/crypto";
import { dateSk } from "@/lib/labels";
import { sendMessage } from "@/app/actions/client";
import { SubmitButton } from "./ClientBits";

/** Správy medzi klientom a advokátom k jednej zákazke (obsah je uložený šifrovane). */
export default async function Messages({ requestId, meId, open }: { requestId: string; meId: string; open: boolean }) {
  const rows = await sql<{ id: string; sender_id: string; body_enc: Buffer; created_at: Date; name: string }[]>`
    SELECT m.id, m.sender_id, m.body_enc, m.created_at, u.name
    FROM messages m JOIN users u ON u.id = m.sender_id
    WHERE m.request_id = ${requestId} ORDER BY m.created_at`;
  return (
    <div className="card">
      <h3 className="mt0">Správy</h3>
      {rows.length === 0 && <p className="muted small">Zatiaľ žiadne správy. Tu sa môžete s advokátom dohodnúť na detailoch.</p>}
      {rows.map((m) => (
        <div key={m.id} className={`msg${m.sender_id === meId ? " mine" : ""}`}>
          <div className="meta">{m.sender_id === meId ? "Vy" : m.name} · {dateSk(m.created_at)}</div>
          {decryptText(m.body_enc)}
        </div>
      ))}
      {open && (
        <form action={sendMessage} className="form" style={{ marginTop: 12 }}>
          <input type="hidden" name="request_id" value={requestId} />
          <label className="sr-only" htmlFor={`msg-${requestId}`}>Nová správa</label>
          <textarea id={`msg-${requestId}`} name="body" rows={3} required maxLength={5000} placeholder="Napíšte správu…" />
          <div><SubmitButton label="Odoslať správu" pendingLabel="Odosielam…" className="btn small" /></div>
        </form>
      )}
    </div>
  );
}
