'use client';
import { api } from './api';
// Browser: Fotos verkleinern (beliebig groß), PDFs bis 10 MB – große in Teilen hochladen.
const MAX_PDF = 10 * 1024 * 1024;
const DIREKT = 2_500_000; // base64-Länge, bis zu der ein PDF direkt mitgeschickt wird
const TEIL = 3_000_000;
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
const neueId = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => ((Math.random() * 16) | 0).toString(16)));
export const istPdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');
export const ANNEHMEN = 'image/*,application/pdf,.pdf';

export async function dateienVorbereiten(dateien, { maxBild = 1600, maxDateien = 6, fortschritt } = {}) {
  const liste = [...dateien].slice(0, maxDateien);
  const pdfs = [], pdfIds = [], bilder = [];
  for (const f of liste) {
    if (istPdf(f)) {
      if (f.size > MAX_PDF) throw new Error(`„${f.name}“ ist ${(f.size / 1048576).toFixed(1)} MB groß, erlaubt sind 10 MB. Tipp: nur die nötigen Seiten als PDF speichern.`);
      const b64 = await alsBase64(f);
      if (b64.length <= DIREKT) { pdfs.push(b64); continue; }
      const id = neueId(), n = Math.ceil(b64.length / TEIL);
      for (let i = 0; i < n; i++) {
        fortschritt?.(`Lade „${f.name}“ hoch … ${Math.round((i / n) * 100)} %`);
        await api('/api/upload', { id, nr: i, daten: b64.slice(i * TEIL, (i + 1) * TEIL) });
      }
      pdfIds.push(id);
    } else {
      const b = await verkleinern(f, maxBild);
      if (b) bilder.push(b);
    }
  }
  if (!pdfs.length && !pdfIds.length && !bilder.length) throw new Error('Die Datei konnte nicht gelesen werden. Bitte ein Foto (JPEG, PNG) oder ein PDF wählen.');
  return { bilder, pdfs, pdfIds };
}
