import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { lerntag, speichern } from '@/lib/lerntag';
import { tagesplan } from '@/lib/tagesplan';
import { punkteFuerPlan, punkteStand } from '@/lib/punkte';
import { heute as heuteTag } from '@/lib/zeit';

export async function POST(req) {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const { id, wert } = await req.json().catch(() => ({}));
  if (!/^[a-z0-9äöüß-]{2,40}$/i.test(String(id || ''))) return fehler('Ungültig');
  const t = await lerntag(k.id);
  t.aufgaben = { ...(t.aufgaben || {}), [id]: !!wert };
  await speichern(t);
  const plan = await tagesplan(k, t);
  await punkteFuerPlan(k, plan, heuteTag());
  return json({ tagesplan: plan, punkte: await punkteStand(k.id) });
}
