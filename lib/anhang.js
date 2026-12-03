// Server: Fotos (JPEG, base64) und PDFs (base64) in Inhaltsblöcke für Claude umwandeln.
const MAX_GESAMT = 4_000_000; // Vercel nimmt Anfragen bis ca. 4,5 MB an
export function anhangBloecke(body, maxBilder = 6) {
  const bilder = (Array.isArray(body?.bilder) ? body.bilder : []).filter((b) => typeof b === 'string' && b.length < 1_500_000).slice(0, maxBilder);
  const pdfs = (Array.isArray(body?.pdfs) ? body.pdfs : []).filter((b) => typeof b === 'string' && b.startsWith('JVBER')).slice(0, 3);
  let summe = 0; const bloecke = [];
  for (const data of pdfs) { summe += data.length; if (summe > MAX_GESAMT) break; bloecke.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } }); }
  for (const data of bilder) { summe += data.length; if (summe > MAX_GESAMT) break; bloecke.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } }); }
  return bloecke;
}
