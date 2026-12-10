import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { kindOderEltern } from '@/lib/zugriff';
import { verbrauche } from '@/lib/limit';
import { ki, MODELL, NOTENPLAN_PROMPT, textAus } from '@/lib/ai';
import { schultageBis, landCode } from '@/lib/kalender';
import { gleichesFach } from '@/lib/dokumente';
import { heute } from '@/lib/zeit';

export const maxDuration = 60;
const GROSS = ['Schulaufgabe'];

/** Welche Note braucht man in der nächsten Prüfung für den Ziel-Schnitt? */
function benoetigt(noten, zielSchnitt, art) {
  const g = noten.filter((n) => GROSS.includes(n.art)).map((n) => +n.note), k = noten.filter((n) => !GROSS.includes(n.art)).map((n) => +n.note);
  const gross = GROSS.includes(art);
  for (let x = 1; x <= 6.0001; x += 0.5) {
    const g2 = gross ? [...g, x] : g, k2 = gross ? k : [...k, x];
    const m = (a) => (a.length ? a.reduce((s, y) => s + y, 0) / a.length : null);
    const sg = m(g2), sk = m(k2);
    const s = sg != null && sk != null ? (sg + sk) / 2 : sg ?? sk;
    if (s > zielSchnitt + 0.0001) return x === 1 ? 1 : x - 0.5; // schlechteste Note, die noch reicht
  }
  return 6;
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const w = await kindOderEltern(req, body);
  if (!w) return fehler('Nicht angemeldet', 401);
  const zuViel = await verbrauche(w.fid, 'abschluss');
  if (zuViel) return fehler(zuViel, 429);
  const fach = String(body.fach || '').slice(0, 40), ziel = Number(String(body.ziel || '').replace(',', '.'));
  if (!fach || !(ziel >= 1 && ziel <= 6)) return fehler('Bitte Fach und Zielnote angeben.');
  const zielArt = body.zielArt === 'note' ? 'note' : 'schnitt';
  const p = w.k.profil || {};
  const pr = (p.pruefungen || []).filter((x) => gleichesFach(x.fach, fach) && x.datum >= heute()).sort((a, b) => a.datum.localeCompare(b.datum))[0];
  const datum = body.datum || pr?.datum || '', art = body.art || pr?.art || 'Schulaufgabe';
  const imFach = (await db()`select fach, art, note::float as note, to_char(datum, 'YYYY-MM-DD') as datum from noten where kind_id = ${w.k.id}`).filter((n) => gleichesFach(n.fach, fach));
  const doks = (await db()`select fach, titel from dokumente where kind_id = ${w.k.id}`).filter((d) => gleichesFach(d.fach, fach)).map((d) => d.titel).join('; ');
  const buch = (await db()`select fach, aktuell from buecher where kind_id = ${w.k.id}`).find((b) => gleichesFach(b.fach, fach));
  const d = { fach, ziel, zielArt, art, datum, thema: body.thema || pr?.thema || '', noten: imFach, unterlagen: doks, kapitel: buch?.aktuell,
    tage: datum ? Math.round((Date.parse(datum) - Date.parse(heute())) / 86400000) : null,
    schultage: datum ? schultageBis(heute(), datum, landCode(p.bundesland)) : null,
    benoetigt: zielArt === 'schnitt' && imFach.length ? benoetigt(imFach, ziel, art) : zielArt === 'note' ? ziel : null };
  try {
    const msg = await ki().messages.create({ model: MODELL(), max_tokens: 4000, messages: [{ role: 'user', content: NOTENPLAN_PROMPT(w.k.name, p, d) }] });
    const text = textAus(msg).trim();
    const titel = `Lernplan ${fach}${datum ? ` bis ${datum.split('-').reverse().join('.')}` : ''} (Ziel ${String(ziel).replace('.', ',')})`;
    await db()`insert into dokumente (kind_id, fach, art, titel, zusammenfassung, inhalt, von) values (${w.k.id}, ${fach}, 'Lernplan', ${titel}, ${`Plan für ${art}${d.benoetigt != null ? `, nötig etwa eine ${d.benoetigt}` : ''}`}, ${text}, ${w.von})`;
    return json({ plan: text, titel, benoetigt: d.benoetigt, pruefung: { art, datum } });
  } catch (e) { console.error(e); return fehler('Ace konnte den Plan gerade nicht erstellen. Bitte nochmal versuchen.', 502); }
}
