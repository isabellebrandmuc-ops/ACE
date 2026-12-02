import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import crypto from 'node:crypto';
import { einstellung } from './db';

// Eigener SESSION_SECRET (mind. 32 Zeichen) hat Vorrang; sonst erzeugt die App einmalig einen und speichert ihn in der Datenbank.
let schluessel;
async function key() {
  if (!schluessel) {
    const s = process.env.SESSION_SECRET;
    const wert = s && s.length >= 32 ? s : await einstellung('session_secret', () => crypto.randomBytes(48).toString('base64url'));
    schluessel = new TextEncoder().encode(wert);
  }
  return schluessel;
}
const OPTS = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' };

export async function setzeSitzung(name, daten, tage) {
  const token = await new SignJWT(daten).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime(`${tage}d`).sign(await key());
  (await cookies()).set(name, token, { ...OPTS, maxAge: tage * 86400 });
}
async function lies(name) {
  const t = (await cookies()).get(name)?.value;
  if (!t) return null;
  try { return (await jwtVerify(t, await key())).payload; } catch { return null; }
}
export const elternSitzung = () => lies('ace_eltern');
export const kindSitzung = () => lies('ace_kind');
export async function abmelden() { const c = await cookies(); c.delete('ace_eltern'); c.delete('ace_kind'); }

export const json = (data, status = 200) => Response.json(data, { status });
export const fehler = (msg, status = 400) => Response.json({ fehler: msg }, { status });
