import crypto from 'node:crypto';
import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { eigeneFamilie, saubererProfil } from '@/lib/zugriff';

const ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code = () => Array.from(crypto.randomBytes(6), (b) => ZEICHEN[b % ZEICHEN.length]).join('');

export async function GET() {
  const fid = await eigeneFamilie();
  if (!fid) return fehler('Nicht angemeldet', 401);
  const kinder = await db()`select id, name, profil, login_code, (pin_hash is not null) as hat_pin from kinder where familie_id = ${fid} order by erstellt_am`;
  return json({ kinder });
}
export async function POST(req) {
  const fid = await eigeneFamilie();
  if (!fid) return fehler('Nicht angemeldet', 401);
  const { name } = await req.json().catch(() => ({}));
  const n = String(name || '').trim().slice(0, 40);
  if (!n) return fehler('Bitte einen Namen angeben.');
  const p = saubererProfil({ bundesland: 'Bayern', schulart: 'Gymnasium' });
  for (let i = 0; i < 5; i++) {
    const [k] = await db()`insert into kinder (familie_id, name, profil, login_code) values (${fid}, ${n}, ${db().json(p)}, ${code()}) on conflict (login_code) do nothing returning id`;
    if (k) return json({ id: k.id });
  }
  return fehler('Bitte nochmal versuchen.', 500);
}
