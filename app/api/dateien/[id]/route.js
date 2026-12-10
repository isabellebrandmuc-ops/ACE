import { db } from '@/lib/db';
import { fehler } from '@/lib/auth';
import { eigeneFamilie, aktuellesKind } from '@/lib/zugriff';

// Originaldatei anzeigen (nur für das eigene Kind bzw. die eigene Familie)
export async function GET(req, { params }) {
  const id = (await params).id;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return fehler('Ungültig');
  const [d] = await db()`select d.typ, d.name, d.blob_url, d.daten, k.familie_id, d.kind_id from dateien d join kinder k on k.id = d.kind_id where d.id = ${id}`;
  if (!d) return fehler('Nicht gefunden', 404);
  const fid = await eigeneFamilie(), kind = await aktuellesKind();
  if (!(fid && fid === d.familie_id) && !(kind && kind.id === d.kind_id)) return fehler('Kein Zugriff', 403);
  let daten = d.daten;
  if (!daten && d.blob_url) {
    // Privater Blob-Speicher: Datei nur über diese geprüfte Route lesbar
    const { get } = await import('@vercel/blob');
    const r = await get(d.blob_url, { access: 'private' }).catch(e => { console.error('blob get', e); return null; });
    if (!r || r.statusCode !== 200) return fehler('Datei nicht erreichbar', 502);
    daten = r.stream;
  }
  const name = encodeURIComponent((d.name || 'datei').replace(/[^\wäöüÄÖÜß .-]/g, '')) + (d.typ === 'application/pdf' ? '.pdf' : '.jpg');
  return new Response(daten, { headers: { 'Content-Type': d.typ, 'Content-Disposition': `inline; filename*=UTF-8''${name}`, 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' } });
}
