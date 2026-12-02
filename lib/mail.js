// Versand über Resend (resend.com). Ohne RESEND_API_KEY wird nichts verschickt.
export async function sendeMail({ an, betreff, text }) {
  const key = process.env.RESEND_API_KEY, von = process.env.MAIL_ABSENDER;
  if (!key || !von) { console.warn('E-Mail nicht verschickt: RESEND_API_KEY oder MAIL_ABSENDER fehlt'); return false; }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: von, to: [an], subject: betreff, text })
  });
  if (!r.ok) console.error('Resend-Fehler', r.status, await r.text().catch(() => ''));
  return r.ok;
}
