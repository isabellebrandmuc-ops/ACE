import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { lerntag, faelligeVokabeln } from '@/lib/lerntag';
import { heute, wochentag, WT_LANG } from '@/lib/zeit';
import { plan, anstehendePruefungen, kalenderInfo } from '@/lib/ai';
import { tagesplan } from '@/lib/tagesplan';
import { punkteFuerPlan, punkteStand } from '@/lib/punkte';
import { fokusMinuten, serie, wochenziel, letzteWochenziel, buecher } from '@/lib/verantwortung';
import { wochentag as wt } from '@/lib/zeit';

export async function GET() {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const t = heute(), kal = kalenderInfo(k.profil, t), n = kal.naechster;
  const tag = await lerntag(k.id, t);
  const plan0 = await tagesplan(k, tag, t), serie0 = await serie(k, t);
  await punkteFuerPlan(k, plan0, t, serie0);
  return json({
    name: k.name,
    heute: { tag: t, wt: WT_LANG[wochentag(t)], faecher: kal.frei ? [] : plan(k.profil, t), frei: kal.frei },
    ferien: kal.ferien, ferienInTagen: kal.ferienInTagen,
    naechster: { tag: n, wt: WT_LANG[wochentag(n)], faecher: plan(k.profil, n) },
    stundenplan: k.profil?.plan || {},
    lerntag: { analyse: tag.analyse, erledigt: tag.erledigt, chat: tag.chat, abschluss: tag.abschluss },
    faellig: await faelligeVokabeln(k.id, t),
    tagesplan: plan0,
    hausaufgaben: tag.hausaufgaben,
    lerntyp: k.profil?.lerntyp || null,
    punkte: await punkteStand(k.id),
    pruefungen: anstehendePruefungen(k.profil, t, 14),
    fokus: { minuten: fokusMinuten(k.profil), runden: tag.fokusrunden || 0 },
    reflexion: tag.reflexion,
    serie: serie0,
    wochenziel: await wochenziel(k, t),
    letztesWochenziel: await letzteWochenziel(k, t),
    bilanzZeit: ['Fr', 'Sa', 'So'].includes(wt(t)),
    buecher: (await buecher(k)).map((b) => ({ id: b.id, fach: b.fach, titel: b.titel, aktuell: b.aktuell, kapitel: (b.kapitel || []).map((x) => `${x.nr} ${x.titel}`.trim()) }))
  });
}
