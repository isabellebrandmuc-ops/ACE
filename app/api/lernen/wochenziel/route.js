import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';
import { wochenStart } from '@/lib/wochenbericht';
import { heute, plusTage } from '@/lib/zeit';

export async function POST(req) {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const { woche, ziel, bilanz } = await req.json().catch(() => ({}));
  const jetzt = wochenStart(heute()), vorher = plusTage(jetzt, -7);
  const w = woche === vorher ? vorher : jetzt;
  if (typeof ziel === 'string') {
    const z = ziel.trim().slice(0, 300);
    if (!z) return fehler('Bitte ein Ziel eintragen.');
    await db()`insert into wochenziele (kind_id, woche, ziel) values (${k.id}, ${w}, ${z}) on conflict (kind_id, woche) do update set ziel = excluded.ziel`;
  }
  if (bilanz && typeof bilanz === 'object') {
    const b = { ergebnis: ['geschafft', 'teilweise', 'nicht'].includes(bilanz.ergebnis) ? bilanz.ergebnis : 'teilweise', notiz: String(bilanz.notiz || '').slice(0, 500) };
    await db()`update wochenziele set bilanz = ${db().json(b)} where kind_id = ${k.id} and woche = ${w}`;
  }
  const [z] = await db()`select woche, ziel, bilanz from wochenziele where kind_id = ${k.id} and woche = ${w}`;
  return json({ wochenziel: z || null });
}
