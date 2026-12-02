import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { setzeSitzung, json, fehler } from '@/lib/auth';

export async function POST(req) {
  const { code, pin } = await req.json().catch(() => ({}));
  const c = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const [k] = await db()`select id, pin_hash, fehlversuche, gesperrt_bis from kinder where login_code = ${c}`;
  if (!k || !k.pin_hash) return fehler('Code oder PIN stimmt nicht.', 401);
  if (k.gesperrt_bis && new Date(k.gesperrt_bis) > new Date()) return fehler('Zu viele Versuche. Bitte in 15 Minuten nochmal.', 429);
  if (!(await bcrypt.compare(String(pin || ''), k.pin_hash))) {
    const n = k.fehlversuche + 1;
    await db()`update kinder set fehlversuche = ${n % 5}, gesperrt_bis = ${n >= 5 ? new Date(Date.now() + 15 * 60000).toISOString() : null}::timestamptz where id = ${k.id}`;
    return fehler('Code oder PIN stimmt nicht.', 401);
  }
  await db()`update kinder set fehlversuche = 0, gesperrt_bis = null where id = ${k.id}`;
  await setzeSitzung('ace_kind', { kid: k.id }, 90);
  return json({ ok: true });
}
