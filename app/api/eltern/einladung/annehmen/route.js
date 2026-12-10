import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { json, fehler, setzeSitzung } from '@/lib/auth';

export async function POST(req) {
  const { token, email, passwort } = await req.json().catch(() => ({}));
  const [e] = await db()`select familie_id from einladungen where token = ${String(token || '')} and gueltig_bis > now()`;
  if (!e) return fehler('Der Einladungslink ist abgelaufen oder ungültig. Bitte einen neuen anfordern.', 410);
  const mail = String(email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return fehler('Bitte eine gültige E-Mail-Adresse angeben.');
  if (String(passwort || '').length < 8) return fehler('Das Passwort braucht mindestens 8 Zeichen.');
  const [schon] = await db()`select 1 from familien where email = ${mail} union select 1 from eltern where email = ${mail}`;
  if (schon) return fehler('Diese E-Mail-Adresse hat schon ein Konto.');
  await db()`insert into eltern (familie_id, email, pw_hash) values (${e.familie_id}, ${mail}, ${await bcrypt.hash(String(passwort), 10)})`;
  await db()`delete from einladungen where token = ${String(token)}`;
  await setzeSitzung('ace_eltern', { fid: e.familie_id }, 30);
  return json({ ok: true });
}
