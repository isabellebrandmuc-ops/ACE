import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { heute, plusTage, INTERVALLE } from '@/lib/zeit';

export async function POST(req) {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const { id, gewusst } = await req.json().catch(() => ({}));
  if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) return fehler('Ungültig');
  const [v] = await db()`select kasten from vokabeln where id = ${id} and kind_id = ${k.id}`;
  if (!v) return fehler('Nicht gefunden', 404);
  const kasten = gewusst ? Math.min(5, v.kasten + 1) : 0;
  const faellig = gewusst ? plusTage(heute(), INTERVALLE[kasten]) : heute();
  await db()`update vokabeln set kasten = ${kasten}, faellig = ${faellig}, zuletzt_geuebt = ${heute()} where id = ${id}`;
  return json({ kasten, faellig });
}
