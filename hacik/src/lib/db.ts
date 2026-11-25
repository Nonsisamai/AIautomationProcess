import "server-only";
import postgres from "postgres";

declare global {
  // eslint-disable-next-line no-var
  var __hacikSql: postgres.Sql | undefined;
}

function create() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error("Databáza nie je nastavená (chýba DATABASE_URL).");
  return postgres(url, {
    max: 3,
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: false, // kompatibilita s pooled pripojením (PgBouncer)
    onnotice: () => {},
  });
}

/** Lenivo vytvorené pripojenie – aplikácia sa dá zostaviť aj bez databázy. */
export const sql: postgres.Sql = new Proxy((() => {}) as unknown as postgres.Sql, {
  get(_t, prop) {
    const real = (globalThis.__hacikSql ??= create());
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
  apply(_t, _this, args) {
    const real = (globalThis.__hacikSql ??= create());
    return Reflect.apply(real as unknown as (...a: unknown[]) => unknown, real, args);
  },
});

export async function audit(actorId: string | null, action: string, target?: string, meta?: Record<string, unknown>) {
  try {
    await sql`INSERT INTO audit_log (actor_id, action, target, meta) VALUES (${actorId}, ${action}, ${target ?? null}, ${meta ? sql.json(meta as postgres.JSONValue) : null})`;
  } catch (e) {
    console.error("audit log failed", e);
  }
}
