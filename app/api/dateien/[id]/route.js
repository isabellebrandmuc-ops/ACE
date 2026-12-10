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
  if (!daten && d.blob_url) { const r = await fetch(d.blob_url); if (!r.ok) return fehler('Datei nicht erreichbar', 502); daten = Buffer.from(await r.arrayBuffer()); }
  const name = encodeURIComponent((d.name || 'datei').replace(/[^\wäöüÄÖÜß .-]/g, '')) + (d.typ === 'application/pdf' ? '.pdf' : '.jpg');
  return new Response(daten, { headers: { 'Content-Type': d.typ, 'Content-Disposition': `inline; filename*=UTF-8''${name}`, 'Cache-Control': 'private, max-age=3600' } });
}
