import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { eigeneFamilie, kindVonFamilie } from '@/lib/zugriff';
import { heute, wochentag, WT_LANG } from '@/lib/zeit';
import { anstehendePruefungen, kalenderInfo } from '@/lib/ai';
import { tagesplan } from '@/lib/tagesplan';
import { fokusMinuten, serie, wochenziel, buecher } from '@/lib/verantwortung';

// Alles, was das Kind an einem Tag sieht – für die Eltern (nur lesend).
export async function GET(req, { params }) {
  const fid = await eigeneFamilie();
  if (!fid) return fehler('Nicht angemeldet', 401);
  const k = await kindVonFamilie(fid, (await params).id);
  if (!k) return fehler('Nicht gefunden', 404);
  const q = new URL(req.url).searchParams.get('tag');
  const tag = /^\d{4}-\d{2}-\d{2}$/.test(q || '') ? q : heute();
  const [t] = await db()`select auswertung as analyse, erledigt, chat, abschluss, material, aufgaben, reflexion, fokusrunden, anleitung, aktualisiert_am from lerntage where kind_id = ${k.id} and tag = ${tag}`;
  const [v] = await db()`select count(*)::int as alle,
      count(*) filter (where kasten >= 4)::int as sicher,
      count(*) filter (where faellig <= ${heute()})::int as faellig,
      count(*) filter (where (erstellt_am at time zone 'Europe/Berlin')::date = ${tag}::date)::int as neu
    from vokabeln where kind_id = ${k.id}`;
  const liste = await db()`select fach, wort, bedeutung, kasten, faellig, merkhilfe from vokabeln where kind_id = ${k.id} order by erstellt_am desc limit 300`;
  const tage = await db()`select tag from lerntage where kind_id = ${k.id} order by tag desc limit 60`;
  const kal = kalenderInfo(k.profil, tag);
  return json({
    name: k.name, tag, wt: WT_LANG[wochentag(tag)], frei: kal.frei,
    lerntag: t || null,
    tagesplan: await tagesplan(k, t, tag),
    fokusMinuten: fokusMinuten(k.profil),
    serie: await serie(k, tag),
    wochenziel: await wochenziel(k, tag),
    buecher: (await buecher(k)).map((b) => ({ fach: b.fach, titel: b.titel, aktuell: b.aktuell })),
    vokabeln: { ...v, liste },
    pruefungen: anstehendePruefungen(k.profil, heute(), 21),
    lerntage: tage.map((x) => x.tag)
  });
}
