import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';

// Das Kind aktualisiert „Wo sind wir gerade?“
export async function POST(req) {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const { id, aktuell } = await req.json().catch(() => ({}));
  if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) return fehler('Ungültig');
  await db()`update buecher set aktuell = ${String(aktuell || '').slice(0, 200)}, aktualisiert_am = now() where id = ${id} and kind_id = ${k.id}`;
  return json({ ok: true });
}
