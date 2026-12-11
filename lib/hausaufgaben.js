import { db } from './db';
import { heute, plusTage } from './zeit';
import { plan, kalenderInfo } from './ai';

const iso = (d) => (d ? (typeof d === 'string' ? d.slice(0, 10) : new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)) : '');
const gleich = (a, b) => (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();

/** Offene Hausaufgaben plus die heute erledigten, sortiert nach Abgabe. */
export async function hausaufgabenListe(kindId, tag = heute()) {
  const r = await db()`select id, fach, aufgabe, to_char(bis, 'YYYY-MM-DD') as bis, erledigt_am, quelle from hausaufgaben
    where kind_id = ${kindId} and (erledigt_am is null or (erledigt_am at time zone 'Europe/Berlin')::date = ${tag}::date)
    order by (erledigt_am is not null), bis nulls last, erstellt_am`;
  return r.map((x) => ({ ...x, bis: x.bis || '', erledigt: !!x.erledigt_am }));
}

/** Nächster Tag (ab morgen), an dem das Fach laut Stundenplan dran ist – Vorschlag für „bis wann“. */
export function naechsteStunde(profil, fach, ab = heute()) {
  for (let i = 1; i <= 21; i++) {
    const d = plusTage(ab, i);
    if (kalenderInfo(profil, d).frei) continue;
    if (plan(profil, d).some((f) => gleich(f, fach) || (f || '').toLowerCase().startsWith((fach || '').toLowerCase().slice(0, 4)))) return d;
  }
  return '';
}

export async function hausaufgabeEintragen(kind, { fach, aufgabe, bis }, quelle = 'kind') {
  aufgabe = String(aufgabe || '').trim().slice(0, 400); fach = String(fach || '').trim().slice(0, 40);
  if (!aufgabe) return null;
  const doppelt = await db()`select id from hausaufgaben where kind_id = ${kind.id} and erledigt_am is null and lower(fach) = lower(${fach}) and lower(aufgabe) = lower(${aufgabe})`;
  if (doppelt.length) return doppelt[0].id;
  const b = /^\d{4}-\d{2}-\d{2}$/.test(String(bis || '')) ? bis : naechsteStunde(kind.profil, fach) || null;
  const [r] = await db()`insert into hausaufgaben (kind_id, fach, aufgabe, bis, quelle) values (${kind.id}, ${fach}, ${aufgabe}, ${b}, ${quelle}) returning id`;
  return r.id;
}

/** Für Ace im Chat. */
export function hausaufgabenText(liste, tag = heute()) {
  const offen = liste.filter((x) => !x.erledigt);
  if (!offen.length) return 'keine offenen';
  return offen.map((x) => `${x.fach}: ${x.aufgabe}${x.bis ? ` (bis ${x.bis}${x.bis < tag ? ', ÜBERFÄLLIG' : x.bis === tag ? ', heute fällig' : ''})` : ''}`).join('; ');
}

export { iso };
