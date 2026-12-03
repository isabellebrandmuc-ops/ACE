import { db } from './db';
import { heute } from './zeit';
import { tagesplan, tagesplanText } from './tagesplan';
import { ki, MODELL, textAus, steckbrief, anstehendePruefungen, kalenderInfo } from './ai';

/** Kurzes Tagesupdate für Eltern als Text. Nutzt die Abschluss-Zusammenfassung, sonst eine kurze KI-Zusammenfassung des Gesprächs. */
export async function tagesupdateText(kind, basis, tag = heute()) {
  const [t] = await db()`select auswertung as analyse, erledigt, chat, abschluss, material, aufgaben, reflexion, fokusrunden from lerntage where kind_id = ${kind.id} and tag = ${tag}`;
  const kal = kalenderInfo(kind.profil, tag);
  const z = [`${kind.name}:`];
  const chat = t?.chat || [];
  if (!t || (!t.analyse && !chat.length && !(t.material || []).length)) {
    z.push(kal.frei ? `Heute schulfrei (${kal.frei.name}) – keine Lernsitzung.` : 'Heute noch nicht mit Ace gelernt.');
  } else {
    const faecher = (t.analyse?.faecher || []).map((f) => `${f.fach}: ${f.thema}`);
    if (faecher.length) z.push(`Im Unterricht: ${faecher.join(' · ')}`);
    const offen = (t.analyse?.faecher || []).flatMap((f) => (f.offen || []).map((o) => `${f.fach}: ${o}`));
    if (offen.length) z.push(`Noch unsicher: ${offen.slice(0, 4).join(' · ')}`);
    const ha = t.analyse?.hausaufgaben || [];
    if (ha.length) z.push(`Hausaufgaben: ${Object.values(t.erledigt || {}).filter(Boolean).length} von ${ha.length} abgehakt`);
    if ((t.material || []).length) z.push(`Lernmaterial: ${t.material.map((m) => m.titel).join(', ')}`);
    if (t.abschluss) {
      z.push(`Zusammenfassung: ${t.abschluss.elternhinweis || t.abschluss.zusammenfassung}`);
      if (t.abschluss.ueben) z.push(`Als Nächstes üben: ${t.abschluss.ueben}`);
    } else if (chat.length >= 2) {
      try {
        const msg = await ki().messages.create({ model: MODELL(), max_tokens: 1200, messages: [{ role: 'user', content:
          `Fasse für die Eltern in 2 sachlichen Sätzen zusammen, woran das Kind heute mit dem Lerncoach gearbeitet hat und wie es lief. Nichts erfinden, keine Diagnosen. ${steckbrief(kind.name, kind.profil)}\nGespräch:\n${chat.slice(-40).map((m) => (m.role === 'user' ? 'Kind: ' : 'Ace: ') + m.content).join('\n')}` }] });
        z.push(`Lernsitzung (nicht abgeschlossen): ${textAus(msg).trim()}`);
      } catch { z.push(`Lernsitzung mit ${Math.floor(chat.length / 2)} Nachrichten, nicht abgeschlossen.`); }
    }
  }
  try { z.push(tagesplanText(await tagesplan(kind, t, tag))); } catch {}
  if (t?.fokusrunden) z.push(`Fokusrunden: ${t.fokusrunden}`);
  if (t?.reflexion) {
    const zeichen = { gruen: 'sitzt', gelb: 'wackelt', rot: 'noch unklar' };
    const a = Object.entries(t.reflexion.ampel || {}).map(([f, v]) => `${f} ${zeichen[v] || v}`);
    if (a.length) z.push(`Selbsteinschätzung: ${a.join(', ')}`);
    if (t.reflexion.vorsatz) z.push(`Vorsatz für morgen: „${t.reflexion.vorsatz}“`);
  }
  const p = anstehendePruefungen(kind.profil, tag, 7);
  if (p.length) z.push(`Demnächst: ${p.map((x) => `${x.fach} ${x.art} ${x.inTagen === 1 ? 'morgen' : `in ${x.inTagen} Tagen`}`).join(', ')}`);
  z.push(`Alles im Detail: ${basis}/eltern/konto`);
  return z.join('\n');
}
