'use client';
// Browser: Fotos verkleinern, PDFs als base64 lesen. Gibt {bilder, pdfs} zurück.
const MAX_PDF = 3 * 1024 * 1024;
function verkleinern(datei, max) {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      ok(c.toDataURL('image/jpeg', 0.85).split(',')[1]);
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => ok(null);
    img.src = URL.createObjectURL(datei);
  });
}
const alsBase64 = (datei) => new Promise((ok, nein) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = nein; r.readAsDataURL(datei); });
export const istPdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');
export const ANNEHMEN = 'image/*,application/pdf,.pdf';

export async function dateienVorbereiten(dateien, { maxBild = 1600, maxDateien = 6 } = {}) {
  const liste = [...dateien].slice(0, maxDateien);
  const pdfs = [], bilder = [];
  for (const f of liste) {
    if (istPdf(f)) {
      if (f.size > MAX_PDF) throw new Error(`„${f.name}“ ist zu groß (höchstens 3 MB). Tipp: nur die nötigen Seiten als PDF speichern oder Fotos machen.`);
      pdfs.push(await alsBase64(f));
    } else {
      const b = await verkleinern(f, maxBild);
      if (b) bilder.push(b);
    }
  }
  if (!pdfs.length && !bilder.length) throw new Error('Die Datei konnte nicht gelesen werden. Bitte ein Foto (JPEG, PNG) oder ein PDF wählen.');
  return { bilder, pdfs };
}
