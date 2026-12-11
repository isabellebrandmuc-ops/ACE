import { hausaufgabenListe, hausaufgabenText } from '@/lib/hausaufgaben';
import { fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { verbrauche } from '@/lib/limit';
import { lerntag, speichern, faelligeVokabeln } from '@/lib/lerntag';
import { db } from '@/lib/db';
import { heute } from '@/lib/zeit';
import { COACH_REGELN, kontext } from '@/lib/ai';
import { antwortStream, WEB_REGEL } from '@/lib/chatstream';
import { tagesplan, tagesplanText } from '@/lib/tagesplan';
import { dokumenteText, abschnitte } from '@/lib/dokumente';
import { fokusMinuten, serie, wochenziel, letzterVorsatz, buecher, buecherText, schuleText } from '@/lib/verantwortung';

export const maxDuration = 60;

export async function POST(req) {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const zuViel = await verbrauche(k.familie_id, 'chat');
  if (zuViel) return fehler(zuViel, 429);
  const { text, vokabelModus } = await req.json().catch(() => ({}));
  let eingabe = String(text || '').trim().slice(0, 2000);
  if (!eingabe) return fehler('Leere Nachricht');
  const t = await lerntag(k.id);
  const faellig = await faelligeVokabeln(k.id);
  let zusatz = '';
  if (vokabelModus) {
    const v = await db()`select fach, wort, bedeutung from vokabeln where kind_id = ${k.id} and faellig <= ${heute()} order by kasten, random() limit 12`;
    zusatz = v.length ? `\n\nFällige Vokabeln (nicht vorab verraten): ${v.map((x) => `${x.wort} = ${x.bedeutung}${x.fach ? ` (${x.fach})` : ''}`).join('; ')}` : '\n\nGerade sind keine Vokabeln fällig; nimm Wörter aus dem Heft von heute, falls vorhanden.';
  }
  const verlauf = [...(t.chat || []), { role: 'user', content: eingabe }].slice(-30);
  if (verlauf[0]?.role !== 'user') verlauf.shift();
  const planText = tagesplanText(await tagesplan(k, t));
  // Lange Unterlagen: passende Abschnitte zur aktuellen Frage holen
  const frage = [...verlauf.slice(-5).map((m) => (typeof m.content === 'string' ? m.content : ''))].join(' ');
  const themen = (t.analyse?.faecher || []).map((f) => `${f.thema} ${(f.kernpunkte || []).join(' ')}`).join(' ') + ' ' + (k.profil?.pruefungen || []).map((x) => x.thema || '').join(' ');
  const material = await Promise.all((t.material || []).map(async (m) => {
    if (!m.dokId) return m;
    const [d] = await db()`select inhalt from dokumente where id = ${m.dokId} and kind_id = ${k.id}`;
    return d ? { titel: m.titel, inhalt: abschnitte(d.inhalt, frage, 12000) } : m;
  }));
  const [wz, se, vs, bu] = await Promise.all([wochenziel(k), serie(k), letzterVorsatz(k), buecher(k)]);
  const extraText = `\nWochenziel des Kindes: ${wz ? wz.ziel : 'noch keins gesetzt'}\nLerntage am Stück (Serie): ${se}\nVorsatz vom letzten Mal: ${vs?.vorsatz ? `„${vs.vorsatz}“ (am ${vs.tag})` : 'keiner'}${vs?.ampel ? `, Selbsteinschätzung damals: ${JSON.stringify(vs.ampel)}` : ''}\nFokuszeit für dieses Kind: ${fokusMinuten(k.profil)} Minuten, heute geschafft: ${t.fokusrunden || 0} Runden\nSCHULBÜCHER:\n${buecherText(bu)}\nOFFENE HAUSAUFGABEN (Liste des Kindes, mit Abgabedatum): ${hausaufgabenText(await hausaufgabenListe(k.id, t.tag), t.tag)}${t.hausaufgaben ? '' : ' – der Hausaufgaben-Check von heute fehlt noch, frag zuerst danach'}\nAKTUELLE NOTEN: ${(await db()`select fach, art, note::float as note from noten where kind_id = ${k.id} order by datum desc limit 20`).map((n) => `${n.fach} ${n.art} ${n.note}`).join('; ') || 'keine eingetragen'}\n${await dokumenteText(k, t.tag, frage, themen)}\n${schuleText(k.profil)}`;
  const system = `${COACH_REGELN}\n\nKONTEXT VON DEN ELTERN:\n${kontext(k.name, k.profil, t.tag, { analyse: t.analyse, erledigt: t.erledigt, vokabeln: faellig, material })}\n${planText}${extraText}${zusatz}`;

  const body = antwortStream({ system: system + WEB_REGEL, messages: verlauf, fertig: async (antwort) => {
    t.chat = [...(t.chat || []), { role: 'user', content: eingabe }, { role: 'assistant', content: antwort }].slice(-80);
    await speichern(t);
  } });
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
}
