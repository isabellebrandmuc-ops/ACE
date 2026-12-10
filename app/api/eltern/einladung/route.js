import { randomBytes } from 'node:crypto';
import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { eigeneFamilie } from '@/lib/zugriff';

// Einladungslink für ein weiteres Elternteil (7 Tage gültig)
export async function POST(req) {
  const fid = await eigeneFamilie();
  if (!fid) return fehler('Nicht angemeldet', 401);
  const token = randomBytes(24).toString('base64url');
  await db()`insert into einladungen (token, familie_id, gueltig_bis) values (${token}, ${fid}, now() + interval '7 days')`;
  const basis = process.env.APP_URL || new URL(req.url).origin;
  return json({ link: `${basis}/eltern/einladung?t=${token}` });
}
export async function GET() {
  const fid = await eigeneFamilie();
  if (!fid) return fehler('Nicht angemeldet', 401);
  const [h] = await db()`select email from familien where id = ${fid}`;
  const weitere = await db()`select email from eltern where familie_id = ${fid} order by erstellt_am`;
  return json({ konten: [h?.email, ...weitere.map((x) => x.email)].filter(Boolean) });
}
