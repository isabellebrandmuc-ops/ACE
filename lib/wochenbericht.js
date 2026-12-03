import { db } from './db';
import { heute, plusTage, wochentag } from './zeit';
import { landCode, freieTageImZeitraum } from './kalender';
import { ki, MODELL, textAus, jsonAus, steckbrief, anstehendePruefungen } from './ai';

export function wochenStart(tag = heute()) {
  let x = tag;
  while (wochentag(x) !== 'Mo') x = plusTage(x, -1);
  return x;
}
const datum = (iso) => { const [y, m, d] = iso.split('-'); return `${d}.${m}.`; };

export async function erstelleBericht(kind, bis = heute()) {
  const von = wochenStart(bis);
  const tage = await db()`select tag, auswertung as analyse, erledigt, abschluss, jsonb_array_length(chat) as nachrichten
    from lerntage where kind_id = ${kind.id} and tag >= ${von} and tag <= ${bis} order by tag`;
  const [v] = await db()`select count(*)::int as alle,
      count(*) filter (where kasten >= 4)::int as sicher,
      count(*) filter (where erstellt_am >= ${von}::date)::int as neu,
      count(*) filter (where faellig <= ${bis})::int as faellig
    from vokabeln where kind_id = ${kind.id}`;
  const pruefungen = anstehendePruefungen(kind.profil, bis, 14);
  const frei = freieTageImZeitraum(von, bis, landCode(kind.profil.bundesland));
  const freiText = frei.length ? [...new Set(frei.map((f) => f.name))].join(', ') + ` (${frei.length} Tag(e))` : 'keine';
  const aktiv = tage.filter((t) => t.nachrichten > 0 || t.analyse);
  const statistik = {
    aktiveTage: aktiv.length,
    abgeschlossen: tage.filter((t) => t.abschluss).length,
    nachrichten: tage.reduce((n, t) => n + (t.nachrichten || 0), 0),
    schulfrei: freiText,
    vokabeln: v, pruefungen
  };
  let text = null;
  if (aktiv.length) {
    const kompakt = aktiv.map((t) => ({
      tag: t.tag,
      faecher: (t.analyse?.faecher || []).map((f) => `${f.fach}: ${f.thema}${(f.offen || []).length ? ` (offen: ${f.offen.join(', ')})` : ''}`),
      hausaufgaben: (t.analyse?.hausaufgaben || []).length ? `${Object.values(t.erledigt || {}).filter(Boolean).length} von ${t.analyse.hausaufgaben.length} abgehakt` : null,
      sitzung: t.abschluss ? { gut: t.abschluss.gut, ueben: t.abschluss.ueben, hinweis: t.abschluss.elternhinweis } : null,
      nachrichten: t.nachrichten
    }));
    const prompt = `Schreibe einen Wochenbericht für die Eltern eines Schulkinds über seine Lernsitzungen mit dem Lerncoach Ace. ${steckbrief(kind.name, kind.profil)}
Schwerpunkte laut Eltern: ${kind.profil.fokus || 'k. A.'}
Woche: ${datum(von)} bis ${datum(bis)}
Schulfreie Tage in dieser Woche (Ferien/Feiertage): ${freiText}. Berücksichtige das bei der Bewertung, wie viel gelernt wurde.
Lerntage: ${JSON.stringify(kompakt)}
Vokabeln: ${v.alle} im Karteikasten, ${v.neu} neu diese Woche, ${v.sicher} sicher gelernt, ${v.faellig} gerade fällig.
Anstehende Prüfungen: ${pruefungen.map((x) => `${x.fach} ${x.art} am ${x.datum}`).join('; ') || 'keine eingetragen'}
Ton: sachlich, warm, ehrlich, ohne Übertreibung, keine Diagnosen, nichts erfinden, was nicht in den Daten steht. Stärken und Anstrengung würdigen, Baustellen klar benennen.
Antworte nur mit JSON: {"ueberblick":"2-3 Sätze","faecher":[{"fach":"","themen":"","stand":"kurz: sicher / wird besser / braucht Übung, mit Begründung"}],"fortschritte":"1-2 Sätze","baustellen":"1-2 Sätze","naechsteWoche":"konkreter Vorschlag, z. B. Prüfungsvorbereitung","tippsFuerEltern":["1-2 kurze Tipps, wie die Eltern unterstützen können, z. B. sich etwas erklären lassen, Anstrengung loben"]}`;
    const msg = await ki().messages.create({ model: MODELL(), max_tokens: 3000, messages: [{ role: 'user', content: prompt }] });
    text = jsonAus(textAus(msg));
  }
  const inhalt = { von, bis, ...statistik, bericht: text };
  await db()`insert into wochenberichte (kind_id, woche, inhalt) values (${kind.id}, ${von}, ${db().json(inhalt)})
    on conflict (kind_id, woche) do update set inhalt = excluded.inhalt, erstellt_am = now()`;
  return inhalt;
}

export function berichtAlsText(name, b) {
  const z = [`${name} – Woche vom ${datum(b.von)} bis ${datum(b.bis)}`, ''];
  z.push(`Lerntage mit Ace: ${b.aktiveTage} · abgeschlossene Sitzungen: ${b.abgeschlossen}`);
  if (b.schulfrei && b.schulfrei !== 'keine') z.push(`Schulfrei: ${b.schulfrei}`);
  z.push(`Vokabeln: ${b.vokabeln.neu} neu, ${b.vokabeln.sicher} von ${b.vokabeln.alle} sicher gelernt`);
  if (b.pruefungen?.length) z.push(`Anstehend: ${b.pruefungen.map((x) => `${x.fach} ${x.art} (${datum(x.datum)})`).join(', ')}`);
  z.push('');
  if (!b.bericht) { z.push(`Diese Woche hat ${name} nicht mit Ace gelernt.${b.schulfrei && b.schulfrei !== 'keine' ? ' In den Ferien ist eine Pause völlig in Ordnung.' : ''} Vielleicht hilft ein fester Termin, zum Beispiel direkt nach dem Mittagessen, und ein Start mit nur 5 Minuten.`); return z.join('\n'); }
  const r = b.bericht;
  z.push(r.ueberblick, '');
  for (const f of r.faecher || []) z.push(`• ${f.fach}: ${f.themen} – ${f.stand}`);
  z.push('', `Fortschritte: ${r.fortschritte}`, `Baustellen: ${r.baustellen}`, `Nächste Woche: ${r.naechsteWoche}`);
  if (r.tippsFuerEltern?.length) z.push('', 'Tipps für euch:', ...r.tippsFuerEltern.map((t) => `• ${t}`));
  return z.join('\n');
}
