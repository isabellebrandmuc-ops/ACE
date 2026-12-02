// Läuft beim Start des Servers: legt die Datenbanktabellen an bzw. aktualisiert sie.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (!process.env.DATABASE_URL && !process.env.POSTGRES_URL) return;
  try { const { schemaBereit } = await import('./lib/db'); await schemaBereit(); }
  catch (e) { console.error('Datenbank konnte nicht eingerichtet werden:', e.message); }
}
