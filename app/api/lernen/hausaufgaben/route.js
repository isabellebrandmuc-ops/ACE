import { db } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { kindOderEltern } from '@/lib/zugriff';
import { lerntag, speichern } from '@/lib/lerntag';
import { tagesplan } from '@/lib/tagesplan';
import { punkteFuerPlan, punkteStand } from '@/lib/punkte';
import { heute } from '@/lib/zeit';
import { plan } from '@/lib/ai';
import { hausaufgabenListe, hausaufgabeEintragen, naechsteStunde } from '@/lib/hausaufgaben';

const ID = /^[0-9a-f-]{36}$/i;
const datum = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(String(x || '')) ? x : null);

async function antwort(w, extra = {}) {
  const t = heute(), k = w.k;
  const alle = [...new Set(Object.values(k.profil?.plan || {}).flat().filter(Boolean))].sort((a, b) => a.localeCompare(b, 'de'));
  const res = { liste: await hausaufgabenListe(k.id, t), faecher: alle.map((f) => ({ fach: f, naechste: naechsteStunde(k.profil, f, t) })), heuteFaecher: plan(k.profil, t), ...extra };
  if (w.von === 'kind') {
    const tag = await lerntag(k.id, t);
    res.check = tag.hausaufgaben;
    res.tagesplan = await tagesplan(k, tag, t);
    await punkteFuerPlan(k, res.tagesplan, t);
    res.punkte = await punkteStand(k.id);
  }
  return json(res);
}

export async function GET(req) {
  const w = await kindOderEltern(req);
  if (!w) return fehler('Nicht angemeldet', 401);
  return antwort(w);
}

// Kind und Eltern: eintragen, ändern, abhaken. Kind zusätzlich: täglicher Check pro Fach.
export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const w = await kindOderEltern(req, body);
  if (!w) return fehler('Nicht angemeldet', 401);
  const k = w.k, quelle = w.von === 'eltern' ? 'eltern' : 'kind';
  if (Array.isArray(body.liste)) { // Hausaufgaben-Check nach der Schule
    for (const x of body.liste.slice(0, 15)) if (x.hat) await hausaufgabeEintragen(k, x, 'check');
    if (w.von === 'kind') {
      const t = await lerntag(k.id);
      t.hausaufgaben = { abgefragt: new Date().toISOString(), liste: body.liste.slice(0, 15).map((x) => ({ fach: String(x.fach || '').slice(0, 40), hat: !!x.hat, aufgabe: String(x.aufgabe || '').slice(0, 400), bis: datum(x.bis) || '' })) };
      await speichern(t);
    }
  }
  if (body.neu) {
    if (!String(body.neu.aufgabe || '').trim()) return fehler('Was ist die Hausaufgabe?');
    await hausaufgabeEintragen(k, body.neu, quelle);
  }
  if (body.id && !ID.test(String(body.id))) return fehler('Ungültig');
  if (body.id && typeof body.erledigt === 'boolean') await db()`update hausaufgaben set erledigt_am = ${body.erledigt ? new Date() : null} where id = ${body.id} and kind_id = ${k.id}`;
  if (body.id && body.aendern) {
    const a = body.aendern;
    if (!String(a.aufgabe || '').trim()) return fehler('Die Aufgabe darf nicht leer sein.');
    await db()`update hausaufgaben set fach = ${String(a.fach || '').trim().slice(0, 40)}, aufgabe = ${String(a.aufgabe).trim().slice(0, 400)}, bis = ${datum(a.bis)} where id = ${body.id} and kind_id = ${k.id}`;
  }
  return antwort(w);
}

export async function DELETE(req) {
  const w = await kindOderEltern(req);
  if (!w) return fehler('Nicht angemeldet', 401);
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!ID.test(id)) return fehler('Ungültig');
  await db()`delete from hausaufgaben where id = ${id} and kind_id = ${w.k.id}`;
  return antwort(w);
}
