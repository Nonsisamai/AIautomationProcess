# Zmluvník – MVP

Webová aplikácia (funguje aj ako aplikácia na mobile – PWA) na kontrolu zmlúv pred podpisom:

1. **AI semafor** – Claude analyzuje zmluvu (PDF, fotka alebo text): riziká bod po bode, vyváženosť pre obe strany, cezhraničné upozornenia (napr. Scheinselbstständigkeit), otázky pre druhú stranu a odporúčanie, či treba advokáta.
2. **Cenové ponuky advokátov** – overení advokáti vidia len anonymizovaný prehľad a pošlú pevnú cenu a termín.
3. **Výber advokáta** – klient zaplatí platforme paušálny poplatok (Stripe). Odmenu advokáta platí **priamo advokátovi**.
4. **Stanovisko + certifikát** – advokát odovzdá posúdenie a môže vydať certifikát viazaný na SHA-256 odtlačok dokumentu. Druhá strana si na `/overenie/<kód>` overí, že ide o ten istý súbor (výpočet prebieha v prehliadači).

## Právny dizajn (prečo je to postavené takto)

| Riziko | Riešenie v aplikácii |
|---|---|
| Delenie odmeny s neadvokátom / platenie za klienta | Platforma nemá províziu z odmeny advokáta. Klient platí paušálny poplatok za technickú službu, advokát fakturuje sám. |
| Neoprávnené poskytovanie právnych služieb | AI výstup je informačný, nikdy netvrdí „zmluva je v poriadku“. Verdikt a certifikát vydáva len advokát vlastným menom. |
| Mlčanlivosť a GDPR | Dokument vidí len vlastník. Advokátovi sa sprístupní až po výslovnom súhlase klienta. Klient môže všetko vymazať. |
| Overenie advokátov | Registrácia s evidenčným číslom, administrátor schvaľuje po kontrole na sak.sk. |
| Zneužitie certifikátu | Certifikát je viazaný na odtlačok konkrétneho súboru a dá sa zrušiť (`revoked_at`). |
| Prompt injection v zmluve | Systémový prompt považuje dokument len za údaje. |

⚠️ **Pred spustením:** dajte skontrolovať `/podmienky`, `/ochrana-udajov` a celý model platieb advokátovi alebo Slovenskej advokátskej komore. Texty sú označené ako NÁVRH.

## Technológie
Next.js 16 (App Router), PostgreSQL, Claude API (`claude-opus-5-5`, štruktúrovaný výstup), Stripe Checkout, vlastné prihlásenie (bcrypt + JWT cookie).

## Lokálne spustenie

```bash
cd zmluvnik
npm install
cp .env.example .env.local      # vyplňte DATABASE_URL, AUTH_SECRET, ANTHROPIC_API_KEY
npm run db:migrate              # potrebuje DATABASE_URL v prostredí
npm run dev
```
Bez API kľúča môžete nastaviť `AI_MOCK=1` (funguje len vo vývojovom režime, vráti ukážkovú analýzu).

Prvého administrátora vytvoríte tak, že sa zaregistrujete a spustíte:
`DATABASE_URL=... npm run db:make-admin vas@email.sk`

## Nasadenie online (odporúčané: Vercel + Neon, región EÚ)

1. **Databáza:** vytvorte projekt na [neon.tech](https://neon.tech) v regióne *Frankfurt (eu-central-1)*. Skopírujte connection string.
2. **Schéma:** `DATABASE_URL="<neon url>" npm run db:migrate`
3. **Vercel:** importujte repozitár, *Root Directory* = `zmluvnik`, región funkcií `fra1`.
4. **Premenné prostredia vo Verceli:** `DATABASE_URL`, `AUTH_SECRET` (`openssl rand -base64 48`), `ANTHROPIC_API_KEY`, `APP_URL` (napr. `https://zmluvnik.sk`), `OPERATOR_*`.
5. **Platby (voliteľné):** v Stripe vytvorte webhook na `https://<doména>/api/stripe/webhook` s udalosťou `checkout.session.completed`. Doplňte `STRIPE_SECRET_KEY` a `STRIPE_WEBHOOK_SECRET`. Bez nich beží platba v DEMO režime (nič sa neúčtuje).
6. Zaregistrujte sa, spravte sa adminom (`db:make-admin`), pozvite prvých advokátov.

Náklady na začiatok: Vercel Hobby/Pro (0–20 $/mes.), Neon Free, Claude API približne 0,05–0,30 € za jednu analýzu zmluvy.

## Obmedzenia MVP / ďalšie kroky
- Súbory do 4 MB (limit Vercelu). Väčšie súbory budú vyžadovať úložisko (napr. Vercel Blob / S3 v EÚ).
- Chýba: e-mailové notifikácie, reset hesla, chat klient ↔ advokát, lacnejšia kontrola dodatkov, predplatné pre advokátov, automatické mazanie po 12 mesiacoch (cron).
- Natívne aplikácie (Android/iOS) až po overení dopytu. Dovtedy sa web dá „nainštalovať“ na plochu telefónu.
