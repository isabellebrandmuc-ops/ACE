import { db } from './db';
import { ki, MODELL, textAus, jsonAus, plan, anstehendePruefungen, kalenderInfo } from './ai';
import { tagesplan } from './tagesplan';
import { buecher } from './verantwortung';
import { gleichesFach } from './dokumente';
import { regelnText } from './vokabelregeln';

/** Was war in der letzten Stunde dran? Letzte Heftauswertung pro Fach (vor heute oder heute). */
async function letzteStunden(kind, faecher, bis) {
  const tage = await db()`select tag, auswertung from lerntage where kind_id = ${kind.id} and tag <= ${bis} and auswertung is not null order by tag desc limit 40`;
  return faecher.map((f) => {
    for (const t of tage) {
      const e = (t.auswertung?.faecher || []).find((x) => gleichesFach(x.fach, f));
      if (e) return { fach: f, tag: t.tag, thema: e.thema, kernpunkte: e.kernpunkte || [], offen: e.offen || [] };
    }
    return { fach: f, tag: null };
  });
}

export async function anleitungErstellen(kind, t) {
  const p = kind.profil, tag = t.tag;
  const kal = kalenderInfo(p, tag);
  const morgenFaecher = [...new Set(plan(p, kal.naechster))];
  const [tp, bu, letzte, doks] = await Promise.all([
    tagesplan(kind, t, tag), buecher(kind), letzteStunden(kind, morgenFaecher, tag),
    db()`select fach, art, titel from dokumente where kind_id = ${kind.id} order by erstellt_am desc limit 60`
  ]);
  const ids = tp.liste.map((x) => `${x.id}: ${x.titel}${x.hinweis ? ` (${x.hinweis})` : ''}`).join('\n');
  const buchText = bu.map((b) => `${b.fach}: „${b.titel}“, gerade bei: ${b.aktuell || 'unbekannt'}`).join('\n') || 'keine';
  const prompt = `Du bist Ace, Lerncoach von ${kind.name} (${p.alter ? p.alter + ' Jahre, ' : ''}${p.klasse ? p.klasse + '. Klasse ' : ''}${p.schulart || ''}).
Erstelle für jeden Punkt seines heutigen Tagesplans eine ganz konkrete Anleitung, damit er allein am Schreibtisch genau weiß, was er tun soll.

TAGESPLAN (id: Titel):
${ids}

HEUTE IM HEFT ERKANNT: ${t.analyse ? JSON.stringify(t.analyse) : 'noch keine Fotos ausgewertet'}
MATERIAL VON HEUTE: ${(t.material || []).map((m) => m.titel).join('; ') || 'keins'}
NÄCHSTER SCHULTAG: ${kal.naechster} mit ${morgenFaecher.join(', ') || 'unbekanntem Stundenplan'}
LETZTE STUNDE PRO FACH DES NÄCHSTEN SCHULTAGS (aus früheren Heftfotos): ${JSON.stringify(letzte)}
SCHULBÜCHER: ${buchText}
UNTERLAGEN IN DEN FÄCHERN: ${doks.map((d) => `${d.fach}: ${d.titel} (${d.art})`).join('; ') || 'keine'}
PRÜFUNGEN: ${anstehendePruefungen(p, tag, 14).map((x) => `${x.fach} ${x.art || ''} am ${x.datum} (in ${x.inTagen} Tagen, ${x.schultage} Schultage)${x.thema ? ', Thema: ' + x.thema : ''}`).join('; ') || 'keine'}
VOKABELREGELN: ${regelnText(p)}
LÜCKEN LAUT ELTERN: ${p.fokus || 'k. A.'}

REGELN FÜR DIE ANLEITUNGEN
- 2 bis 5 Schritte pro Punkt, jeder Schritt ein kurzer Satz in der Du-Form, beginnt mit einem Verb, für ein Kind sofort umsetzbar.
- Ganz konkret und mit Bezug auf den echten Stoff: Thema nennen, z. B. „Lies im Matheheft den Eintrag zu Brüche kürzen laut durch.“, „Rechne: Kürze 12/18 und 15/25. Prüf dann mit Ace.“, „Schreib die drei Regeln zum Simple Past ohne Heft auf.“, „Such dir im Arbeitsheft eine Aufgabe zu Prozentrechnung und rechne sie.“, „Erklär Ace in drei Sätzen, was ein Ablativ ist.“
- Eigene Rechenbeispiele und Fragen darfst du direkt in die Schritte schreiben (passend zur Klassenstufe). Wo das Buch oder Arbeitsheft besser passt, sag, wo er suchen soll (Kapitel aus der Bücherliste).
- Gibt es zu einem Punkt noch keinen Stoff (z. B. keine Heftfotos), schreib, wie er anfängt (z. B. „Mach zuerst Fotos von …“) oder was er mit Ace stattdessen tun kann.
- Hausaufgaben: einzeln aufführen, mit Reihenfolge (schwer zuerst, wenn er frisch ist) und Tipp, wie er selbst kontrolliert.
- Vokabeln: wie viele, in welche Richtung, mit den Vokabelregeln (z. B. Stammformen laut sagen).
- „morgen“: Gehe JEDES Fach des nächsten Schultags durch. Pro Fach: was in der letzten Stunde dran war (falls bekannt) und eine konkrete Aufgabe: nachlesen, wiederholen, eine Frage beantworten, Material einpacken. Ist die letzte Stunde unbekannt: „Schau im Heft nach dem letzten Eintrag und lies ihn durch.“ Zum Schluss Tasche packen nach Stundenplan.
- Prüfungspunkte (id beginnt mit pr-): was heute konkret dran ist, rückwärts vom Termin geplant.
- "auftrag" ist die Nachricht, die das Kind an Ace schickt, wenn es auf „Mit Ace“ tippt: in der Ich-Form, konkret zum Stoff (z. B. „Frag mich 5 Fragen zu Brüche kürzen, eine nach der anderen.“).

Antworte nur mit JSON:
{"punkte":{"<id>":{"schritte":["..."],"auftrag":"..."}},"morgenFaecher":[{"fach":"","letzteStunde":"Thema oder unbekannt","aufgabe":"konkrete Aufgabe"}]}`;
  const msg = await ki().messages.create({ model: MODELL(), max_tokens: 6000, messages: [{ role: 'user', content: prompt }] });
  const a = jsonAus(textAus(msg));
  const punkte = {};
  for (const [id, v] of Object.entries(a.punkte || {})) {
    if (!tp.liste.some((x) => x.id === id)) continue;
    punkte[id] = { schritte: (v.schritte || []).map((s) => String(s).slice(0, 300)).slice(0, 6), auftrag: String(v.auftrag || '').slice(0, 400) };
  }
  const mf = (a.morgenFaecher || []).slice(0, 10).map((x) => ({ fach: String(x.fach || '').slice(0, 40), letzteStunde: String(x.letzteStunde || '').slice(0, 200), aufgabe: String(x.aufgabe || '').slice(0, 300) }));
  return { punkte, morgenFaecher: mf, stand: stempel(t), erstellt: new Date().toISOString() };
}

/** Ändert sich, wenn neue Heftfotos oder neues Material dazukommen. */
export const stempel = (t) => `${JSON.stringify(t.analyse || '').length}-${(t.material || []).length}`;
