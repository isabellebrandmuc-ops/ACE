import crypto from 'node:crypto';
import { db } from '@/lib/db';
import { json } from '@/lib/auth';
import { sendeMail } from '@/lib/mail';

export async function POST(req) {
  const { email } = await req.json().catch(() => ({}));
  const mail = String(email || '').trim().toLowerCase();
  const [f] = await db()`select id, reset_bis from familien where email = ${mail}`;
  // Immer dieselbe Antwort, damit niemand herausfinden kann, welche E-Mails registriert sind.
  const antwort = json({ ok: true });
  if (!f) return antwort;
  if (f.reset_bis && new Date(f.reset_bis).getTime() - Date.now() > 55 * 60000) return antwort; // max. 1 Mail pro 5 Min.
  const token = crypto.randomBytes(32).toString('base64url');
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  await db()`update familien set reset_hash = ${hash}, reset_bis = ${new Date(Date.now() + 3600000).toISOString()}::timestamptz where id = ${f.id}`;
  const basis = process.env.APP_URL || new URL(req.url).origin;
  await sendeMail({
    an: mail,
    betreff: 'Ace: neues Passwort festlegen',
    text: `Hallo,\n\nüber diesen Link legst du ein neues Passwort für dein Ace-Familienkonto fest. Er ist eine Stunde gültig:\n\n${basis}/eltern/passwort-neu?token=${token}\n\nWenn du das nicht angefordert hast, kannst du diese E-Mail ignorieren.\n\nDein Ace-Team`
  });
  return antwort;
}
