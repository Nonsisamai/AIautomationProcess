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

## Čo appka vie

- **Zápis merania** — päť polí, hneď vidíš dopočítaný odpor, teplotu, dobu ohrevu a gradient.
- **Protokol v tabuľke** — zoskupený do blokov (dní / sušení) rovnako ako v Exceli;
  biele polia sa dajú kedykoľvek prepísať, sivé sa prepočítajú samy.
- **Grafy** — teplota vinutia a Enddruck v čase, s krížikom a bublinou pri prejdení myšou.
- **Export do Excelu** — `.xlsx` s rovnakým rozložením, zlúčenými hlavičkami,
  formátmi buniek a **živými vzorcami**.
- **Prepojenie so súborom na sieti** — appka prepíše `.xlsx` priamo na sieťovom disku
  pri každej zmene (viď nižšie).
- CSV export, JSON záloha, tlačová podoba protokolu, svetlý aj tmavý režim.
- Dáta sa priebežne ukladajú v prehliadači, takže sa nič nestratí pri zatvorení okna.

## Prepojenie so sieťovým diskom (domáca sieť)

Appka vie prepísať Excel priamo na sieti — bez sťahovania a kopírovania.

1. V Prieskumníkovi pripoj sieťový priečinok ako disk:
   **Tento počítač → Pripojiť sieťovú jednotku**, napr. `\\NAS\Protokoly` ako `Z:`.
2. V appke klikni **Prepojiť súbor…** a vyber (alebo vytvor) cieľový `.xlsx` na `Z:\…`.
3. Prehliadač si raz vypýta povolenie na zápis. Od tej chvíle sa súbor na sieti
   prepisuje automaticky pri každej zmene.
4. Po zatvorení prehliadača si appka prepojenie pamätá — stačí kliknúť **Obnoviť prístup**.

> Priame prepojenie používa *File System Access API* — funguje v **Chrome a Edge**.
> Vo Firefoxe a Safari appka súbor stiahne; v sekcii *Náhradná cesta* si vieš
> vygenerovať `.bat`, ktorý ho z priečinka `Downloads` prekopíruje na UNC cestu.

Prehliadač z bezpečnostných dôvodov nevie zapisovať na `\\server\zdielanie` zadané
ako text — preto ten krok s pripojením sieťovej jednotky. Je to jednorazová vec.

## Doterajšie merania

V `data/protokol-doterajsie-merania.json` je **43 meraní z pôvodného protokolu**
(5. 6. – 1. 9. 2026, 9 blokov). Ak ich chceš mať v appke, klikni
**Obnoviť zo zálohy** a vyber tento súbor. Ak začínaš s čistým protokolom,
súbor jednoducho ignoruj.

## Ako to spustiť

Otvor `index.html` v prehliadači. To je všetko.

Pre prepojenie so sieťovým súborom je lepšie appku otvoriť cez `https://`
(GitHub Pages) alebo z lokálneho servera — cez `file://` niektoré prehliadače
prístup k súborom blokujú.

## Ako to zverejniť ako link (GitHub Pages)

1. V repozitári choď do **Settings → Pages**
2. V časti **Build and deployment** vyber **Deploy from a branch**
3. Zvoľ vetvu s týmto súborom a priečinok **/ (root)**, ulož
4. O minútu-dve bude stránka dostupná na `https://<užívateľ>.github.io/<repozitár>/`
