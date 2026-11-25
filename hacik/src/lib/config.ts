export const TERMS_VERSION = "2026-11-25";

function num(v: string | undefined, fallback: number) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export const config = {
  appName: "Háčik",
  tagline: "Nájdeme háčik v zmluve skôr, než ju podpíšete.",
  appUrl: (process.env.APP_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL?.replace(/^/, "https://") ?? "http://localhost:3000").replace(/\/$/, ""),
  platformReviewFeeCents: num(process.env.PLATFORM_REVIEW_FEE_CENTS, 1490),
  freeChecksPerDay: num(process.env.FREE_CHECKS_PER_DAY, 3),
  globalChecksPerDay: num(process.env.GLOBAL_CHECKS_PER_DAY, 300),
  documentRetentionDays: num(process.env.DOCUMENT_RETENTION_DAYS, 90),
  maxUploadBytes: 4 * 1024 * 1024,
  aiModel: "claude-opus-5-5",
  aiEffort: (process.env.AI_EFFORT as "low" | "medium" | "high" | "xhigh" | "max" | undefined) ?? "high",
  operator: {
    name: process.env.OPERATOR_NAME ?? "[obchodné meno prevádzkovateľa]",
    id: process.env.OPERATOR_ID ?? "[IČO]",
    address: process.env.OPERATOR_ADDRESS ?? "[sídlo]",
    email: process.env.OPERATOR_EMAIL ?? "[kontakt@domena.sk]",
    register: process.env.OPERATOR_REGISTER ?? "[zápis v obchodnom/živnostenskom registri]",
  },
};

export const features = {
  db: () => Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL),
  ai: () => Boolean(process.env.ANTHROPIC_API_KEY) || (process.env.AI_MOCK === "1" && process.env.NODE_ENV !== "production"),
  aiMock: () => process.env.AI_MOCK === "1" && process.env.NODE_ENV !== "production",
  stripe: () => Boolean(process.env.STRIPE_SECRET_KEY),
  stripeTest: () => (process.env.STRIPE_SECRET_KEY ?? "").startsWith("sk_test_"),
  email: () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
};

export { JURISDICTIONS, USER_ROLES, VERDICTS, BARS, REQUEST_STATUS, euro, dateSk, dayOnly } from "./labels";
