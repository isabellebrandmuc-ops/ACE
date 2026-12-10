import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { verbrauche } from '@/lib/limit';
import { lerntag, speichern } from '@/lib/lerntag';
import { tagesplan } from '@/lib/tagesplan';
import { punkteFuerPlan, punkteStand } from '@/lib/punkte';
import { heute as heuteTag } from '@/lib/zeit';
import { anleitungErstellen, stempel } from '@/lib/anleitung';

export const maxDuration = 60;

// Erstellt (oder liefert) die konkreten Anleitungen für den Tagesplan.
export async function POST(req) {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const { neu } = await req.json().catch(() => ({}));
  const t = await lerntag(k.id);
  if (!t.anleitung || t.anleitung.stand !== stempel(t) || neu) {
    const zuViel = await verbrauche(k.familie_id, 'chat');
    if (zuViel) return fehler(zuViel, 429);
    try { t.anleitung = await anleitungErstellen(k, t); await speichern(t); }
    catch (e) { console.error(e); return fehler('Ace konnte den Plan gerade nicht ausarbeiten. Bitte nochmal versuchen.', 502); }
  }
  const plan = await tagesplan(k, t);
  await punkteFuerPlan(k, plan, heuteTag());
  return json({ tagesplan: plan, punkte: await punkteStand(k.id) });
}
