import postgres from "postgres";

declare global {
  // eslint-disable-next-line no-var
  var __sql: postgres.Sql | undefined;
}

function create() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Chýba premenná prostredia DATABASE_URL");
  return postgres(url, { max: 5, idle_timeout: 20, prepare: false });
}

export const sql: postgres.Sql = globalThis.__sql ?? (globalThis.__sql = create());
