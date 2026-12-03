import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { eigeneFamilie, kindVonFamilie, aktuellesKind } from '@/lib/zugriff';
import { verbrauche } from '@/lib/limit';
import { ki, MODELL, SEITEN_PROMPT, DOK_META_PROMPT, textAus, jsonAlle } from '@/lib/ai';
import { pdfTeil } from '@/lib/pdf';

export const maxDuration = 60;
const PRO_SCHRITT = 4;

// Liest die nächsten Seiten eines eingescannten PDFs. Der Browser ruft das so lange auf, bis „fertig“ kommt.
export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const kid = new URL(req.url).searchParams.get('kind');
  const fid0 = await eigeneFamilie();
  let k, fid, von;
  if (fid0 && kid) { k = await kindVonFamilie(fid0, kid); fid = fid0; von = 'eltern'; }
  else { k = await aktuellesKind(); fid = k?.familie_id; von = 'kind'; }
  if (!k) return fehler('Nicht angemeldet', 401);
  if (!/^[0-9a-f-]{36}$/i.test(String(body.id || ''))) return fehler('Ungültig');
  const [d] = await db()`select id, fach, art, titel, seiten, gelesen, status, quelle, inhalt from dokumente where id = ${body.id} and kind_id = ${k.id}`;
  if (!d) return fehler('Nicht gefunden', 404);
  if (d.status === 'fertig') return json({ gelesen: d.gelesen, seiten: d.seiten, fertig: true });
  const teile = await db()`select daten from uploads where id = ${d.quelle} and familie_id = ${fid} order by nr`;
  const b64 = teile.map((t) => t.daten).join('');
  if (!b64.startsWith('JVBER')) {
    await db()`update dokumente set status = 'fertig' where id = ${d.id}`;
    return fehler(`Das PDF ist abgelaufen (nach drei Stunden). Gelesen wurden ${d.gelesen} von ${d.seiten} Seiten. Bitte den Rest nochmal hochladen.`, 410);
  }
  const zuViel = await verbrauche(fid, von === 'eltern' ? 'scans' : 'fotos');
  if (zuViel) return fehler(zuViel, 429);
  const a = d.gelesen + 1, b = Math.min(d.seiten, d.gelesen + PRO_SCHRITT);
  let text;
  try {
    const teil = await pdfTeil(b64, a, b);
    const msg = await ki().messages.create({ model: MODELL(), max_tokens: 7000, messages: [{ role: 'user', content: [
      { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: teil } }, { type: 'text', text: SEITEN_PROMPT(a, b) }] }] });
    text = textAus(msg).trim();
  } catch (e) { console.error(e); return fehler(`Seiten ${a}–${b} konnten nicht gelesen werden. Bitte nochmal versuchen.`, 502); }
  const inhalt = `${d.inhalt}${d.inhalt ? '\n\n' : ''}${text}`.slice(0, 600000);
  const fertig = b >= d.seiten;
  await db()`update dokumente set inhalt = ${inhalt}, gelesen = ${b}, status = ${fertig ? 'fertig' : 'laeuft'} where id = ${d.id}`;
  if (fertig) {
    await db()`delete from uploads where id = ${d.quelle}`;
    try {
      const msg = await ki().messages.create({ model: MODELL(), max_tokens: 1200, messages: [{ role: 'user', content: `${DOK_META_PROMPT(d.fach, d.art)}\n\n${inhalt.slice(0, 8000)}` }] });
      const m = jsonAlle(textAus(msg))[0] || {};
      const titel = d.titel && d.titel !== d.art ? d.titel : String(m.titel || d.titel).slice(0, 120);
      await db()`update dokumente set titel = ${titel}, zusammenfassung = ${String(m.zusammenfassung || '').slice(0, 400)}, fach = ${d.fach || String(m.fach || '').slice(0, 40)} where id = ${d.id}`;
    } catch (e) { console.error(e); }
  }
  return json({ gelesen: b, seiten: d.seiten, fertig });
}
