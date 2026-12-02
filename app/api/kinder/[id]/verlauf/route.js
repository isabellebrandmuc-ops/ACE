import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { eigeneFamilie, kindVonFamilie } from '@/lib/zugriff';

export async function GET(req, { params }) {
  const fid = await eigeneFamilie();
  if (!fid) return fehler('Nicht angemeldet', 401);
  const k = await kindVonFamilie(fid, (await params).id);
  if (!k) return fehler('Nicht gefunden', 404);
  const tage = await db()`select tag, auswertung as analyse, erledigt, abschluss, jsonb_array_length(chat) as nachrichten from lerntage where kind_id = ${k.id} order by tag desc limit 60`;
  const [v] = await db()`select count(*)::int as alle, count(*) filter (where kasten >= 4)::int as sicher from vokabeln where kind_id = ${k.id}`;
  return json({ tage, vokabeln: v });
}
