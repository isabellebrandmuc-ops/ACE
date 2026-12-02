// Legt die Tabellen an: npm run db:setup (liest DATABASE_URL aus der Umgebung oder .env.local)
import fs from 'node:fs';
import postgres from 'postgres';
for (const f of ['.env.local', '.env']) {
  if (fs.existsSync(f)) for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}
if (!process.env.DATABASE_URL) { console.error('DATABASE_URL fehlt.'); process.exit(1); }
const local = /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL);
const sql = postgres(process.env.DATABASE_URL, { ssl: local ? false : 'require', prepare: false });
await sql.unsafe(fs.readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
console.log('Datenbank ist eingerichtet.');
await sql.end();
