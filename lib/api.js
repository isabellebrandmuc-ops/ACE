'use client';
export async function api(pfad, daten, methode) {
  const r = await fetch(pfad, {
    method: methode || (daten ? 'POST' : 'GET'),
    headers: daten ? { 'Content-Type': 'application/json' } : undefined,
    body: daten ? JSON.stringify(daten) : undefined
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.fehler || 'Etwas ist schiefgelaufen.'); e.status = r.status; throw e; }
  return j;
}
