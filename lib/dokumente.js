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

/** Für Aces Kontext: Überblick aller Unterlagen und Volltext der Unterlagen für heute, morgen und anstehende Prüfungen. */
export async function dokumenteText(kind, tag) {
  const liste = await db()`select fach, art, titel, zusammenfassung, inhalt, erstellt_am from dokumente where kind_id = ${kind.id} order by erstellt_am desc limit 80`;
  if (!liste.length) return 'Keine Unterlagen in den Fächern gespeichert.';
  const wichtig = [...plan(kind.profil, tag), ...plan(kind.profil, naechsterSchultag(tag)), ...anstehendePruefungen(kind.profil, tag, 14).map((x) => x.fach)];
  const ueberblick = liste.map((d) => `- ${d.fach} | ${d.art}: ${d.titel} (${String(d.erstellt_am).slice(0, 10)}) – ${d.zusammenfassung}`).join('\n');
  let budget = 14000; const voll = [];
  for (const d of liste) {
    if (!wichtig.some((f) => gleichesFach(f, d.fach))) continue;
    const t = d.inhalt.slice(0, Math.min(5000, budget)); if (t.length < 200) break;
    voll.push(`[${d.fach} – ${d.titel}]\n${t}`); budget -= t.length;
  }
  return `UNTERLAGEN IN DEN FÄCHERN (von Eltern oder Kind gespeichert):\n${ueberblick}${voll.length ? `\nVOLLTEXT der Unterlagen für heute, den nächsten Schultag und anstehende Prüfungen:\n${voll.join('\n\n')}` : ''}`;
}
