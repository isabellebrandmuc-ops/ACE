import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { kindOderEltern } from '@/lib/zugriff';
import { verbrauche } from '@/lib/limit';
import { COACH_REGELN, kontext } from '@/lib/ai';
import { antwortStream, WEB_REGEL } from '@/lib/chatstream';
import { abschnitte, gleichesFach } from '@/lib/dokumente';
import { heute } from '@/lib/zeit';
import { regelnText } from '@/lib/vokabelregeln';

export const maxDuration = 60;
const fachVon = (x) => String(x || '').trim().slice(0, 40);

export async function GET(req) {
  const w = await kindOderEltern(req);
  if (!w) return fehler('Nicht angemeldet', 401);
  const fach = fachVon(new URL(req.url).searchParams.get('fach'));
  const [c] = await db()`select nachrichten from fach_chats where kind_id = ${w.k.id} and fach = ${fach}`;
  return json({ nachrichten: c?.nachrichten || [] });
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const w = await kindOderEltern(req, body);
  if (!w || w.von !== 'kind') return fehler('Nur Kinder können hier schreiben', 403);
  const k = w.k, fach = fachVon(body.fach), eingabe = String(body.text || '').trim().slice(0, 2000);
  if (!fach || !eingabe) return fehler('Fach und Nachricht fehlen');
  const zuViel = await verbrauche(k.familie_id, 'chat');
  if (zuViel) return fehler(zuViel, 429);
  const [c] = await db()`select nachrichten from fach_chats where kind_id = ${k.id} and fach = ${fach}`;
  const alle = c?.nachrichten || [];
  const verlauf = [...alle.map(({ role, content }) => ({ role, content })), { role: 'user', content: eingabe }].slice(-40);
  if (verlauf[0]?.role !== 'user') verlauf.shift();
  const frage = verlauf.slice(-6).map((m) => m.content).join(' ');

  const doks = (await db()`select fach, art, titel, inhalt, erstellt_am from dokumente where kind_id = ${k.id} order by erstellt_am desc`).filter((d) => gleichesFach(d.fach, fach));
  let budget = 16000; const teile = [];
  for (const d of doks) { if (budget < 800) break; const t = abschnitte(d.inhalt, frage, Math.min(6000, budget)); teile.push(`[${d.art}: ${d.titel}]\n${t}`); budget -= t.length; }
  const noten = (await db()`select fach, art, note::float as note, to_char(datum,'DD.MM.') as d, thema from noten where kind_id = ${k.id} order by datum`).filter((n) => gleichesFach(n.fach, fach));
  const buch = (await db()`select fach, titel, aktuell, kapitel from buecher where kind_id = ${k.id}`).filter((b) => gleichesFach(b.fach, fach));
  const vok = (await db()`select fach, count(*)::int as n from vokabeln where kind_id = ${k.id} group by fach`).filter((v) => gleichesFach(v.fach, fach));
  const pr = (k.profil?.pruefungen || []).filter((p) => gleichesFach(p.fach, fach) && p.datum >= heute());
  const fachText = `
DU BIST IM FACH-RAUM „${fach}“
Dieser Chat ist dauerhaft: Er gehört nur zu ${fach} und bleibt über Tage und Wochen erhalten. Knüpfe an frühere Gespräche an („Letztes Mal hatten wir …“). Bleib beim Fach ${fach}; für andere Fächer verweise freundlich auf deren Raum.
UNTERLAGEN IN ${fach} (passende Abschnitte): ${teile.length ? '\n' + teile.join('\n\n') : 'keine'}
NOTEN IN ${fach}: ${noten.map((n) => `${n.art} ${n.note} (${n.d}${n.thema ? ', ' + n.thema : ''})`).join('; ') || 'keine'}
BUCH: ${buch.map((b) => `${b.titel}, gerade bei: ${b.aktuell || 'unbekannt'}`).join('; ') || 'keins eingetragen'}
PRÜFUNGEN IN ${fach}: ${pr.map((p) => `${p.art} am ${p.datum}${p.thema ? ': ' + p.thema : ''}`).join('; ') || 'keine eingetragen'}
VOKABELN: ${vok.map((v) => v.n).join('') || 0} im Karteikasten. ${regelnText(k.profil)}`;
  const system = `${COACH_REGELN}\n\nKONTEXT VON DEN ELTERN:\n${kontext(k.name, k.profil, heute(), {})}\n${fachText}${WEB_REGEL}`;
  const stream = antwortStream({ system, messages: verlauf, fertig: async (antwort) => {
    const neu = [...alle, { role: 'user', content: eingabe, zeit: new Date().toISOString() }, { role: 'assistant', content: antwort, zeit: new Date().toISOString() }].slice(-400);
    await db()`insert into fach_chats (kind_id, fach, nachrichten) values (${k.id}, ${fach}, ${db().json(neu)})
      on conflict (kind_id, fach) do update set nachrichten = excluded.nachrichten, aktualisiert_am = now()`;
  } });
  return new Response(stream, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
}
