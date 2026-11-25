"use client";
import { useState } from "react";

export default function HashCompare({ expected }: { expected: string }) {
  const [result, setResult] = useState<null | boolean>(null);
  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const digest = await crypto.subtle.digest("SHA-256", await f.arrayBuffer());
    const hex = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    setResult(hex === expected);
  }
  return (
    <div className="card stack">
      <label>Porovnať so súborom, ktorý máte vy
        <input type="file" onChange={onFile} />
        <span className="hint">Súbor sa nikam neodosiela, odtlačok sa vypočíta priamo vo vašom prehliadači.</span>
      </label>
      {result === true && <div className="alert ok">✔ Súbor je totožný s dokumentom, ktorý advokát posúdil.</div>}
      {result === false && <div className="alert error">✖ Súbor sa líši od posúdeného dokumentu. Mohol byť zmenený – overte si to s druhou stranou.</div>}
    </div>
  );
}
