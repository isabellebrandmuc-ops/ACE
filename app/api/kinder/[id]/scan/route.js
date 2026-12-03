import { anhangBloecke } from '@/lib/anhang';
import { json, fehler } from '@/lib/auth';
import { eigeneFamilie, kindVonFamilie } from '@/lib/zugriff';
import { verbrauche } from '@/lib/limit';
import { ki, MODELL, INHALT_PROMPT, ZEUGNIS_PROMPT, textAus, jsonAus } from '@/lib/ai';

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
    const msg = await ki().messages.create({ model: MODELL(), max_tokens: 4000, messages: [{ role: 'user', content: [
      ...bloecke,
      { type: 'text', text: art === 'zeugnis' ? ZEUGNIS_PROMPT : INHALT_PROMPT }] }] });
    return json({ ergebnis: jsonAus(textAus(msg)) });
  } catch (e) { console.error(e); return fehler('Das Foto konnte nicht gelesen werden. Bitte nochmal versuchen.', 502); }
}
