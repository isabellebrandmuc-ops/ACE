import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { eigeneFamilie, kindVonFamilie, aktuellesKind } from '@/lib/zugriff';
import { verbrauche } from '@/lib/limit';
import { anhangBloecke } from '@/lib/anhang';
import { ki, MODELL, DOKUMENT_PROMPT, textAus, jsonAlle } from '@/lib/ai';
import { faecherVon } from '@/lib/dokumente';

export const maxDuration = 60;
const ARTEN = ['Arbeitsblatt', 'Aufgaben', 'Merkblatt', 'Hefteintrag', 'Lösungen', 'Probe/Test', 'Buchseiten', 'Sonstiges'];

// Eltern (mit ?kind=) oder Kind selbst
async function wer(req, body) {
  const kid = new URL(req.url).searchParams.get('kind') || body?.kind;
  const fid = await eigeneFamilie();
  if (fid && kid) { const k = await kindVonFamilie(fid, kid); return k ? { k, fid, von: 'eltern' } : null; }
  const k = await aktuellesKind();
  return k ? { k, fid: k.familie_id, von: 'kind' } : null;
}

export async function GET(req) {
  const w = await wer(req);
  if (!w) return fehler('Nicht angemeldet', 401);
  const id = new URL(req.url).searchParams.get('id');
  if (id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return fehler('Ungültig');
    const [d] = await db()`select id, fach, art, titel, zusammenfassung, inhalt, von, erstellt_am from dokumente where id = ${id} and kind_id = ${w.k.id}`;
    return d ? json({ dokument: d }) : fehler('Nicht gefunden', 404);
  }
  const dokumente = await db()`select id, fach, art, titel, zusammenfassung, von, erstellt_am from dokumente where kind_id = ${w.k.id} order by erstellt_am desc limit 500`;
  return json({ dokumente, faecher: await faecherVon(w.k), arten: ARTEN });
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const w = await wer(req, body);
  if (!w) return fehler('Nicht angemeldet', 401);
  const fach = String(body.fach || '').trim().slice(0, 40);
  const art = ARTEN.includes(body.art) ? body.art : 'Sonstiges';
  // Umbenennen / verschieben
  if (body.id) {
    if (!/^[0-9a-f-]{36}$/i.test(body.id)) return fehler('Ungültig');
    await db()`update dokumente set fach = ${fach}, art = ${art}, titel = ${String(body.titel || '').slice(0, 120)} where id = ${body.id} and kind_id = ${w.k.id}`;
    return json({ ok: true });
  }
  const [n] = await db()`select count(*)::int as n from dokumente where kind_id = ${w.k.id}`;
  if (n.n >= 500) return fehler('Höchstens 500 Unterlagen pro Kind. Bitte alte löschen.');
  const zuViel = await verbrauche(w.fid, w.von === 'eltern' ? 'scans' : 'fotos');
  if (zuViel) return fehler(zuViel, 429);
  const bloecke = await anhangBloecke(body, w.fid, 8);
  if (!bloecke.length) return fehler('Keine Fotos oder PDFs erhalten.');
  try {
    const msg = await ki().messages.create({ model: MODELL(), max_tokens: 6000, messages: [{ role: 'user', content: [...bloecke, { type: 'text', text: DOKUMENT_PROMPT(w.k.name, w.k.profil, fach, art) }] }] });
    const text = textAus(msg);
    const [kopf, ...rest] = text.split('===INHALT===');
    const meta = jsonAlle(kopf)[0] || {};
    const d = { ...meta, inhalt: (rest.length ? rest.join('\n') : (meta.inhalt || kopf)).trim() };
    if (d.inhalt.length < 20) throw new Error('Leere Antwort: ' + text.slice(0, 200));
    const [r] = await db()`insert into dokumente (kind_id, fach, art, titel, zusammenfassung, inhalt, von)
      values (${w.k.id}, ${fach || String(d.fach || '').slice(0, 40)}, ${art}, ${String(body.titel || d.titel || art).slice(0, 120)}, ${String(d.zusammenfassung || '').slice(0, 400)}, ${String(d.inhalt || '').slice(0, 30000)}, ${w.von})
      returning id, fach, art, titel, zusammenfassung, von, erstellt_am`;
    return json({ dokument: r });
  } catch (e) { console.error(e); return fehler('Die Unterlage konnte nicht gelesen werden. Bitte nochmal versuchen.', 502); }
}

export async function DELETE(req) {
  const w = await wer(req);
  if (!w) return fehler('Nicht angemeldet', 401);
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return fehler('Ungültig');
  await db()`delete from dokumente where id = ${id} and kind_id = ${w.k.id}`;
  return json({ ok: true });
}
