import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { eigeneFamilie, kindVonFamilie } from '@/lib/zugriff';

export async function POST(req, { params }) {
  const fid = await eigeneFamilie();
  if (!fid) return fehler('Nicht angemeldet', 401);
  const k = await kindVonFamilie(fid, (await params).id);
  if (!k) return fehler('Nicht gefunden', 404);
  const { pin } = await req.json().catch(() => ({}));
  if (!/^\d{4,6}$/.test(String(pin || ''))) return fehler('Die PIN braucht 4 bis 6 Ziffern.');
  await db()`update kinder set pin_hash = ${await bcrypt.hash(String(pin), 10)}, fehlversuche = 0, gesperrt_bis = null where id = ${k.id}`;
  return json({ ok: true });
}
