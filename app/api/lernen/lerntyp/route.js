import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { aktuellesKind } from '@/lib/zugriff';

export async function POST(req) {
  const k = await aktuellesKind();
  if (!k) return fehler('Nicht angemeldet', 401);
  const { werte } = await req.json().catch(() => ({}));
  const w = Object.fromEntries(['sehen', 'hoeren', 'machen', 'reden'].map((x) => [x, Math.max(0, Math.min(20, Number(werte?.[x]) || 0))]));
  const namen = { sehen: 'mit Bildern, Farben und Skizzen', hoeren: 'durch Zuhören und laut Aufsagen', machen: 'durch Ausprobieren, Bewegung und Selbermachen', reden: 'durch Erklären und Diskutieren' };
  const sortiert = Object.entries(w).sort((a, b) => b[1] - a[1]);
  const text = `lernt am liebsten ${namen[sortiert[0][0]]}, danach ${namen[sortiert[1][0]]} (Werte: ${sortiert.map(([x, n]) => `${x} ${n}`).join(', ')})`;
  const lerntyp = { werte: w, text, am: new Date().toISOString().slice(0, 10) };
  await db()`update kinder set profil = profil || ${db().json({ lerntyp })} where id = ${k.id}`;
  return json({ lerntyp });
}
