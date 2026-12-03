import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { lerntag, speichern } from '@/lib/lerntag';

// Kind: eine gespeicherte Unterlage für heute als Lernmaterial bereitlegen
export async function POST(req) {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const { id } = await req.json().catch(() => ({}));
  if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) return fehler('Ungültig');
  const [d] = await db()`select fach, titel, inhalt from dokumente where id = ${id} and kind_id = ${k.id}`;
  if (!d) return fehler('Nicht gefunden', 404);
  const t = await lerntag(k.id);
  const titel = `${d.fach}: ${d.titel}`.slice(0, 80);
  t.material = [...(t.material || []).filter((m) => m.titel !== titel), { titel, dokId: id, inhalt: d.inhalt.slice(0, 12000) }].slice(-3);
  await speichern(t);
  return json({ titel });
}
