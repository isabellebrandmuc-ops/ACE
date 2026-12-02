import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { lerntag, speichern } from '@/lib/lerntag';
import { tagesplan } from '@/lib/tagesplan';

export async function POST(req) {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const { id, wert } = await req.json().catch(() => ({}));
  if (!/^[a-z0-9äöüß-]{2,40}$/i.test(String(id || ''))) return fehler('Ungültig');
  const t = await lerntag(k.id);
  t.aufgaben = { ...(t.aufgaben || {}), [id]: !!wert };
  await speichern(t);
  return json({ tagesplan: await tagesplan(k, t) });
}
