import { hausaufgabeEintragen } from '@/lib/hausaufgaben';
import { anhangBloecke } from '@/lib/anhang';
import { ablegenAlle } from '@/lib/ablage';
import { heute as heuteIso } from '@/lib/zeit';
import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { verbrauche } from '@/lib/limit';
import { lerntag, speichern } from '@/lib/lerntag';
import { ki, MODELL, ANALYSE_PROMPT, textAus, jsonAus } from '@/lib/ai';

export const maxDuration = 60;

export async function POST(req) {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const zuViel = await verbrauche(k.familie_id, 'fotos');
  if (zuViel) return fehler(zuViel, 429);
  const body = await req.json().catch(() => ({}));
  const bloecke = await anhangBloecke(body, k.familie_id, 6);
  if (!bloecke.length) return fehler('Keine Fotos oder PDFs erhalten.');
  try {
    const msg = await ki().messages.create({
      model: MODELL(), max_tokens: 6000,
      messages: [{ role: 'user', content: [
        ...bloecke,
        { type: 'text', text: ANALYSE_PROMPT(k.name, k.profil) }
      ] }]
    });
    const analyse = jsonAus(textAus(msg));
    const t = await lerntag(k.id);
    t.analyse = analyse; t.erledigt = {};
    await speichern(t);
    await ablegenAlle(k.id, 'tag:' + heuteIso(), bloecke.originale, 'Heftfoto');
    for (const h of (analyse?.hausaufgaben || []).slice(0, 15)) if (h?.aufgabe) await hausaufgabeEintragen(k, h, 'heftfoto');
    return json({ analyse });
  } catch (e) {
    console.error(e);
    return fehler('Die Fotos konnten nicht ausgewertet werden. Bitte nochmal versuchen.', 502);
  }
}
