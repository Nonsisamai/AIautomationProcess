// Popisy a formátovanie – bezpečné aj pre klientske komponenty (žiadne premenné prostredia).

export const JURISDICTIONS: Record<string, string> = {
  SK: "Slovensko",
  CZ: "Česko",
  DE: "Nemecko",
  AT: "Rakúsko",
  OTHER: "Iná krajina / neviem",
};

export const USER_ROLES: Record<string, string> = {
  contractor: "Dodávateľ / živnostník (SZČO)",
  client: "Objednávateľ / odberateľ",
  employee: "Zamestnanec",
  employer: "Zamestnávateľ",
  tenant: "Nájomca",
  landlord: "Prenajímateľ",
  buyer: "Kupujúci",
  seller: "Predávajúci",
  borrower: "Dlžník / úverovaný",
  other: "Iná rola",
};

export const VERDICTS: Record<string, string> = {
  suitable: "Zmluva je vhodná na podpis",
  suitable_with_changes: "Vhodná po zapracovaní úprav",
  not_recommended: "Neodporúčam podpísať",
};

export const BARS: Record<string, string> = {
  SAK: "Slovenská advokátska komora",
  CAK: "Česká advokátní komora",
  RAK: "Rechtsanwaltskammer (DE)",
  OERAK: "Österreichischer Rechtsanwaltskammertag",
};

export const REQUEST_STATUS: Record<string, string> = {
  open: "Čaká sa na ponuky advokátov",
  awaiting_payment: "Čaká sa na úhradu poplatku",
  in_progress: "Advokát pracuje na posúdení",
  delivered: "Posúdenie je hotové",
  cancelled: "Zrušené",
};

export function euro(cents: number) {
  return new Intl.NumberFormat("sk-SK", { style: "currency", currency: "EUR" }).format(cents / 100);
}

export function dateSk(d: Date | string) {
  return new Intl.DateTimeFormat("sk-SK", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Bratislava" }).format(new Date(d));
}

export function dayOnly(d: Date | string) {
  return new Intl.DateTimeFormat("sk-SK", { dateStyle: "medium", timeZone: "Europe/Bratislava" }).format(new Date(d));
}
