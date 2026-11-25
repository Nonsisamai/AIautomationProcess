import postgres from "postgres";

const email = process.argv[2];
if (!process.env.DATABASE_URL || !email) {
  console.error("Použitie: DATABASE_URL=... node scripts/make-admin.mjs email@domena.sk");
  process.exit(1);
}
const sql = postgres(process.env.DATABASE_URL, { max: 1 });
const rows = await sql`UPDATE users SET role = 'admin' WHERE lower(email) = lower(${email}) RETURNING email`;
console.log(rows.length ? `Používateľ ${rows[0].email} je teraz administrátor.` : "Používateľ sa nenašiel.");
await sql.end();
