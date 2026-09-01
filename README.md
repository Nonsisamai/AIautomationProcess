# HV Module Coil_1 — Vakuumprotokoll 🌡️

**Webová appka na zápis protokolu o sušení (Trocknung) vysokonapäťového reaktora
`High Voltage Variable Reactor Module Coil_1`.**

Zapisuješ len päť údajov — **dátum, čas merania, napätie, prúd a Enddruck**.
Odpor, teplotu vinutia, dobu ohrevu aj gradient dopočíta appka sama a tie isté
vzorce zapíše aj do vygenerovaného `.xlsx`, takže sa v Exceli ďalej prepočítavajú.

Celá appka je **jeden HTML súbor bez akýchkoľvek závislostí** — vrátane generátora
Excelu (vlastný ZIP + OOXML zapisovač v čistom JavaScripte). Žiadna inštalácia,
žiadny server, žiadna knižnica z internetu.

## Vzorce — presne tie isté ako v pôvodnom protokole

| Stĺpec | Vzorec v Exceli | Čo to je |
|---|---|---|
| **Widerstand** `F` | `=D/E` | odpor vinutia = napätie / prúd |
| **Temperatur** `G` | `=$G$7+((F/$F$7-1)/0,00393)` | teplota vinutia z odporu (α medi) |
| **Dauer Heizen** `C` | `=B(n)-B(n-1)+C(n-1)` | kumulatívna doba ohrevu v rámci bloku |
| **Gradient** `I` | konštanta (0,165 K/min) | zapisovaná hodnota; appka navyše ukazuje aj **skutočný** gradient ΔT/Δt |

`$F$7 = D7/E7` a `$G$7` sú referenčné hodnoty **Daten Start** — dajú sa zmeniť
v sekcii *Objektdaten a referencia*.

Hodnoty appky boli overené proti pôvodnému zošitu: pre všetkých 43 doterajších
meraní vychádza **Widerstand aj Temperatur na 6 desatinných miest identicky**.

## Jazyky 🇸🇰 🇬🇧 🇩🇪

Celá appka je v **slovenčine, angličtine a nemčine** — prepína sa vlajkou v hlavičke.
Pri prvom otvorení si jazyk vyberie podľa nastavenia prehliadača, potom si pamätá tvoju voľbu.

Prekladá sa naozaj všetko vrátane hlášok, názvov stĺpcov aj popisov grafov. Mení sa
aj formát čísel a dátumov (`43,7 °C` v SK/DE, `43.7 °C` v EN) a oddeľovač v CSV.

> **Vygenerovaný `.xlsx` je ale vždy nemecký** — *Spannung, Strom, Widerstand,
> Temperatur, Enddruck, Dauer Heizen*. Hotový protokol je nemecký dokument
> a musí zostať rovnaký bez ohľadu na to, v akom jazyku ho niekto vypĺňal.

## Čo appka vie

- **Zápis merania** — päť polí, hneď vidíš dopočítaný odpor, teplotu, dobu ohrevu a gradient.
- **Protokol v tabuľke** — zoskupený do blokov (dní / sušení) rovnako ako v Exceli;
  biele polia sa dajú kedykoľvek prepísať, sivé sa prepočítajú samy.
- **Grafy** — teplota vinutia a Enddruck v čase, s krížikom a bublinou pri prejdení myšou.
- **Export do Excelu** — `.xlsx` s rovnakým rozložením, zlúčenými hlavičkami,
  formátmi buniek a **živými vzorcami**.
- **Prepojenie so súborom na sieti** — appka prepíše `.xlsx` priamo na sieťovom disku
  pri každej zmene (viď nižšie).
- **Tri jazyky** — slovenčina, angličtina, nemčina; prepínač s vlajkami v hlavičke.
- CSV export, JSON záloha, tlačová podoba protokolu, svetlý aj tmavý režim.
- Dáta sa priebežne ukladajú v prehliadači, takže sa nič nestratí pri zatvorení okna.

## Dva režimy — vyber si podľa toho, čo potrebuješ

| | **A. Server v domácej sieti** | **B. Len prehliadač** |
|---|---|---|
| Mobil / tablet | ✅ áno, hocijaký | ❌ nie |
| Zápis na sieťový disk | ✅ v reálnom čase | ✅ ale len Chrome/Edge na PC |
| Spoločný protokol pre viac zariadení | ✅ áno | ❌ každé má svoje |
| Treba niečo spustiť | áno, `node server.mjs` | nie |

> **Prečo to na mobile inak nejde:** prehliadač na telefóne principiálne nemá prístup
> k súborom na sieťovom disku. *File System Access API* (režim B) existuje len
> v Chrome a Edge **na počítači**. Preto režim A — appku aj zápis obsluhuje malý
> server doma a telefón sa naň len pripojí.

---

## A. Server v domácej sieti (mobil + zápis v reálnom čase)

Potrebuješ jeden počítač alebo NAS, ktorý beží — ideálne ten, čo je aj tak stále zapnutý.
Stačí **Node.js 18+**, žiadne `npm install`.

