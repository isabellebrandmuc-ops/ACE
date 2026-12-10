import { fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { verbrauche } from '@/lib/limit';
import { lerntag, speichern, faelligeVokabeln } from '@/lib/lerntag';
import { db } from '@/lib/db';
import { heute } from '@/lib/zeit';
import { ki, MODELL, COACH_REGELN, kontext } from '@/lib/ai';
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
  const extraText = `\nWochenziel des Kindes: ${wz ? wz.ziel : 'noch keins gesetzt'}\nLerntage am Stück (Serie): ${se}\nVorsatz vom letzten Mal: ${vs?.vorsatz ? `„${vs.vorsatz}“ (am ${vs.tag})` : 'keiner'}${vs?.ampel ? `, Selbsteinschätzung damals: ${JSON.stringify(vs.ampel)}` : ''}\nFokuszeit für dieses Kind: ${fokusMinuten(k.profil)} Minuten, heute geschafft: ${t.fokusrunden || 0} Runden\nSCHULBÜCHER:\n${buecherText(bu)}\nHAUSAUFGABEN HEUTE (vom Kind eingetragen): ${t.hausaufgaben ? ((t.hausaufgaben.liste || []).filter((x) => x.hat).map((x) => `${x.fach}: ${x.aufgabe}${x.bis ? ' bis ' + x.bis : ''}${x.erledigt ? ' (erledigt)' : ''}`).join('; ') || 'keine') : 'noch nicht abgefragt – frag zuerst danach'}\nAKTUELLE NOTEN: ${(await db()`select fach, art, note::float as note from noten where kind_id = ${k.id} order by datum desc limit 20`).map((n) => `${n.fach} ${n.art} ${n.note}`).join('; ') || 'keine eingetragen'}\n${await dokumenteText(k, t.tag, frage, themen)}\n${schuleText(k.profil)}`;
  const system = `${COACH_REGELN}\n\nKONTEXT VON DEN ELTERN:\n${kontext(k.name, k.profil, t.tag, { analyse: t.analyse, erledigt: t.erledigt, vokabeln: faellig, material })}\n${planText}${extraText}${zusatz}`;

  const enc = new TextEncoder();
  const body = new ReadableStream({
    async start(ctrl) {
      let antwort = '';
      try {
        const stream = ki().messages.stream({ model: MODELL(), max_tokens: 4000, system, messages: verlauf });
        for await (const ev of stream) {
          if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') {
            antwort += ev.delta.text; ctrl.enqueue(enc.encode(ev.delta.text));
          }
        }
        const fin = await stream.finalMessage().catch(() => null);
        if (fin?.stop_reason === 'max_tokens') console.warn('Chat abgeschnitten', fin.usage);
        t.chat = [...(t.chat || []), { role: 'user', content: eingabe }, { role: 'assistant', content: antwort }].slice(-80);
        await speichern(t);
      } catch (e) {
        console.error(e);
        if (!antwort) ctrl.enqueue(enc.encode('Ups, ich hatte gerade einen Aussetzer. Schick deine Nachricht bitte nochmal.'));
      }
      ctrl.close();
    }
  });
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
}
