export const config = {
  appName: "Zmluvník",
  appUrl: (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  platformReviewFeeCents: Number(process.env.PLATFORM_REVIEW_FEE_CENTS ?? 1490),
  freeChecksPerDay: Number(process.env.FREE_CHECKS_PER_DAY ?? 3),
  stripeEnabled: Boolean(process.env.STRIPE_SECRET_KEY),
  maxUploadBytes: 4 * 1024 * 1024, // Vercel limit tela požiadavky je ~4,5 MB
  operator: {
    name: process.env.OPERATOR_NAME ?? "[Obchodné meno prevádzkovateľa]",
    id: process.env.OPERATOR_ID ?? "[IČO]",
    address: process.env.OPERATOR_ADDRESS ?? "[Sídlo]",
    email: process.env.OPERATOR_EMAIL ?? "[kontakt@domena.sk]",
  },
};

export const JURISDICTIONS: Record<string, string> = {
  SK: "Slovensko",
  CZ: "Česko",
  DE: "Nemecko",
  AT: "Rakúsko",
  OTHER: "Iná / neviem",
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

export function euro(cents: number) {
  return new Intl.NumberFormat("sk-SK", { style: "currency", currency: "EUR" }).format(cents / 100);
}

export function dateSk(d: Date | string) {
  return new Intl.DateTimeFormat("sk-SK", { dateStyle: "medium", timeStyle: "short" }).format(new Date(d));
}
