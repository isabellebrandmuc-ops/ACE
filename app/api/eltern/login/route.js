import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { setzeSitzung, json, fehler } from '@/lib/auth';

export async function POST(req) {
  const { email, passwort } = await req.json().catch(() => ({}));
  const mail = String(email || '').trim().toLowerCase();
  const [f] = await db()`select id, pw_hash from familien where email = ${mail} union all select familie_id as id, pw_hash from eltern where email = ${mail} limit 1`;
  if (!f || !(await bcrypt.compare(String(passwort || ''), f.pw_hash))) return fehler('E-Mail oder Passwort stimmt nicht.', 401);
  await setzeSitzung('ace_eltern', { fid: f.id }, 30);
  return json({ ok: true });
}
