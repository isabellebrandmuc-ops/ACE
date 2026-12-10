import { anhangBloecke } from '@/lib/anhang';
import { ablegenAlle } from '@/lib/ablage';
import { heute as heuteIso } from '@/lib/zeit';
import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { verbrauche } from '@/lib/limit';
import { lerntag, speichern } from '@/lib/lerntag';
import { ki, MODELL, MATERIAL_PROMPT, textAus, jsonAus } from '@/lib/ai';

export const maxDuration = 60;

export async function POST(req) {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const zuViel = await verbrauche(k.familie_id, 'fotos');
  if (zuViel) return fehler(zuViel, 429);
  const body = await req.json().catch(() => ({}));
  const bloecke = await anhangBloecke(body, k.familie_id, 4);
  if (!bloecke.length) return fehler('Keine Fotos oder PDFs erhalten.');
  try {
    const msg = await ki().messages.create({
      model: MODELL(), max_tokens: 4000,
      messages: [{ role: 'user', content: [...bloecke, { type: 'text', text: MATERIAL_PROMPT(k.name, k.profil) }] }]
    });
    const m = jsonAus(textAus(msg));
    const t = await lerntag(k.id);
    t.material = [...(t.material || []), { titel: String(m.titel || 'Material').slice(0, 80), inhalt: String(m.inhalt || '').slice(0, 12000) }].slice(-3);
    await speichern(t);
    await ablegenAlle(k.id, 'tag:' + heuteIso(), bloecke.originale, 'Material');
    return json({ titel: m.titel, anzahl: t.material.length });
  } catch (e) { console.error(e); return fehler('Das Material konnte nicht gelesen werden. Bitte nochmal versuchen.', 502); }
}
