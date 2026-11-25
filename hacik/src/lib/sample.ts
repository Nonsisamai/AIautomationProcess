import type { Analysis } from "./ai";

/** Ukážková analýza (stránka /ukazka a lokálny vývoj bez API kľúča). Fiktívna zmluva, fiktívne osoby. */
export const SAMPLE_ANALYSIS: Analysis = {
  is_contract: true,
  contract_type: "Rámcová zmluva o spolupráci (B2B) – živnostník pre nemeckú firmu",
  summary:
    "Živnostník zo Slovenska bude 6 mesiacov vykonávať montáž suchých stavieb na stavbách objednávateľa v Bavorsku. Odmena je 32 € za hodinu, fakturovaná mesačne. Objednávateľ určuje stavbu, pracovný čas a vedúceho čaty. Zmluva sa riadi nemeckým právom a spory rieši súd v Mníchove.",
  parties: [
    { name: "Muster Trockenbau GmbH (fiktívna)", role: "objednávateľ" },
    { name: "Ján Vzorový (fiktívny), SZČO", role: "dodávateľ" },
  ],
  key_terms: [
    { label: "Odmena", value: "32 € / hod. bez DPH" },
    { label: "Splatnosť faktúr", value: "60 dní" },
    { label: "Trvanie", value: "6 mesiacov, automatické predĺženie o 3 mesiace" },
    { label: "Výpoveď", value: "objednávateľ 7 dní, dodávateľ 3 mesiace" },
    { label: "Zmluvná pokuta", value: "5 000 € za každé porušenie mlčanlivosti alebo zákazu konkurencie" },
    { label: "Rozhodné právo", value: "nemecké, súd v Mníchove" },
  ],
  governing_law: "Nemecké právo, príslušný súd v Mníchove",
  traffic_light: "red",
  overall_assessment:
    "Zmluva je výrazne jednostranná v prospech objednávateľa. Najväčšie riziko nie je v pokutách, ale v tom, že spolupráca v tejto podobe môže byť v Nemecku posúdená ako skrytý pracovný pomer – s doplatkami odvodov a pokutami.",
  balance: {
    favors: "other_party",
    explanation:
      "Objednávateľ môže vypovedať za 7 dní, vy až za 3 mesiace. Pokuty a neobmedzená zodpovednosť sú len na vašej strane a faktúry sú splatné až o 60 dní.",
  },
  risks: [
    {
      title: "Riziko zdanlivej samostatnej zárobkovej činnosti (Scheinselbstständigkeit)",
      clause_reference: "čl. 3.1–3.4 (pracovný čas 7:00–16:00, pokyny vedúceho čaty, náradie objednávateľa)",
      severity: "critical",
      affects: "both",
      explanation:
        "Pevný pracovný čas, začlenenie do čaty a jediný objednávateľ sú typické znaky zamestnania. Nemecké úrady môžu spoluprácu prekvalifikovať a žiadať doplatky sociálneho poistenia.",
      suggestion:
        "Upraviť zmluvu tak, aby ste si sami určovali postup a čas, používali vlastné náradie a mohli mať aj iných klientov. Pred nástupom si vybavte formulár A1 a nechajte zmluvu posúdiť advokátom so znalosťou nemeckého práva.",
    },
    {
      title: "Neobmedzená zodpovednosť za škodu",
      clause_reference: "čl. 7.2",
      severity: "high",
      affects: "user",
      explanation: "Zodpovedáte za akúkoľvek škodu vrátane ušlého zisku objednávateľa, bez limitu.",
      suggestion: "Navrhnúť limit, napríklad do výšky odmeny za posledných 12 mesiacov, a overiť si poistenie zodpovednosti.",
    },
    {
      title: "Nevyvážená výpovedná lehota",
      clause_reference: "čl. 9.1",
      severity: "medium",
      affects: "user",
      explanation: "Objednávateľ môže ukončiť spoluprácu za 7 dní, vy až za 3 mesiace.",
      suggestion: "Navrhnúť rovnakú lehotu pre obe strany, napríklad 30 dní.",
    },
    {
      title: "Splatnosť faktúr 60 dní",
      clause_reference: "čl. 5.3",
      severity: "medium",
      affects: "user",
      explanation: "Dva mesiace čakania na peniaze zhoršujú vaše cash-flow.",
      suggestion: "Navrhnúť splatnosť 14 dní alebo zálohy.",
    },
  ],
  missing_clauses: ["Kto hradí ubytovanie a cestovné", "Postup pri akceptácii a reklamácii prác"],
  cross_border_notes: [
    "Pri práci v Nemecku potrebujete formulár A1 zo Sociálnej poisťovne, inak hrozí povinnosť platiť odvody v Nemecku.",
    "Pri dlhšom pobyte posúďte daňovú rezidenciu a riziko stálej prevádzkarne.",
  ],
  questions_for_other_party: [
    "Môžem si určovať pracovný čas a postup práce sám?",
    "Je možné obmedziť zodpovednosť za škodu a skrátiť splatnosť faktúr?",
    "Kto hradí ubytovanie a dopravu na stavbu?",
  ],
  next_steps: [
    "Zatiaľ zmluvu nepodpisujte.",
    "Pošlite druhej strane otázky uvedené vyššie.",
    "Dajte zmluvu posúdiť advokátovi so znalosťou nemeckého práva.",
    "Požiadajte Sociálnu poisťovňu o formulár A1.",
  ],
  lawyer_recommendation: {
    level: "strongly_recommended",
    reason: "Cudzie rozhodné právo a vysoké riziko prekvalifikovania spolupráce na zamestnanie.",
    suggested_specialization: "pracovné a obchodné právo (Nemecko)",
  },
};
