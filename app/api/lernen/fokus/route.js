import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { lerntag, speichern } from '@/lib/lerntag';

export async function POST() {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const t = await lerntag(k.id);
  t.fokusrunden = Math.min(50, (t.fokusrunden || 0) + 1);
  await speichern(t);
  return json({ fokusrunden: t.fokusrunden });
}
