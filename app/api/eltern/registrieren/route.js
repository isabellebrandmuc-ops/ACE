import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { setzeSitzung, json, fehler } from '@/lib/auth';

export async function POST(req) {
  const { email, passwort, einwilligung } = await req.json().catch(() => ({}));
  const mail = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return fehler('Bitte eine gültige E-Mail-Adresse angeben.');
  if (String(passwort || '').length < 8) return fehler('Das Passwort braucht mindestens 8 Zeichen.');
  if (!einwilligung) return fehler('Bitte bestätige die Einwilligung.');
  const hash = await bcrypt.hash(passwort, 11);
  const [f] = await db()`insert into familien (email, pw_hash) values (${mail}, ${hash}) on conflict (email) do nothing returning id`;
  if (!f) return fehler('Für diese E-Mail gibt es schon ein Konto.', 409);
  await setzeSitzung('ace_eltern', { fid: f.id }, 30);
  return json({ ok: true });
}
