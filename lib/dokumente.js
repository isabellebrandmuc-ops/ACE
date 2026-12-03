import { db } from './db';
import { plan, anstehendePruefungen } from './ai';
import { naechsterSchultag } from './zeit';

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-zäöüß]/g, '').slice(0, 4);
export const gleichesFach = (a, b) => norm(a) && norm(a) === norm(b);

/** Fächer eines Kindes: aus Stundenplan, Büchern und Unterlagen. */
export async function faecherVon(kind) {
  const ausPlan = Object.values(kind.profil?.plan || {}).flat().map((x) => String(x || '').trim()).filter(Boolean);
  const b = await db()`select distinct fach from buecher where kind_id = ${kind.id} and fach <> ''`;
  const d = await db()`select distinct fach from dokumente where kind_id = ${kind.id} and fach <> ''`;
  const alle = [];
  for (const f of [...ausPlan, ...b.map((x) => x.fach), ...d.map((x) => x.fach)]) if (!alle.some((a) => gleichesFach(a, f))) alle.push(f);
  return alle.sort((a, b2) => a.localeCompare(b2, 'de'));
}

const STOP = new Set('aber alle als auch auf aus bei bin bis das dass dem den der des die dies doch dort durch ein eine einem einen einer eines für hab habe hat hier ich ihr ist jetzt kann mal mir mit nach nicht noch nun oder ohne sich sie sind so über um und uns von vor war was wie wir wird zu zum zur bitte mich frag fragen üben aufgabe aufgaben seite'.split(' '));
const woerter = (t) => String(t || '').toLowerCase().match(/[a-zäöüß]{4,}/g) || [];

/** Lange Unterlage: die passendsten Abschnitte (nach Seiten oder Absätzen) für die Stichworte, in Originalreihenfolge. */
export function abschnitte(inhalt, stichworte, budget = 8000) {
  if (inhalt.length <= budget) return inhalt;
  let teile = inhalt.split(/\n(?=--- Seite \d+ ---)/);
  if (teile.length < 3) teile = inhalt.match(/[\s\S]{1,1800}(?:\n|$)/g) || [inhalt];
  const sw = [...new Set(woerter(stichworte).filter((w) => !STOP.has(w)))].map((w) => w.slice(0, 6));
  const bewertet = teile.map((t, i) => { const l = t.toLowerCase(); return { i, t, p: sw.reduce((n, w) => n + (l.split(w).length - 1), 0) }; });
  const wahl = [...bewertet].sort((a, b) => b.p - a.p || a.i - b.i);
  const nehmen = []; let rest = budget;
  if (!sw.length || !wahl[0].p) { nehmen.push(...bewertet.slice(0, 3)); } // nichts passt: Anfang
  else for (const x of wahl) { if (!x.p || x.t.length > rest) continue; nehmen.push(x); rest -= x.t.length; if (rest < 500) break; }
  return `[Auszug aus einer längeren Unterlage – passende Abschnitte]\n` + nehmen.sort((a, b) => a.i - b.i).map((x) => x.t.slice(0, budget)).join('\n…\n');
}

/** Für Aces Kontext: Überblick aller Unterlagen und Volltext der Unterlagen für heute, morgen und anstehende Prüfungen. */
export async function dokumenteText(kind, tag, frage = '', themen = '') {
  const liste = await db()`select fach, art, titel, zusammenfassung, inhalt, erstellt_am from dokumente where kind_id = ${kind.id} order by erstellt_am desc limit 80`;
  if (!liste.length) return 'Keine Unterlagen in den Fächern gespeichert.';
  const wichtig = [...plan(kind.profil, tag), ...plan(kind.profil, naechsterSchultag(tag)), ...anstehendePruefungen(kind.profil, tag, 14).map((x) => x.fach)];
  const ueberblick = liste.map((d) => `- ${d.fach} | ${d.art}: ${d.titel} (${String(d.erstellt_am).slice(0, 10)}) – ${d.zusammenfassung}`).join('\n');
  let budget = 14000; const voll = [];
  for (const d of liste) {
    if (!wichtig.some((f) => gleichesFach(f, d.fach))) continue;
    if (budget < 500) break;
    const t = abschnitte(d.inhalt, `${frage} ${themen}`, Math.min(5000, budget));
    voll.push(`[${d.fach} – ${d.titel}]\n${t}`); budget -= t.length;
  }
  return `UNTERLAGEN IN DEN FÄCHERN (von Eltern oder Kind gespeichert):\n${ueberblick}${voll.length ? `\nVOLLTEXT der Unterlagen für heute, den nächsten Schultag und anstehende Prüfungen:\n${voll.join('\n\n')}` : ''}`;
}
