import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { eigeneFamilie, kindVonFamilie, aktuellesKind } from '@/lib/zugriff';
import { verbrauche } from '@/lib/limit';
import { anhangBloecke } from '@/lib/anhang';
import { ki, MODELL, DOKUMENT_PROMPT, DOK_META_PROMPT, textAus, jsonAlle } from '@/lib/ai';
import { pdfText } from '@/lib/pdf';
import { randomUUID } from 'node:crypto';
import { faecherVon } from '@/lib/dokumente';
import { ablegen, ablegenAlle, dateienZu } from '@/lib/ablage';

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
    const [d] = await db()`select id, fach, art, titel, zusammenfassung, inhalt, von, erstellt_am, seiten, status, gelesen from dokumente where id = ${id} and kind_id = ${w.k.id}`;
    return d ? json({ dokument: d }) : fehler('Nicht gefunden', 404);
  }
  const dokumente = await db()`select id, fach, art, titel, zusammenfassung, von, erstellt_am, seiten, status, gelesen, length(inhalt)::int as zeichen from dokumente where kind_id = ${w.k.id} order by erstellt_am desc limit 500`;
  const dat = await dateienZu(w.k.id, dokumente.map((d) => 'dok:' + d.id));
  for (const d of dokumente) d.dateien = dat.filter((x) => x.bezug === 'dok:' + d.id).map(({ id, name, typ }) => ({ id, name, typ }));
  return json({ dokumente, faecher: await faecherVon(w.k), arten: ARTEN });
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const w = await wer(req, body);
  if (!w) return fehler('Nicht angemeldet', 401);
  const fach = String(body.fach || '').trim().slice(0, 40);
  const art = ARTEN.includes(body.art) ? body.art : 'Sonstiges';
  // Original (Foto/PDF) zu einer schon ausgelesenen Unterlage nachreichen – ohne erneutes Auslesen
  if (body.original) {
    if (!/^[0-9a-f-]{36}$/i.test(String(body.original))) return fehler('Ungültig');
    const [dok] = await db()`select id, titel from dokumente where id = ${body.original} and kind_id = ${w.k.id}`;
    if (!dok) return fehler('Unterlage nicht gefunden', 404);
    const bl = await anhangBloecke(body, w.fid, 6);
    if (!bl.originale?.length) return fehler('Keine Fotos oder PDFs erhalten.');
    const ids = await ablegenAlle(w.k.id, 'dok:' + dok.id, bl.originale, dok.titel);
    for (const pid of body.pdfIds || []) if (/^[0-9a-f-]{36}$/i.test(pid)) await db()`delete from uploads where id = ${pid} and familie_id = ${w.fid}`;
    if (!ids.length) return fehler('Die Datei konnte nicht gespeichert werden.', 502);
    return json({ ok: true, anzahl: ids.length });
  }
  // Umbenennen / verschieben
  if (body.id) {
    if (!/^[0-9a-f-]{36}$/i.test(body.id)) return fehler('Ungültig');
    await db()`update dokumente set fach = ${fach}, art = ${art}, titel = ${String(body.titel || '').slice(0, 120)} where id = ${body.id} and kind_id = ${w.k.id}`;
    return json({ ok: true });
  }
  // Fertiger Text (z. B. abgetippt): direkt speichern, ohne KI
  if (typeof body.text === 'string' && body.text.trim().length > 20) {
    const [r] = await db()`insert into dokumente (kind_id, fach, art, titel, zusammenfassung, inhalt, von)
      values (${w.k.id}, ${fach}, ${art}, ${String(body.titel || art).slice(0, 120)}, ${String(body.zusammenfassung || '').slice(0, 400)}, ${body.text.trim().slice(0, 600000)}, ${w.von})
      returning id, fach, art, titel, zusammenfassung, von, erstellt_am, seiten, status`;
    return json({ dokument: r });
  }
  const [n] = await db()`select count(*)::int as n from dokumente where kind_id = ${w.k.id}`;
  if (n.n >= 500) return fehler('Höchstens 500 Unterlagen pro Kind. Bitte alte löschen.');
  const zuViel = await verbrauche(w.fid, w.von === 'eltern' ? 'scans' : 'fotos');
  if (zuViel) return fehler(zuViel, 429);
  // Genau ein PDF: ganz auslesen (digital direkt, eingescannt Seite für Seite)
  const nurPdf = !(body.bilder || []).length && ((body.pdfIds || []).length + (body.pdfs || []).length) === 1;
  if (nurPdf) {
    let quelle = body.pdfIds?.[0];
    if (!quelle || !/^[0-9a-f-]{36}$/i.test(quelle)) { // kleines PDF kam direkt mit: zwischenspeichern
      quelle = randomUUID();
      await db()`insert into uploads (id, familie_id, nr, daten) values (${quelle}, ${w.fid}, 0, ${String(body.pdfs[0])})`;
    }
    const teile = await db()`select daten from uploads where id = ${quelle} and familie_id = ${w.fid} order by nr`;
    const b64 = teile.map((t) => t.daten).join('');
    if (!b64.startsWith('JVBER')) return fehler('Das PDF ist nicht angekommen. Bitte nochmal versuchen.');
    const { seiten, texte } = await pdfText(b64);
    if (seiten > 300) { await db()`delete from uploads where id = ${quelle}`; return fehler(`Das PDF hat ${seiten} Seiten. Bitte höchstens 300 Seiten auf einmal.`); }
    const mitText = texte.filter((t) => t.length > 80).length;
    if (seiten && mitText >= seiten * 0.7) {
      // Digitales PDF: Text direkt übernehmen, Ace schreibt nur Titel und Zusammenfassung
      const inhalt = texte.map((t, i) => `--- Seite ${i + 1} ---\n${t}`).join('\n\n').slice(0, 600000);
      let meta = {};
      try {
        const msg = await ki().messages.create({ model: MODELL(), max_tokens: 1200, messages: [{ role: 'user', content: `${DOK_META_PROMPT(fach, art)}\n\n${inhalt.slice(0, 8000)}` }] });
        meta = jsonAlle(textAus(msg))[0] || {};
      } catch (e) { console.error(e); }
      await db()`delete from uploads where id = ${quelle}`;
      const [r] = await db()`insert into dokumente (kind_id, fach, art, titel, zusammenfassung, inhalt, von, seiten, gelesen)
        values (${w.k.id}, ${fach || String(meta.fach || '').slice(0, 40)}, ${art}, ${String(body.titel || meta.titel || art).slice(0, 120)}, ${String(meta.zusammenfassung || '').slice(0, 400)}, ${inhalt}, ${w.von}, ${seiten}, ${seiten})
        returning id, fach, art, titel, zusammenfassung, von, erstellt_am, seiten, status`;
      await ablegen(w.k.id, 'dok:' + r.id, { name: r.titel, typ: 'application/pdf', b64 });
      return json({ dokument: r });
    }
    // Eingescanntes PDF: Seite für Seite über /api/dokumente/seiten
    const [r] = await db()`insert into dokumente (kind_id, fach, art, titel, zusammenfassung, inhalt, von, seiten, status, quelle)
      values (${w.k.id}, ${fach}, ${art}, ${String(body.titel || art).slice(0, 120)}, '', '', ${w.von}, ${seiten}, 'laeuft', ${quelle})
      returning id, fach, art, titel, zusammenfassung, von, erstellt_am, seiten, status`;
    await ablegen(w.k.id, 'dok:' + r.id, { name: r.titel, typ: 'application/pdf', b64 });
    return json({ dokument: r, weiter: { id: r.id, seiten } });
  }

  const bloecke = await anhangBloecke(body, w.fid, 6);
  if (!bloecke.length) return fehler('Keine Fotos oder PDFs erhalten.');
  // Weitere Fotos an eine bestehende Unterlage anhängen
  let ziel = null;
  if (body.anhaengen) {
    if (!/^[0-9a-f-]{36}$/i.test(String(body.anhaengen))) return fehler('Ungültig');
    [ziel] = await db()`select id, inhalt from dokumente where id = ${body.anhaengen} and kind_id = ${w.k.id}`;
    if (!ziel) return fehler('Unterlage nicht gefunden', 404);
  }
  try {
    const msg = await ki().messages.create({ model: MODELL(), max_tokens: 6000, messages: [{ role: 'user', content: [...bloecke, { type: 'text', text: DOKUMENT_PROMPT(w.k.name, w.k.profil, fach, art) }] }] });
    const text = textAus(msg);
    const [kopf, ...rest] = text.split('===INHALT===');
    const meta = jsonAlle(kopf)[0] || {};
    const d = { ...meta, inhalt: (rest.length ? rest.join('\n') : (meta.inhalt || kopf)).trim() };
    if (d.inhalt.length < 20) throw new Error('Leere Antwort: ' + text.slice(0, 200));
    if (ziel) {
      const [r] = await db()`update dokumente set inhalt = ${`${ziel.inhalt}\n\n${d.inhalt}`.slice(0, 600000)} where id = ${ziel.id}
        returning id, fach, art, titel, zusammenfassung, von, erstellt_am, seiten, status`;
      await ablegenAlle(w.k.id, 'dok:' + r.id, bloecke.originale, r.titel);
      return json({ dokument: r });
    }
    const [r] = await db()`insert into dokumente (kind_id, fach, art, titel, zusammenfassung, inhalt, von)
      values (${w.k.id}, ${fach || String(d.fach || '').slice(0, 40)}, ${art}, ${String(body.titel || d.titel || art).slice(0, 120)}, ${String(d.zusammenfassung || '').slice(0, 400)}, ${String(d.inhalt || '').slice(0, 60000)}, ${w.von})
      returning id, fach, art, titel, zusammenfassung, von, erstellt_am, seiten, status`;
    await ablegenAlle(w.k.id, 'dok:' + r.id, bloecke.originale, r.titel);
    return json({ dokument: r });
  } catch (e) { console.error(e); return fehler('Die Unterlage konnte nicht gelesen werden. Bitte nochmal versuchen.', 502); }
}

export async function DELETE(req) {
  const w = await wer(req);
  if (!w) return fehler('Nicht angemeldet', 401);
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return fehler('Ungültig');
  const [d] = await db()`delete from dokumente where id = ${id} and kind_id = ${w.k.id} returning quelle`;
  if (d?.quelle) await db()`delete from uploads where id = ${d.quelle}`;
  const weg = await db()`delete from dateien where kind_id = ${w.k.id} and bezug = ${'dok:' + id} returning blob_url`;
  const pfade = weg.map(x => x.blob_url).filter(Boolean);
  if (pfade.length && process.env.BLOB_READ_WRITE_TOKEN) { try { const { del } = await import('@vercel/blob'); await del(pfade); } catch (e) { console.error('blob del', e); } }
  return json({ ok: true });
}
