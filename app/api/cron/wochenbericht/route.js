import { db, einstellung, setzeEinstellung } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { erstelleBericht, berichtAlsText } from '@/lib/wochenbericht';
import { sendeMail } from '@/lib/mail';

export const maxDuration = 300;

// Wird sonntags von Vercel Cron aufgerufen (siehe vercel.json).
export async function GET(req) {
  // Mit CRON_SECRET: nur mit passendem Header. Ohne: höchstens ein Lauf alle 6 Tage.
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) return fehler('Nicht erlaubt', 401);
  if (!secret) {
    const letzter = Number(await einstellung('letzter_wochenbericht', () => '0'));
    if (Date.now() - letzter < 6 * 86400000) return fehler('Schon gelaufen', 429);
  }
  await setzeEinstellung('letzter_wochenbericht', String(Date.now()));
  const familien = await db()`select id, email, wochenbericht_mail from familien`;
  let berichte = 0, mails = 0;
  for (const f of familien) {
    const kinder = await db()`select * from kinder where familie_id = ${f.id} order by erstellt_am`;
    if (!kinder.length) continue;
    const teile = [];
    for (const k of kinder) {
      try { const b = await erstelleBericht(k); berichte++; teile.push(berichtAlsText(k.name, b)); }
      catch (e) { console.error('Bericht fehlgeschlagen', k.id, e); }
    }
    if (f.wochenbericht_mail && teile.length) {
      const basis = process.env.APP_URL || new URL(req.url).origin;
      const ok = await sendeMail({
        an: f.email,
        betreff: `Ace-Wochenbericht: ${kinder.map((k) => k.name).join(' & ')}`,
        text: `Hallo,\n\nhier ist der Wochenbericht von Ace.\n\n${teile.join('\n\n————————————\n\n')}\n\nAlle Berichte und Einstellungen findest du im Elternbereich: ${basis}/eltern/konto\nDu möchtest keine Berichte per E-Mail mehr? Das kannst du dort abstellen.\n\nDein Ace-Team`
      });
      if (ok) { mails++; await db()`update wochenberichte set gemailt_am = now() where kind_id in ${db()(kinder.map((k) => k.id))} and erstellt_am > now() - interval '1 hour'`; }
    }
  }
  return json({ berichte, mails });
}
