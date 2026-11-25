# Háčik

**Nájdeme háčik v zmluve skôr, než ju podpíšete.**

Webová aplikácia (na mobile sa dá pridať na plochu ako appka) na kontrolu zmlúv:

1. **AI semafor** – Claude analyzuje zmluvu (PDF, fotky strán spojené v telefóne do PDF, alebo text): riziká bod po bode, vyváženosť pre obe strany, kľúčové podmienky, cezhraničné riziká (napr. Scheinselbstständigkeit), otázky pre druhú stranu, ďalšie kroky a odporúčanie, či treba advokáta.
2. **Ponuky advokátov** – overení advokáti vidia len anonymizovaný prehľad a pošlú pevnú cenu a termín.
3. **Výber advokáta** – klient súhlasí so sprístupnením a zaplatí paušálny poplatok platformy (Stripe; bez kľúčov beží pilotný režim bez poplatkov). Odmenu advokáta platí **priamo advokátovi**.
4. **Správy, stanovisko, potvrdenie** – šifrované správy, stanovisko advokáta a voliteľné potvrdenie viazané na SHA-256 odtlačok dokumentu, overiteľné na `/overenie/<kód>`.
5. **Administrácia** – metriky (konverzia, náklady na AI, poplatky), schvaľovanie advokátov, vrátenie poplatku, odkazy na obnovu hesla, rušenie potvrdení.

## Architektúra

| Oblasť | Riešenie |
|---|---|
| Aplikácia | Next.js 16 (App Router, server actions), Node.js 22 |
| Databáza | PostgreSQL (Neon, Frankfurt), verzované migrácie v `db/migrations`, spúšťajú sa pri každom builde |
| AI | Claude API (`claude-opus-5-5`, štruktúrovaný výstup, streamovanie), spracovanie na pozadí cez `after()` s frontou a opakovaním pri preťažení |
| Šifrovanie | AES-256-GCM v aplikácii pre dokumenty, analýzy, správy a stanoviská (`DATA_ENCRYPTION_KEY`) |
| Prihlásenie | e-mail + heslo (bcrypt), JWT cookie s verziou relácie (zmena hesla odhlási ostatné zariadenia) |
| Ochrana | limity pokusov v DB (prihlásenie, registrácia, analýzy), denný strop AI kontrol, kontrola pôvodu požiadaviek, audit prístupov k dokumentom |
| Platby | Stripe Checkout + webhook + overenie po návrate (funguje aj bez webhooku), vrátenie poplatku z administrácie |
| Údržba | Vercel Cron denne: mazanie originálov po 90 dňoch, upratovanie |
| E-maily | Resend (voliteľné); vždy aj upozornenia v aplikácii |

## Lokálne spustenie

```bash
npm install
cp .env.example .env.local   # vyplňte aspoň DATABASE_URL, AUTH_SECRET, DATA_ENCRYPTION_KEY
npm run db:migrate
npm run dev                  # bez API kľúča nastavte AI_MOCK=1 (ukážková analýza)
```

Prvý administrátor: nastavte `ADMIN_SETUP_TOKEN`, zaregistrujte sa a otvorte `/admin/setup?kod=<token>`.

## Nasadenie (Vercel + Neon)

1. Vercel projekt s *Root Directory* `hacik`, región funkcií `fra1` (je vo `vercel.json`).
2. Storage → Create Database → **Neon** (Frankfurt) → pripojiť k projektu (nastaví `DATABASE_URL`).
3. Premenné prostredia: `AUTH_SECRET`, `DATA_ENCRYPTION_KEY`, `ANTHROPIC_API_KEY`, `APP_URL`, `ADMIN_SETUP_TOKEN`, `CRON_SECRET`, `OPERATOR_*`; voliteľne `STRIPE_*`, `RESEND_API_KEY`, `EMAIL_FROM`.
4. Redeploy – migrácie sa spustia automaticky.

> ⚠️ `DATA_ENCRYPTION_KEY` si bezpečne zálohujte. Bez neho sa uložené dokumenty a analýzy nedajú prečítať.

## Právne
Texty `/podmienky`, `/ochrana-udajov` a `/podmienky-advokati` sú návrhy na pilotnú prevádzku. Pred ostrým spustením ich musí skontrolovať advokát. Podrobný právny a obchodný plán je v samostatnom dokumente.
