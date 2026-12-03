import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { eigeneFamilie, kindVonFamilie } from '@/lib/zugriff';

async function laden(params) {
  const fid = await eigeneFamilie();
  if (!fid) return [null, fehler('Nicht angemeldet', 401)];
  const k = await kindVonFamilie(fid, (await params).id);
  if (!k) return [null, fehler('Nicht gefunden', 404)];
  return [k, null];
}
const sauber = (b) => ({
  fach: String(b.fach || '').slice(0, 40), titel: String(b.titel || '').slice(0, 200), aktuell: String(b.aktuell || '').slice(0, 200),
  kapitel: (Array.isArray(b.kapitel) ? b.kapitel : []).slice(0, 120).map((x) => ({ nr: String(x?.nr ?? '').slice(0, 12), titel: String(x?.titel ?? '').slice(0, 200), seite: String(x?.seite ?? '').slice(0, 8) })).filter((x) => x.titel)
});
export async function GET(req, { params }) {
  const [k, err] = await laden(params); if (err) return err;
  return json({ buecher: await db()`select id, fach, titel, kapitel, aktuell, aktualisiert_am from buecher where kind_id = ${k.id} order by fach` });
}
export async function POST(req, { params }) {
  const [k, err] = await laden(params); if (err) return err;
  const body = await req.json().catch(() => ({}));
  const b = sauber(body);
  if (!b.fach && !b.titel) return fehler('Bitte Fach oder Titel angeben.');
  if (body.id && /^[0-9a-f-]{36}$/i.test(body.id)) {
    await db()`update buecher set fach = ${b.fach}, titel = ${b.titel}, kapitel = ${db().json(b.kapitel)}, aktuell = ${b.aktuell}, aktualisiert_am = now() where id = ${body.id} and kind_id = ${k.id}`;
    return json({ id: body.id });
  }
  const [n] = await db()`select count(*)::int as n from buecher where kind_id = ${k.id}`;
  if (n.n >= 20) return fehler('Höchstens 20 Bücher pro Kind.');
  const [r] = await db()`insert into buecher (kind_id, fach, titel, kapitel, aktuell) values (${k.id}, ${b.fach}, ${b.titel}, ${db().json(b.kapitel)}, ${b.aktuell}) returning id`;
  return json({ id: r.id });
}
export async function DELETE(req, { params }) {
  const [k, err] = await laden(params); if (err) return err;
  const id = new URL(req.url).searchParams.get('buch') || '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return fehler('Ungültig');
  await db()`delete from buecher where id = ${id} and kind_id = ${k.id}`;
  return json({ ok: true });
}
