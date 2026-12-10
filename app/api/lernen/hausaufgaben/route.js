import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { lerntag, speichern } from '@/lib/lerntag';
import { tagesplan } from '@/lib/tagesplan';
import { punkteFuerPlan, punkteStand } from '@/lib/punkte';
import { heute } from '@/lib/zeit';

// Hausaufgaben-Check: pro Fach von heute „habe ich auf / nichts auf“, später einzelne abhaken.
export async function POST(req) {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const body = await req.json().catch(() => ({}));
  const t = await lerntag(k.id);
  if (Array.isArray(body.liste)) {
    t.hausaufgaben = { abgefragt: new Date().toISOString(), liste: body.liste.slice(0, 15).map((x) => ({
      fach: String(x.fach || '').slice(0, 40), hat: !!x.hat, aufgabe: String(x.aufgabe || '').slice(0, 400),
      bis: /^\d{4}-\d{2}-\d{2}$/.test(String(x.bis || '')) ? x.bis : '', erledigt: !!x.erledigt })) };
  }
  if (body.erledigt && t.hausaufgaben?.liste) {
    for (const [i, v] of Object.entries(body.erledigt)) if (t.hausaufgaben.liste[i]) t.hausaufgaben.liste[i].erledigt = !!v;
  }
  await speichern(t);
  const plan = await tagesplan(k, t);
  await punkteFuerPlan(k, plan, heute());
  return json({ hausaufgaben: t.hausaufgaben, tagesplan: plan, punkte: await punkteStand(k.id) });
}
