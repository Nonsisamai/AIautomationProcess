"use client";
import { useState } from "react";

export default function HashCompare({ expected }: { expected: string }) {
  const [result, setResult] = useState<null | boolean>(null);
  const [name, setName] = useState("");
  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setName(f.name);
    const digest = await crypto.subtle.digest("SHA-256", await f.arrayBuffer());
    const hex = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    setResult(hex === expected);
  }
  return (
    <div className="card form">
      <label>Porovnajte so súborom, ktorý ste dostali
        <input type="file" onChange={onFile} />
        <span className="hint">Súbor sa nikam neodosiela – odtlačok sa vypočíta priamo vo vašom prehliadači.</span>
      </label>
      {result === true && <div className="alert ok mt0">✔ Súbor „{name}“ je totožný s dokumentom, ktorý advokát posúdil.</div>}
      {result === false && <div className="alert error mt0">✖ Súbor „{name}“ sa líši od posúdeného dokumentu. Mohol byť zmenený – vyžiadajte si od druhej strany presne ten súbor, ku ktorému bolo potvrdenie vydané.</div>}
    </div>
  );
}
