import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { eigeneFamilie, aktuellesKind } from '@/lib/zugriff';

export const maxDuration = 30;
const TEIL_MAX = 3_200_000;
const GESAMT_MAX = 14_000_000; // ca. 10 MB Datei als base64

// Nimmt ein Teilstück einer großen Datei an (Vercel erlaubt pro Anfrage nur ca. 4,5 MB).
export async function POST(req) {
  const fid = (await eigeneFamilie()) || (await aktuellesKind())?.familie_id;
  if (!fid) return fehler('Nicht angemeldet', 401);
  const { id, nr, daten } = await req.json().catch(() => ({}));
  if (!/^[0-9a-f-]{36}$/i.test(String(id || '')) || !Number.isInteger(nr) || nr < 0 || nr > 10) return fehler('Ungültig');
  if (typeof daten !== 'string' || !daten.length || daten.length > TEIL_MAX || !/^[A-Za-z0-9+/=]+$/.test(daten)) return fehler('Ungültiges Teilstück');
  await db()`delete from uploads where erstellt_am < now() - interval '3 hours'`;
  const [s] = await db()`select coalesce(sum(length(daten)), 0)::int as n from uploads where id = ${id} and familie_id = ${fid}`;
  if (s.n + daten.length > GESAMT_MAX) return fehler('Die Datei ist zu groß (höchstens 10 MB).', 413);
  await db()`insert into uploads (id, familie_id, nr, daten) values (${id}, ${fid}, ${nr}, ${daten}) on conflict (id, nr) do update set daten = excluded.daten`;
  return json({ ok: true });
}
