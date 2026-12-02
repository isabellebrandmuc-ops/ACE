import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { verbrauche } from '@/lib/limit';
import { lerntag, speichern } from '@/lib/lerntag';
import { ki, MODELL, ABSCHLUSS_PROMPT, textAus, jsonAus } from '@/lib/ai';

export const maxDuration = 60;

export async function POST() {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const zuViel = await verbrauche(k.familie_id, 'abschluss');
  if (zuViel) return fehler(zuViel, 429);
  const t = await lerntag(k.id);
  if ((t.chat || []).length < 2) return fehler('Erst ein bisschen mit Ace lernen.');
  try {
    const msg = await ki().messages.create({ model: MODELL(), max_tokens: 800, messages: [{ role: 'user', content: ABSCHLUSS_PROMPT(k.name, k.profil, t.chat) }] });
    t.abschluss = jsonAus(textAus(msg));
    await speichern(t);
    return json({ abschluss: t.abschluss });
  } catch (e) {
    console.error(e);
    return fehler('Zusammenfassen hat nicht geklappt.', 502);
  }
}
