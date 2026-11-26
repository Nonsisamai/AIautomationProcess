import "server-only";
import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from "node:crypto";

const VERSION = 1;
let cachedKey: Buffer | null = null;

function key(): Buffer {
  if (cachedKey) return cachedKey;
  const raw = process.env.DATA_ENCRYPTION_KEY?.trim();
  if (raw) {
    const k = Buffer.from(raw, "base64");
    if (k.length === 32 && /^[A-Za-z0-9+/]+={0,2}$/.test(raw)) {
      cachedKey = k; // presne 32 bajtov v base64 (openssl rand -base64 32)
    } else if (raw.length >= 32) {
      cachedKey = Buffer.from(hkdfSync("sha256", raw, "hacik", "data-encryption-passphrase", 32)); // dlhá náhodná fráza
    } else {
      throw new Error("DATA_ENCRYPTION_KEY musí mať aspoň 32 znakov.");
    }
  } else {
    if (process.env.NODE_ENV === "production") throw new Error("Chýba DATA_ENCRYPTION_KEY.");
    const secret = process.env.AUTH_SECRET ?? "dev-only-secret";
    cachedKey = Buffer.from(hkdfSync("sha256", secret, "hacik", "data-encryption", 32));
  }
  return cachedKey;
}

/** AES-256-GCM: [verzia 1B][iv 12B][tag 16B][šifrovaný text] */
export function encrypt(data: Buffer): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const ct = Buffer.concat([cipher.update(data), cipher.final()]);
  return Buffer.concat([Buffer.from([VERSION]), iv, cipher.getAuthTag(), ct]);
}

export function decrypt(blob: Buffer | Uint8Array): Buffer {
  const b = Buffer.from(blob);
  if (b[0] !== VERSION) throw new Error("Neznáma verzia šifrovania");
  const iv = b.subarray(1, 13);
  const tag = b.subarray(13, 29);
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(b.subarray(29)), decipher.final()]);
}

export const encryptText = (s: string) => encrypt(Buffer.from(s, "utf8"));
export const decryptText = (b: Buffer | Uint8Array | null | undefined) => (b ? decrypt(b).toString("utf8") : "");
export const encryptJson = (v: unknown) => encryptText(JSON.stringify(v));
export function decryptJson<T>(b: Buffer | Uint8Array | null | undefined): T | null {
  return b ? (JSON.parse(decryptText(b)) as T) : null;
}

export function sha256Hex(data: Buffer | string) {
  return createHash("sha256").update(data).digest("hex");
}

export function randomToken(bytes = 32) {
  return randomBytes(bytes).toString("base64url");
}

/** Kód potvrdenia, napr. HK-7KQ4-X9PA-2MDW (bez zameniteľných znakov). */
export function certificateCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(12);
  let out = "";
  for (let i = 0; i < 12; i++) out += alphabet[bytes[i] % alphabet.length];
  return `HK-${out.slice(0, 4)}-${out.slice(4, 8)}-${out.slice(8, 12)}`;
}
