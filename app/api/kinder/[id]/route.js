import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { eigeneFamilie, kindVonFamilie, saubererProfil } from '@/lib/zugriff';

async function laden(params) {
  const fid = await eigeneFamilie();
  if (!fid) return [null, fehler('Nicht angemeldet', 401)];
  const k = await kindVonFamilie(fid, (await params).id);
  if (!k) return [null, fehler('Nicht gefunden', 404)];
  return [k, null];
}
export async function PUT(req, { params }) {
  const [k, err] = await laden(params); if (err) return err;
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || k.name).trim().slice(0, 40) || k.name;
  const neu = saubererProfil(body.profil);
  if (k.profil?.lerntyp) neu.lerntyp = k.profil.lerntyp; // vom Kind selbst, Eltern ändern ihn nicht
  await db()`update kinder set name = ${name}, profil = ${db().json(neu)} where id = ${k.id}`;
  return json({ ok: true });
}
export async function DELETE(req, { params }) {
  const [k, err] = await laden(params); if (err) return err;
  await db()`delete from kinder where id = ${k.id}`;
  return json({ ok: true });
}
