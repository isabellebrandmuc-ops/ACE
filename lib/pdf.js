import { extractText, getDocumentProxy } from 'unpdf';
import { PDFDocument } from 'pdf-lib';

const bytes = (b64) => Uint8Array.from(Buffer.from(b64, 'base64'));

/** Text aller Seiten (bei digitalen PDFs). Leere Seiten = eingescannt. */
export async function pdfText(b64) {
  try {
    const pdf = await getDocumentProxy(bytes(b64));
    const { totalPages, text } = await extractText(pdf, { mergePages: false });
    return { seiten: totalPages, texte: text.map((t) => String(t || '').replace(/[ \t]+/g, ' ').trim()) };
  } catch (e) {
    console.error('pdfText', e);
    const doc = await PDFDocument.load(bytes(b64), { ignoreEncryption: true });
    return { seiten: doc.getPageCount(), texte: [] };
  }
}

/** Neue PDF nur mit den Seiten von..bis (1-basiert). */
export async function pdfTeil(b64, von, bis) {
  const quelle = await PDFDocument.load(bytes(b64), { ignoreEncryption: true });
  const ziel = await PDFDocument.create();
  const idx = []; for (let i = von - 1; i < Math.min(bis, quelle.getPageCount()); i++) idx.push(i);
  (await ziel.copyPages(quelle, idx)).forEach((p) => ziel.addPage(p));
  return Buffer.from(await ziel.save()).toString('base64');
}
