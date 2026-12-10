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
export const profilFelder = ['alter', 'klasse', 'schulart', 'bundesland', 'ort', 'schule', 'sprachen', 'buecher', 'fokus', 'hinweise', 'interessen', 'motivation', 'staerken', 'noten', 'dauer', 'lernzeit', 'unterstuetzung', 'vokabelfaecher', 'fokusminuten', 'vokabelregeln'];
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
  const txt = (v, n) => String(v ?? '').slice(0, n);
  p.zeugnisse = (Array.isArray(input.zeugnisse) ? input.zeugnisse : []).slice(0, 20).map((z) => ({
    jahr: txt(z?.jahr, 20), art: txt(z?.art, 40), bemerkung: txt(z?.bemerkung, 1500),
    noten: Object.fromEntries(Object.entries(z?.noten && typeof z.noten === 'object' ? z.noten : {}).slice(0, 25).map(([f, n]) => [txt(f, 40), txt(n, 10)]).filter(([f]) => f))
  })).filter((z) => z.jahr || Object.keys(z.noten).length);
  p.lehrerfeedback = (Array.isArray(input.lehrerfeedback) ? input.lehrerfeedback : []).slice(0, 40).map((f) => ({
    datum: /^\d{4}-\d{2}-\d{2}$/.test(f?.datum) ? f.datum : '', fach: txt(f?.fach, 40), von: txt(f?.von, 60), notiz: txt(f?.notiz, 1500)
  })).filter((f) => f.notiz).sort((a, b) => (b.datum || '').localeCompare(a.datum || ''));
  if (input.lerntyp && typeof input.lerntyp === 'object') p.lerntyp = { werte: input.lerntyp.werte || {}, text: String(input.lerntyp.text || '').slice(0, 300), am: String(input.lerntyp.am || '').slice(0, 10) };
  return p;
}

/** Kind selbst oder Eltern mit ?kind=<id> (bzw. body.kind). */
export async function kindOderEltern(req, body) {
  const kid = (req ? new URL(req.url).searchParams.get('kind') : null) || body?.kind;
  const fid = await eigeneFamilie();
  if (fid && kid) { const k = await kindVonFamilie(fid, kid); return k ? { k, fid, von: 'eltern' } : null; }
  const k = await aktuellesKind();
  return k ? { k, fid: k.familie_id, von: 'kind' } : null;
}
