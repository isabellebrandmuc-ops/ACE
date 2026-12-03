import { anhangBloecke } from '@/lib/anhang';
import { json, fehler } from '@/lib/auth';
import { eigeneFamilie, kindVonFamilie } from '@/lib/zugriff';
import { verbrauche } from '@/lib/limit';
import { ki, MODELL, INHALT_PROMPT, ZEUGNIS_PROMPT, textAus, jsonAlle } from '@/lib/ai';

export const maxDuration = 60;

// Eltern: Inhaltsverzeichnis oder Zeugnis per Foto auslesen. Ergebnis wird nur zurückgegeben, die Eltern prüfen und speichern selbst.
export async function POST(req, { params }) {
  const fid = await eigeneFamilie();
  if (!fid) return fehler('Nicht angemeldet', 401);
  const k = await kindVonFamilie(fid, (await params).id);
  if (!k) return fehler('Nicht gefunden', 404);
  const zuViel = await verbrauche(fid, 'scans');
  if (zuViel) return fehler(zuViel, 429);
  const body = await req.json().catch(() => ({}));
  const art = body.art;
  const bloecke = await anhangBloecke(body, fid, 6);
  if (!bloecke.length) return fehler('Keine Fotos oder PDFs erhalten.');
  try {
    const msg = await ki().messages.create({ model: MODELL(), max_tokens: 8000, messages: [{ role: 'user', content: [
      ...bloecke,
      { type: 'text', text: art === 'zeugnis' ? ZEUGNIS_PROMPT : INHALT_PROMPT }] }] });
    const alle = jsonAlle(textAus(msg));
    if (!alle.length) throw new Error('Keine JSON-Antwort: ' + textAus(msg).slice(0, 200));
    if (art === 'zeugnis') {
      const zeugnisse = alle.flatMap((o) => (Array.isArray(o.zeugnisse) ? o.zeugnisse : [o])).filter((z) => z && z.noten && Object.keys(z.noten).length);
      return json({ ergebnis: { zeugnisse } });
    }
    const kapitel = alle.flatMap((o) => (Array.isArray(o.kapitel) ? o.kapitel : []));
    return json({ ergebnis: { fach: alle.find((o) => o.fach)?.fach || '', titel: alle.find((o) => o.titel)?.titel || '', kapitel } });
  } catch (e) { console.error(e); return fehler('Das Foto konnte nicht gelesen werden. Bitte nochmal versuchen.', 502); }
}
