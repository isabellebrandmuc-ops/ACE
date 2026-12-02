import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { eigeneFamilie, kindVonFamilie } from '@/lib/zugriff';
import { erstelleBericht, wochenStart } from '@/lib/wochenbericht';

export const maxDuration = 60;

async function laden(params) {
  const fid = await eigeneFamilie();
  if (!fid) return [null, fehler('Nicht angemeldet', 401)];
  const k = await kindVonFamilie(fid, (await params).id);
  if (!k) return [null, fehler('Nicht gefunden', 404)];
  return [k, null];
}
export async function GET(req, { params }) {
  const [k, err] = await laden(params); if (err) return err;
  const berichte = await db()`select woche, inhalt, erstellt_am, gemailt_am from wochenberichte where kind_id = ${k.id} order by woche desc limit 12`;
  return json({ berichte });
}
export async function POST(req, { params }) {
  const [k, err] = await laden(params); if (err) return err;
  const [alt] = await db()`select erstellt_am from wochenberichte where kind_id = ${k.id} and woche = ${wochenStart()}`;
  if (alt && Date.now() - new Date(alt.erstellt_am).getTime() < 3 * 3600000) return fehler('Der Bericht dieser Woche wurde gerade erst erstellt. In ein paar Stunden geht es wieder.', 429);
  try { const inhalt = await erstelleBericht(k); return json({ inhalt }); }
  catch (e) { console.error(e); return fehler('Der Bericht konnte gerade nicht erstellt werden.', 502); }
}
