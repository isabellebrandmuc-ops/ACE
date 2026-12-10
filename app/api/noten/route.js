import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { kindOderEltern } from '@/lib/zugriff';
import { PUNKTE } from '@/lib/punkte';

export const ARTEN = ['Schulaufgabe', 'Ex', 'Test', 'Abfrage', 'Referat', 'Mündlich', 'Sonstiges'];
export const GROSS = ['Schulaufgabe'];

/** Schnitt pro Fach: große und kleine Leistungsnachweise je zur Hälfte (übliche Regel am bayerischen Gymnasium). */
function schnitte(noten, zielnoten) {
  const faecher = {};
  for (const n of noten) (faecher[n.fach] ||= []).push(n);
  return Object.entries(faecher).map(([fach, l]) => {
    const g = l.filter((n) => GROSS.includes(n.art)).map((n) => +n.note), k = l.filter((n) => !GROSS.includes(n.art)).map((n) => +n.note);
    const m = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
    const sg = m(g), sk = m(k);
    const schnitt = sg != null && sk != null ? (sg + sk) / 2 : sg ?? sk;
    return { fach, schnittGross: sg, schnittKlein: sk, schnitt, anzahl: l.length, ziel: zielnoten?.[fach] ?? null };
  }).sort((a, b) => a.fach.localeCompare(b.fach, 'de'));
}

export async function GET(req) {
  const w = await kindOderEltern(req);
  if (!w) return fehler('Nicht angemeldet', 401);
  const noten = await db()`select id, fach, art, note::float as note, to_char(datum, 'YYYY-MM-DD') as datum, thema, von from noten where kind_id = ${w.k.id} order by datum desc, erstellt_am desc`;
  const [z] = await db()`select zielnoten from kinder where id = ${w.k.id}`;
  const faecher = [...new Set([...Object.values(w.k.profil?.plan || {}).flat().filter(Boolean), ...noten.map((n) => n.fach)])].sort((a, b) => a.localeCompare(b, 'de'));
  return json({ noten, schnitte: schnitte(noten, z?.zielnoten), arten: ARTEN, faecher, zielnoten: z?.zielnoten || {}, pruefungen: w.k.profil?.pruefungen || [] });
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const w = await kindOderEltern(req, body);
  if (!w) return fehler('Nicht angemeldet', 401);
  if (body.ziel) { // Zielnote für ein Fach setzen
    const fach = String(body.ziel.fach || '').slice(0, 40), note = Number(String(body.ziel.note || '').replace(',', '.'));
    if (!fach) return fehler('Fach fehlt');
    await db()`update kinder set zielnoten = zielnoten || ${db().json({ [fach]: note >= 1 && note <= 6 ? note : null })} where id = ${w.k.id}`;
    return json({ ok: true });
  }
  const note = Number(String(body.note || '').replace(',', '.'));
  const fach = String(body.fach || '').trim().slice(0, 40);
  if (!fach || !(note >= 1 && note <= 6)) return fehler('Bitte Fach und eine Note zwischen 1 und 6 angeben.');
  const datum = /^\d{4}-\d{2}-\d{2}$/.test(String(body.datum || '')) ? body.datum : new Date().toISOString().slice(0, 10);
  const [r] = await db()`insert into noten (kind_id, fach, art, note, datum, thema, von) values (${w.k.id}, ${fach}, ${ARTEN.includes(body.art) ? body.art : 'Sonstiges'}, ${note}, ${datum}, ${String(body.thema || '').slice(0, 200)}, ${w.von}) returning id`;
  if (w.von === 'kind') await db()`insert into punkte (kind_id, tag, grund, punkte) values (${w.k.id}, current_date, ${'note:' + r.id}, ${PUNKTE.note}) on conflict do nothing`;
  return json({ id: r.id });
}

export async function DELETE(req) {
  const w = await kindOderEltern(req);
  if (!w) return fehler('Nicht angemeldet', 401);
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return fehler('Ungültig');
  await db()`delete from noten where id = ${id} and kind_id = ${w.k.id}`;
  return json({ ok: true });
}
