import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { eigeneFamilie } from '@/lib/zugriff';

export async function GET() {
  const fid = await eigeneFamilie();
  if (!fid) return fehler('Nicht angemeldet', 401);
  const [f] = await db()`select email, wochenbericht_mail, tagesupdate_mail from familien where id = ${fid}`;
  return json(f);
}
export async function POST(req) {
  const fid = await eigeneFamilie();
  if (!fid) return fehler('Nicht angemeldet', 401);
  const b = await req.json().catch(() => ({}));
  if ('wochenbericht_mail' in b) await db()`update familien set wochenbericht_mail = ${!!b.wochenbericht_mail} where id = ${fid}`;
  if ('tagesupdate_mail' in b) await db()`update familien set tagesupdate_mail = ${!!b.tagesupdate_mail} where id = ${fid}`;
  return json({ ok: true });
}
