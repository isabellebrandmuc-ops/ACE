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
  const { bilder } = await req.json().catch(() => ({}));
  const liste = (Array.isArray(bilder) ? bilder : []).filter((b) => typeof b === 'string' && b.length < 1_500_000).slice(0, 4);
  if (!liste.length) return fehler('Keine Fotos erhalten.');
  try {
    const msg = await ki().messages.create({
      model: MODELL(), max_tokens: 4000,
      messages: [{ role: 'user', content: [...liste.map((data) => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } })), { type: 'text', text: MATERIAL_PROMPT(k.name, k.profil) }] }]
    });
    const m = jsonAus(textAus(msg));
    const t = await lerntag(k.id);
    t.material = [...(t.material || []), { titel: String(m.titel || 'Material').slice(0, 80), inhalt: String(m.inhalt || '').slice(0, 12000) }].slice(-3);
    await speichern(t);
    return json({ titel: m.titel, anzahl: t.material.length });
  } catch (e) { console.error(e); return fehler('Das Material konnte nicht gelesen werden. Bitte nochmal versuchen.', 502); }
}
