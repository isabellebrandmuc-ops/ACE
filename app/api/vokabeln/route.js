import { vokabelRegeln } from '@/lib/vokabelregeln';
import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { heute } from '@/lib/zeit';

export async function GET() {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const vokabeln = await db()`select id, fach, wort, bedeutung, kasten, faellig, merkhilfe from vokabeln where kind_id = ${k.id} order by erstellt_am desc limit 2000`;
  return json({ vokabeln, heute: heute(), regeln: vokabelRegeln(k.profil) });
}
export async function POST(req) {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const { liste } = await req.json().catch(() => ({}));
  const neu = (Array.isArray(liste) ? liste : []).slice(0, 200)
    .map((v) => ({ fach: String(v.fach || '').trim().slice(0, 40), wort: String(v.wort || '').trim().slice(0, 200), bedeutung: String(v.bedeutung || '').trim().slice(0, 300) }))
    .filter((v) => v.wort && v.bedeutung);
  const vorhanden = new Set((await db()`select lower(wort) as w, fach from vokabeln where kind_id = ${k.id}`).map((r) => r.w + '|' + r.fach));
  const rein = neu.filter((v) => !vorhanden.has(v.wort.toLowerCase() + '|' + v.fach));
  const t = heute();
  for (const v of rein) await db()`insert into vokabeln (kind_id, fach, wort, bedeutung, faellig) values (${k.id}, ${v.fach}, ${v.wort}, ${v.bedeutung}, ${t})`;
  return json({ neu: rein.length });
}
export async function DELETE(req) {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return fehler('Ungültig');
  await db()`delete from vokabeln where id = ${id} and kind_id = ${k.id}`;
  return json({ ok: true });
}
