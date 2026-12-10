import { db } from './db';

const MAX_DB = 8 * 1024 * 1024; // ohne Blob-Speicher: höchstens 8 MB pro Datei in der Datenbank

/** Originaldatei ablegen: im Vercel-Blob-Speicher, wenn eingerichtet, sonst in der Datenbank. */
export async function ablegen(kindId, bezug, { name = '', typ, b64 }) {
  try {
    const buf = Buffer.from(b64, 'base64');
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const { put } = await import('@vercel/blob');
      const endung = typ === 'application/pdf' ? 'pdf' : 'jpg';
      const r = await put(`ace/${kindId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${endung}`, buf, { access: 'private', contentType: typ, addRandomSuffix: true });
      const [d] = await db()`insert into dateien (kind_id, bezug, name, typ, groesse, blob_url) values (${kindId}, ${bezug}, ${name.slice(0, 120)}, ${typ}, ${buf.length}, ${r.pathname}) returning id`;
      return d.id;
    }
    if (buf.length > MAX_DB) return null;
    const [d] = await db()`insert into dateien (kind_id, bezug, name, typ, groesse, daten) values (${kindId}, ${bezug}, ${name.slice(0, 120)}, ${typ}, ${buf.length}, ${buf}) returning id`;
    return d.id;
  } catch (e) { console.error('ablegen', e); return null; }
}

export async function ablegenAlle(kindId, bezug, originale = [], name = '') {
  const ids = [];
  for (const [i, o] of originale.entries()) { const id = await ablegen(kindId, bezug, { ...o, name: o.name || `${name || 'Datei'} ${originale.length > 1 ? i + 1 : ''}`.trim() }); if (id) ids.push(id); }
  return ids;
}

export async function dateienZu(kindId, bezuege) {
  if (!bezuege.length) return [];
  return db()`select id, bezug, name, typ, groesse from dateien where kind_id = ${kindId} and bezug = any(${bezuege}) order by erstellt_am`;
}
