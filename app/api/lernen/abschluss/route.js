import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { verbrauche } from '@/lib/limit';
import { lerntag, speichern } from '@/lib/lerntag';
import { ki, MODELL, ABSCHLUSS_PROMPT, textAus, jsonAus } from '@/lib/ai';

export const maxDuration = 60;

export async function POST(req) {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const zuViel = await verbrauche(k.familie_id, 'abschluss');
  if (zuViel) return fehler(zuViel, 429);
  const body = await req.json().catch(() => ({}));
  const t = await lerntag(k.id);
  if (body.reflexion && typeof body.reflexion === 'object') {
    const amp = Object.fromEntries(Object.entries(body.reflexion.ampel || {}).slice(0, 12).map(([f, v]) => [String(f).slice(0, 40), ['gruen', 'gelb', 'rot'].includes(v) ? v : 'gelb']));
    t.reflexion = { ampel: amp, vorsatz: String(body.reflexion.vorsatz || '').slice(0, 500), stimmung: String(body.reflexion.stimmung || '').slice(0, 20) };
  }
  if ((t.chat || []).length < 2) return fehler('Erst ein bisschen mit Ace lernen.');
  try {
    const msg = await ki().messages.create({ model: MODELL(), max_tokens: 2500, messages: [{ role: 'user', content: ABSCHLUSS_PROMPT(k.name, k.profil, t.chat, t.reflexion) }] });
    t.abschluss = jsonAus(textAus(msg));
    await speichern(t);
    return json({ abschluss: t.abschluss });
  } catch (e) {
    console.error(e);
    return fehler('Zusammenfassen hat nicht geklappt.', 502);
  }
}
