import { db, einstellung, setzeEinstellung } from '@/lib/db';
import { json, fehler } from '@/lib/auth';
import { tagesupdateText } from '@/lib/tagesupdate';
import { sendeMail } from '@/lib/mail';
import { heute } from '@/lib/zeit';

export const maxDuration = 300;

// Täglich am Abend von Vercel Cron aufgerufen (siehe vercel.json).
export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) return fehler('Nicht erlaubt', 401);
  if (!secret) {
    const letzter = Number(await einstellung('letztes_tagesupdate', () => '0'));
    if (Date.now() - letzter < 20 * 3600000) return fehler('Schon gelaufen', 429);
  }
  await setzeEinstellung('letztes_tagesupdate', String(Date.now()));
  const basis = process.env.APP_URL || new URL(req.url).origin;
  const familien = await db()`select id, email from familien where tagesupdate_mail = true`;
  let mails = 0;
  for (const f of familien) {
    const kinder = await db()`select * from kinder where familie_id = ${f.id} order by erstellt_am`;
    if (!kinder.length) continue;
    const teile = [];
    for (const k of kinder) { try { teile.push(await tagesupdateText(k, basis)); } catch (e) { console.error(e); } }
    if (!teile.length) continue;
    const [y, m, d] = heute().split('-');
    if (await sendeMail({ an: f.email, betreff: `Ace heute (${d}.${m}.): ${kinder.map((k) => k.name).join(' & ')}`,
      text: `Hallo,\n\nhier ist das Tagesupdate von Ace.\n\n${teile.join('\n\n')}\n\nDu möchtest kein tägliches Update mehr? Das kannst du im Elternbereich abstellen.\n\nDein Ace-Team` })) mails++;
  }
  return json({ familien: familien.length, mails });
}
