import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { setzeSitzung, json, fehler } from '@/lib/auth';

export async function POST(req) {
  const { token, passwort } = await req.json().catch(() => ({}));
  if (String(passwort || '').length < 8) return fehler('Das Passwort braucht mindestens 8 Zeichen.');
  const hash = crypto.createHash('sha256').update(String(token || '')).digest('hex');
  const [f] = await db()`select id from familien where reset_hash = ${hash} and reset_bis > now()`;
  if (!f) return fehler('Der Link ist abgelaufen oder ungültig. Bitte fordere einen neuen an.', 400);
  await db()`update familien set pw_hash = ${await bcrypt.hash(passwort, 11)}, reset_hash = null, reset_bis = null where id = ${f.id}`;
  await setzeSitzung('ace_eltern', { fid: f.id }, 30);
  return json({ ok: true });
}
