import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { verbrauche } from '@/lib/limit';
import { ki, MODELL, MERKHILFE_PROMPT, textAus } from '@/lib/ai';

export const maxDuration = 30;

export async function POST(req) {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const { id, text } = await req.json().catch(() => ({}));
  if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) return fehler('Ungültig');
  const [v] = await db()`select id, fach, wort, bedeutung from vokabeln where id = ${id} and kind_id = ${k.id}`;
  if (!v) return fehler('Nicht gefunden', 404);
  let merkhilfe = typeof text === 'string' ? text.trim().slice(0, 300) : null;
  if (merkhilfe === null) {
    const zuViel = await verbrauche(k.familie_id, 'chat');
    if (zuViel) return fehler(zuViel, 429);
    try {
      const msg = await ki().messages.create({ model: MODELL(), max_tokens: 1000, messages: [{ role: 'user', content: MERKHILFE_PROMPT(v, k.profil) }] });
      merkhilfe = textAus(msg).trim().slice(0, 300);
    } catch (e) { console.error(e); return fehler('Gerade keine Merkhilfe möglich.', 502); }
  }
  await db()`update vokabeln set merkhilfe = ${merkhilfe || null} where id = ${v.id}`;
  return json({ merkhilfe });
}
