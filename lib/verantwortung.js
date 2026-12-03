import { db } from './db';
import { heute, plusTage } from './zeit';
import { schulfrei } from './kalender';
import { landCode } from './kalender';
import { wochenStart } from './wochenbericht';

/** Fokuszeit in Minuten: Eltern-Einstellung, sonst Alter × 2 (zwischen 10 und 30). */
export function fokusMinuten(p) {
  const f = parseInt(p.fokusminuten, 10);
  if (f >= 5 && f <= 60) return f;
  const a = parseInt(p.alter, 10);
  if (a >= 5 && a <= 20) return Math.max(10, Math.min(30, a * 2));
  return 25;
}

/** Lerntage am Stück mit abgeschlossener Sitzung. Schulfreie Tage ohne Sitzung unterbrechen die Serie nicht. */
export async function serie(kind, tag = heute()) {
  const rows = await db()`select tag from lerntage where kind_id = ${kind.id} and abschluss is not null and tag <= ${tag} and tag >= ${plusTage(tag, -120)}`;
  const set = new Set(rows.map((r) => r.tag));
  const land = landCode(kind.profil.bundesland);
  let n = 0, x = tag;
  if (!set.has(x)) x = plusTage(x, -1); // heute zählt erst nach dem Abschluss, bricht aber nicht ab
  for (let i = 0; i < 120; i++) {
    if (set.has(x)) n++;
    else if (!schulfrei(x, land)) break;
    x = plusTage(x, -1);
  }
  return n;
}

export async function wochenziel(kind, tag = heute()) {
  const [z] = await db()`select woche, ziel, bilanz from wochenziele where kind_id = ${kind.id} and woche = ${wochenStart(tag)}`;
  return z || null;
}
export async function letzteWochenziel(kind, tag = heute()) {
  const [z] = await db()`select woche, ziel, bilanz from wochenziele where kind_id = ${kind.id} and woche < ${wochenStart(tag)} order by woche desc limit 1`;
  return z || null;
}

/** Der letzte Vorsatz (aus der Selbsteinschätzung eines früheren Tages). */
export async function letzterVorsatz(kind, tag = heute()) {
  const [r] = await db()`select tag, reflexion from lerntage where kind_id = ${kind.id} and tag < ${tag} and reflexion is not null order by tag desc limit 1`;
  return r ? { tag: r.tag, ...r.reflexion } : null;
}

export async function buecher(kind) {
  return db()`select id, fach, titel, kapitel, aktuell from buecher where kind_id = ${kind.id} order by fach`;
}

/** Text für Aces Kontext: Bücher mit aktuellem und nächstem Kapitel. */
export function buecherText(liste) {
  if (!liste.length) return 'Keine Schulbücher mit Inhaltsverzeichnis hinterlegt.';
  return liste.map((b) => {
    const k = b.kapitel || [];
    const i = k.findIndex((x) => `${x.nr} ${x.titel}`.trim() === b.aktuell || x.titel === b.aktuell || String(x.nr) === b.aktuell);
    const akt = i >= 0 ? `${k[i].nr} ${k[i].titel}` : b.aktuell || 'unbekannt';
    const naechst = i >= 0 && k[i + 1] ? `${k[i + 1].nr} ${k[i + 1].titel}` : '';
    const inhalt = k.length ? ` Inhaltsverzeichnis: ${k.slice(0, 40).map((x) => `${x.nr} ${x.titel}${x.seite ? ` (S. ${x.seite})` : ''}`).join('; ')}` : '';
    return `${b.fach}: „${b.titel}“, gerade bei: ${akt}${naechst ? `, als Nächstes: ${naechst}` : ''}.${inhalt}`;
  }).join('\n');
}

export function schuleText(p) {
  const z = (p.zeugnisse || []).map((x) => `${x.jahr} ${x.art}: ${Object.entries(x.noten || {}).map(([f, n]) => `${f} ${n}`).join(', ')}${x.bemerkung ? ` (Bemerkung: ${x.bemerkung})` : ''}`);
  const f = (p.lehrerfeedback || []).slice(0, 6).map((x) => `${x.datum || ''} ${x.fach || ''}${x.von ? ` (${x.von})` : ''}: ${x.notiz}`);
  return `Zeugnisse: ${z.length ? z.join(' | ') : 'k. A.'}\nRückmeldungen von Lehrkräften: ${f.length ? f.join(' | ') : 'k. A.'}`;
}
