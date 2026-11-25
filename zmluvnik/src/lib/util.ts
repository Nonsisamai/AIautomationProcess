import { createHash, randomBytes } from "node:crypto";

export function sha256Hex(data: Buffer | string) {
  return createHash("sha256").update(data).digest("hex");
}

/** Kód certifikátu, napr. ZM-7KQ4-X9PA-2MDW (bez zameniteľných znakov). */
export function certificateCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(12);
  let out = "";
  for (let i = 0; i < 12; i++) out += alphabet[bytes[i] % alphabet.length];
  return `ZM-${out.slice(0, 4)}-${out.slice(4, 8)}-${out.slice(8, 12)}`;
}

export function isUuid(v: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
}
