import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { lerntag, faelligeVokabeln } from '@/lib/lerntag';
import { heute, wochentag, WT_LANG } from '@/lib/zeit';
import { plan, anstehendePruefungen, kalenderInfo } from '@/lib/ai';
import { tagesplan } from '@/lib/tagesplan';

export async function GET() {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const t = heute(), kal = kalenderInfo(k.profil, t), n = kal.naechster;
  const tag = await lerntag(k.id, t);
  return json({
    name: k.name,
    heute: { tag: t, wt: WT_LANG[wochentag(t)], faecher: kal.frei ? [] : plan(k.profil, t), frei: kal.frei },
    ferien: kal.ferien, ferienInTagen: kal.ferienInTagen,
    naechster: { tag: n, wt: WT_LANG[wochentag(n)], faecher: plan(k.profil, n) },
    lerntag: { analyse: tag.analyse, erledigt: tag.erledigt, chat: tag.chat, abschluss: tag.abschluss },
    faellig: await faelligeVokabeln(k.id, t),
    tagesplan: await tagesplan(k, tag, t),
    pruefungen: anstehendePruefungen(k.profil, t, 14)
  });
}
