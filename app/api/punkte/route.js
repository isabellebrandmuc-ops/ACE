import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { kindOderEltern, eigeneFamilie } from '@/lib/zugriff';
import { punkteStand, grundText } from '@/lib/punkte';

export async function GET(req) {
  const w = await kindOderEltern(req);
  if (!w) return fehler('Nicht angemeldet', 401);
  const verlauf = (await db()`select to_char(tag, 'YYYY-MM-DD') as tag, grund, punkte from punkte where kind_id = ${w.k.id} order by erstellt_am desc limit 40`).map((x) => ({ ...x, text: grundText(x.grund) }));
  const belohnungen = await db()`select id, titel, kosten from belohnungen where familie_id = ${w.fid} and aktiv order by kosten`;
  const einloesungen = await db()`select id, titel, kosten, status, erstellt_am from einloesungen where kind_id = ${w.k.id} order by erstellt_am desc limit 30`;
  return json({ ...(await punkteStand(w.k.id)), verlauf, belohnungen, einloesungen });
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const w = await kindOderEltern(req, body);
  if (!w) return fehler('Nicht angemeldet', 401);
  // Kind löst eine Belohnung ein
  if (body.einloesen) {
    const [b] = await db()`select id, titel, kosten from belohnungen where id = ${body.einloesen} and familie_id = ${w.fid} and aktiv`;
    if (!b) return fehler('Belohnung nicht gefunden', 404);
    const s = await punkteStand(w.k.id);
    if (s.stand < b.kosten) return fehler(`Dafür brauchst du ${b.kosten} Punkte, du hast ${s.stand}.`);
    await db()`insert into einloesungen (kind_id, belohnung_id, titel, kosten) values (${w.k.id}, ${b.id}, ${b.titel}, ${b.kosten})`;
    return json({ ok: true });
  }
  // Ab hier nur Eltern
  if (w.von !== 'eltern' || !(await eigeneFamilie())) return fehler('Nur für Eltern', 403);
  if (body.belohnung) {
    const titel = String(body.belohnung.titel || '').trim().slice(0, 100), kosten = Math.round(Number(body.belohnung.kosten));
    if (!titel || !(kosten > 0 && kosten <= 100000)) return fehler('Bitte Belohnung und Punkte angeben.');
    await db()`insert into belohnungen (familie_id, titel, kosten) values (${w.fid}, ${titel}, ${kosten})`;
    return json({ ok: true });
  }
  if (body.entfernen) { await db()`update belohnungen set aktiv = false where id = ${body.entfernen} and familie_id = ${w.fid}`; return json({ ok: true }); }
  if (body.einloesung && ['erfuellt', 'abgelehnt'].includes(body.status)) {
    await db()`update einloesungen set status = ${body.status} where id = ${body.einloesung} and kind_id = ${w.k.id} and status = 'offen'`;
    return json({ ok: true });
  }
  if (body.bonus) { // Eltern vergeben Extrapunkte
    const p = Math.round(Number(body.bonus.punkte));
    if (!(p > 0 && p <= 500)) return fehler('Bitte 1 bis 500 Punkte.');
    await db()`insert into punkte (kind_id, tag, grund, punkte) values (${w.k.id}, current_date, ${'bonus:' + Date.now() + ':' + String(body.bonus.grund || 'Extra').slice(0, 60)}, ${p})`;
    return json({ ok: true });
  }
  return fehler('Unbekannte Aktion');
}
