# Difúzia naživo 🌀

**Interaktívna real-time vizualizácia toho, ako difúzne modely (Stable Diffusion, DALL·E, Midjourney…) generujú dáta z čistého šumu.**

Celá stránka je **jeden HTML súbor bez akýchkoľvek závislostí** — všetka difúzna matematika (DDPM) sa počíta naživo v prehliadači. Žiadne video, žiadne predpočítané animácie.

## Čo tam nájdeš

1. **Difúzia na rozdelení bodov** — stovky častíc sa v reálnom čase zašumujú (dopredný proces) alebo skladajú z čistého šumu do tvaru (spätný proces / generovanie). Voliteľné tvary (špirála, polmesiace, srdce, zhluky), plán šumu (kosínusový / lineárny), počet krokov T, rýchlosť, smerové pole odšumovania a stopy častíc.
2. **Graf plánu šumu** — živý graf ᾱₜ a σₜ so značkou aktuálneho kroku a tooltipom.
3. **Vysvetlenie v 4 krokoch** — dáta → dopredný proces → učenie → generovanie.
4. **Difúzia na obrázku** — ten istý algoritmus na obrázku 96×96: sleduj, ako spätný proces z čistého šumu najprv „uhádne“ kompozíciu a farby a detaily doostrí až na konci.

## Matematika

- Dopredný proces: `x_t = √(1−β_t)·x_{t−1} + √β_t·ε` (skutočný Markovov reťazec, krok po kroku)
- Spätný proces (ancestral sampling, DDPM — Ho, Jain & Abbeel 2020): `x_{t−1} = (x_t − β_t/√(1−ᾱ_t)·ε̂)/√α_t + √β̃_t·z`
- `ε̂` sa počíta z **presného skóre** ∇log pₜ(x) gaussovskej zmesi nad cieľovými dátami — presne tej funkcie, ktorú sa skutočný difúzny model učí aproximovať neurónovou sieťou
- Kosínusový plán šumu podľa Nichol & Dhariwal (2021), lineárny podľa pôvodného DDPM

## Ako to spustiť

Otvor `index.html` v prehliadači. To je všetko.

## Ako to zverejniť ako link (GitHub Pages)

1. V repozitári choď do **Settings → Pages**
2. V časti **Build and deployment** vyber **Deploy from a branch**
3. Zvoľ vetvu s týmto súborom a priečinok **/ (root)**, ulož
4. O minútu-dve bude stránka dostupná na `https://<užívateľ>.github.io/<repozitár>/`

---

## Háčik – kontrola zmlúv
Aplikácia na kontrolu zmlúv s AI a overením advokátom je v priečinku [`hacik/`](hacik/README.md).
