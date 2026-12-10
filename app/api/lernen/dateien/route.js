import { json, fehler } from '@/lib/auth';
import { kindOderEltern } from '@/lib/zugriff';
import { dateienZu } from '@/lib/ablage';
import { heute } from '@/lib/zeit';

// Originale eines Tages (Heftfotos, Material)
export async function GET(req) {
  const w = await kindOderEltern(req);
  if (!w) return fehler('Nicht angemeldet', 401);
  const tag = new URL(req.url).searchParams.get('tag') || heute();
  return json({ dateien: (await dateienZu(w.k.id, ['tag:' + tag])).map(({ id, name, typ }) => ({ id, name, typ })) });
}
