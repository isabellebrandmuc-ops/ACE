import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { lerntag, speichern } from '@/lib/lerntag';

export async function POST(req) {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const { index, wert } = await req.json().catch(() => ({}));
  const t = await lerntag(k.id);
  t.erledigt = { ...(t.erledigt || {}), [String(Number(index) || 0)]: !!wert };
  await speichern(t);
  return json({ ok: true });
}
