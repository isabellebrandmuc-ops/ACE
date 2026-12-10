import { db } from './db';
// Server: Fotos (JPEG, base64) und PDFs in Inhaltsblöcke für Claude umwandeln.
// Kleine PDFs kommen direkt mit, große wurden vorher in Teilen über /api/upload hochgeladen (pdfIds).
const MAX_GESAMT = 28_000_000; // Claude nimmt Anfragen bis 32 MB an

export async function anhangBloecke(body, familieId, maxBilder = 6) {
  const bilder = (Array.isArray(body?.bilder) ? body.bilder : []).filter((b) => typeof b === 'string' && b.length < 1_500_000).slice(0, maxBilder);
  const pdfs = (Array.isArray(body?.pdfs) ? body.pdfs : []).filter((b) => typeof b === 'string' && b.startsWith('JVBER')).slice(0, 3);
  const ids = (Array.isArray(body?.pdfIds) ? body.pdfIds : []).filter((x) => /^[0-9a-f-]{36}$/i.test(String(x))).slice(0, 3);
  for (const id of ids) {
    const teile = await db()`select daten from uploads where id = ${id} and familie_id = ${familieId} order by nr`;
    const daten = teile.map((t) => t.daten).join('');
    await db()`delete from uploads where id = ${id}`;
    if (daten.startsWith('JVBER')) pdfs.push(daten);
  }
  let summe = 0; const bloecke = [];
  bloecke.originale = [...pdfs.map((b64) => ({ typ: 'application/pdf', b64 })), ...bilder.map((b64) => ({ typ: 'image/jpeg', b64 }))];
  for (const data of pdfs) { summe += data.length; if (summe > MAX_GESAMT) break; bloecke.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } }); }
  for (const data of bilder) { summe += data.length; if (summe > MAX_GESAMT) break; bloecke.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } }); }
  return bloecke;
}
