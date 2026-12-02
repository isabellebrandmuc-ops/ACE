import { db } from './db';
import { elternSitzung, kindSitzung } from './auth';

export async function eigeneFamilie() {
  const s = await elternSitzung();
  return s?.fid || null;
}
export async function kindVonFamilie(fid, kid) {
  if (!/^[0-9a-f-]{36}$/i.test(kid || '')) return null;
  const [k] = await db()`select * from kinder where id = ${kid} and familie_id = ${fid}`;
  return k || null;
}
export async function aktuellesKind() {
  const s = await kindSitzung();
  if (!s?.kid) return null;
  const [k] = await db()`select * from kinder where id = ${s.kid}`;
  return k || null;
}
export const profilFelder = ['alter', 'klasse', 'schulart', 'bundesland', 'ort', 'schule', 'sprachen', 'buecher', 'fokus', 'hinweise', 'interessen', 'motivation', 'staerken', 'noten', 'dauer', 'lernzeit', 'unterstuetzung', 'vokabelfaecher'];
export function saubererProfil(input = {}) {
  const p = {};
  for (const f of profilFelder) p[f] = String(input[f] ?? '').slice(0, 2000);
  p.plan = {};
  for (const t of ['Mo', 'Di', 'Mi', 'Do', 'Fr']) {
    const z = Array.isArray(input.plan?.[t]) ? input.plan[t] : [];
    p.plan[t] = Array.from({ length: 8 }, (_, i) => String(z[i] ?? '').slice(0, 40));
  }
  p.pruefungen = (Array.isArray(input.pruefungen) ? input.pruefungen : []).slice(0, 30)
    .map((x) => ({ datum: /^\d{4}-\d{2}-\d{2}$/.test(x?.datum) ? x.datum : '', fach: String(x?.fach ?? '').slice(0, 40), art: String(x?.art ?? '').slice(0, 40), thema: String(x?.thema ?? '').slice(0, 300) }))
    .filter((x) => x.datum && x.fach)
    .sort((a, b) => a.datum.localeCompare(b.datum));
  return p;
}