```bash
# Windows — priamo na UNC cestu, netreba ani mapovať jednotku
set PROTOKOL_DIR=\\NAS\Protokoly\Trocknung
set PROTOKOL_TOKEN=zvol-si-heslo
node server.mjs

# Linux / NAS (Synology, Raspberry Pi…)
PROTOKOL_DIR=/volume1/protokoly/trocknung PROTOKOL_TOKEN=zvol-si-heslo node server.mjs
```

Server vypíše adresy, na ktorých počúva:

```
  Otvor v prehliadači (aj na mobile na tej istej WiFi):
    http://localhost:8080
    http://192.168.1.20:8080
```

Tú druhú adresu zadaj do prehliadača na mobile — musí byť na tej istej WiFi. Hotovo.

**Čo server robí pri každej zmene:**

- zapíše `protokol.json` a `.xlsx` do nastaveného priečinka — cez dočasný súbor
  a premenovanie, takže pri výpadku prúdu neostane polovičný súbor
- raz za hodinu odloží snímku protokolu do podpriečinka `historia/`
- protokol je **spoločný pre všetky zariadenia** — čo zapíšeš na mobile pri reaktore,
  vidíš o pár sekúnd na počítači v kancelárii
- ak by dve zariadenia zapísali naraz, appka to zachytí a spýta sa,
  ktorá verzia platí (neprepíše ticho nič)

Nastavenie sa dá dať aj do súboru — skopíruj `server.config.example.json`
na `server.config.json` a uprav. Ten súbor je v `.gitignore`, lebo obsahuje heslo.

### Aby to bežalo stále

- **Windows:** Správca úloh → *Vytvoriť úlohu* → spustiť pri prihlásení, program `node`,
  argument `server.mjs`, *Spustiť, aj keď používateľ nie je prihlásený*.
- **Linux / NAS:** služba v `systemd`, alebo `pm2 start server.mjs`.

---

## B. Len prehliadač, bez servera (počítač)

Otvor `index.html`, klikni **Prepojiť súbor…** a vyber `.xlsx` na sieťovom disku.
Prehliadač si raz vypýta povolenie na zápis a odvtedy sa súbor prepisuje pri každej
zmene. Prepojenie prežije aj zatvorenie prehliadača — stačí **Obnoviť prístup**.

Funguje v **Chrome a Edge**. Sieťový priečinok si najprv pripoj ako jednotku
(*Tento počítač → Pripojiť sieťovú jednotku*, napr. `\\NAS\Protokoly` ako `Z:`) —
prehliadač neprijme cestu napísanú ako text.

Vo Firefoxe a Safari appka súbor stiahne; v sekcii *Náhradná cesta* si vieš
vygenerovať `.bat`, ktorý ho z `Downloads` prekopíruje na UNC cestu.

---

## Bezpečnosť

Protokol obsahuje meno zákazníka a čísla zákaziek, takže:

- **Repozitár drž súkromný.** Appka sa dá používať aj bez GitHub Pages —
  v režime A ju servíruje tvoj server doma.
- **Nedávaj to na verejné GitHub Pages** s predvyplnenou hlavičkou a meraniami.
  Ak by si chcel verejnú stránku, najprv vyprázdni `DEFAULT_STATE` v `index.html`
  a nepridávaj `data/protokol-doterajsie-merania.json`.
- **Nastav `PROTOKOL_TOKEN`.** Bez neho môže zapisovať ktokoľvek, kto sa dostane
  na tvoju WiFi. S ním sa appka raz spýta na heslo a zapamätá si ho.
- **Neotváraj port do internetu.** Žiadne presmerovanie portov na routeri.
  Server má počúvať len v domácej sieti. Ak to potrebuješ zvonku, použi VPN
  do domácej siete (väčšina routerov to vie), nie verejný port.
- Server nepúšťa von ani jeden bajt — appka nenačítava nič z internetu
  a odpovede majú `Content-Security-Policy`, ktorá to aj vynucuje.
- Prístup k `.xlsx` na disku riadia práva na NAS — tam to nechaj na existujúce
  zdieľanie, appka nič neobchádza.
- Heslo chodí po domácej sieti nezašifrované (`http://`). V domácej sieti je to
  primerané; nie je to heslo do ničoho iného, tak ho ani nikde inde nepoužívaj.

## Doterajšie merania

V `data/protokol-doterajsie-merania.json` je **43 meraní z pôvodného protokolu**
(5. 6. – 1. 9. 2026, 9 blokov). Ak ich chceš mať v appke, klikni
**Obnoviť zo zálohy** a vyber tento súbor. Ak začínaš s čistým protokolom,
súbor jednoducho ignoruj.

## Ako to spustiť

- **S mobilom a zápisom na sieť:** `node server.mjs` — viď režim A vyššie.
- **Len rýchlo pozrieť:** otvor `index.html` v prehliadači. Počíta a exportuje
  rovnako, len sa neprepája na sieťový disk (cez `file://` to prehliadače blokujú).
