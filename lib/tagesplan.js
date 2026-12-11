import { db } from './db';
import { heute, plusTage, wochentag } from './zeit';
import { kalenderInfo, anstehendePruefungen } from './ai';
import { hausaufgabenListe } from './hausaufgaben';

/** Fächer, in denen täglich Vokabeln gelernt werden (Eltern-Einstellung, sonst die Fremdsprachen). */
export function vokabelFaecher(p) {
  const roh = (p.vokabelfaecher || p.sprachen || '').split(/[,;\/]| und /).map((x) => x.trim()).filter(Boolean);
  return [...new Set(roh)].slice(0, 4);
}

/** Tagesplan: was das Kind heute erledigen soll, teils automatisch abgehakt. */
export async function tagesplan(kind, t, tag = heute()) {
  const kal = kalenderInfo(kind.profil, tag);
  const manuell = t?.aufgaben || {};
  const vok = await db()`select fach, count(*) filter (where faellig <= ${tag})::int as faellig,
      count(*) filter (where zuletzt_geuebt = ${tag})::int as geuebt, count(*)::int as alle
    from vokabeln where kind_id = ${kind.id} group by fach`;
  const zuFach = (f) => vok.filter((v) => (v.fach || '').toLowerCase().startsWith(f.toLowerCase().slice(0, 3)))
    .reduce((s, v) => ({ faellig: s.faellig + v.faellig, geuebt: s.geuebt + v.geuebt, alle: s.alle + v.alle }), { faellig: 0, geuebt: 0, alle: 0 });
  const liste = [];
  const haAlle = await hausaufgabenListe(kind.id, tag);
  const haBald = haAlle.filter((x) => !x.bis || x.bis <= kal.naechster); // bis zum nächsten Schultag (oder ohne Datum)
  const haListe = (t?.hausaufgaben?.liste || []).filter((x) => x.hat);
  if (!kal.frei) {
    liste.push({ id: 'check', titel: 'Hausaufgaben-Check: Was hast du heute auf?', auto: true, erledigt: !!t?.hausaufgaben,
      hinweis: t?.hausaufgaben ? (haListe.length ? `${haListe.length} Hausaufgabe${haListe.length > 1 ? 'n' : ''} eingetragen` : 'Heute keine Hausaufgaben') : 'Geh deine Fächer von heute durch' });
    liste.push({ id: 'heft', titel: 'Heftfotos von heute hochladen', auto: true,
      erledigt: !!(t?.analyse || (t?.material || []).length), hinweis: 'Hefteinträge und Hausaufgabenheft fotografieren' });
    liste.push({ id: 'stoff', titel: 'Stoff von heute wiederholen', erledigt: !!manuell.stoff,
      auftrag: 'Lass uns den Stoff von heute durchgehen. Frag mich ab, immer nur eine Frage.' });
    liste.push({ id: 'ueben', titel: 'Übungsaufgaben machen', erledigt: !!manuell.ueben,
      auftrag: 'Gib mir ein paar kurze Übungsaufgaben zum Stoff von heute, gemischt, immer nur eine auf einmal.' });
    const offenBald = haBald.filter((x) => !x.erledigt), spaeter = haAlle.filter((x) => !x.erledigt && x.bis && x.bis > kal.naechster);
    const haErledigt = haAlle.length ? offenBald.length === 0 : t?.hausaufgaben ? true : !!manuell.ha;
    liste.push({ id: 'ha', titel: 'Hausaufgaben erledigen', auto: haAlle.length > 0 || !!t?.hausaufgaben, erledigt: haErledigt,
      hinweis: haAlle.length ? `${offenBald.length ? `${offenBald.length} offen bis ${kal.naechster.split('-').reverse().slice(0, 2).join('.')}.` : 'Alles für den nächsten Schultag fertig'}${spaeter.length ? ` · ${spaeter.length} für später` : ''}` : t?.hausaufgaben ? 'Keine offenen' : 'Abhaken, wenn alle fertig sind',
      auftrag: 'Lass uns meine Hausaufgaben checken.' });
  }
  const faecher = vokabelFaecher(kind.profil);
  for (const f of faecher.length ? faecher : ['Vokabeln']) {
    const s = faecher.length ? zuFach(f) : vok.reduce((a, v) => ({ faellig: a.faellig + v.faellig, geuebt: a.geuebt + v.geuebt, alle: a.alle + v.alle }), { faellig: 0, geuebt: 0, alle: 0 });
    const id = 'vok-' + f.toLowerCase();
    const autoDone = s.alle > 0 && s.faellig === 0 && s.geuebt > 0;
    liste.push({ id, titel: faecher.length ? `Vokabeln ${f} lernen` : 'Vokabeln lernen', auto: s.alle > 0, vokabelFach: faecher.length ? f : null,
      erledigt: autoDone || (!s.alle && !!manuell[id]),
      hinweis: !s.alle ? 'Noch keine Vokabeln im Karteikasten: welche eintragen oder aus dem Heft übernehmen' : s.faellig ? `${s.faellig} heute fällig` : s.geuebt ? 'Alle fälligen geschafft' : 'Heute nichts fällig: kurz wiederholen',
      auftrag: `Frag mich meine ${faecher.length ? f + '-' : ''}Vokabeln ab.` });
  }
  // Prüfungen in den nächsten 10 Tagen: jeden Tag ein Stück vorbereiten
  anstehendePruefungen(kind.profil, tag, 10).filter((x) => x.datum > tag).forEach((x, i) => {
    const id = `pr-${x.datum}-${i}`;
    liste.push({ id, titel: `${x.fach}-${x.art || 'Prüfung'} vorbereiten`, erledigt: !!manuell[id], pruefung: true,
      hinweis: `${x.inTagen === 1 ? 'morgen' : `in ${x.inTagen} Tagen`}${x.thema ? ` · ${x.thema}` : ''}`,
      auftrag: `Hilf mir, mich auf die ${x.fach}-${x.art || 'Prüfung'} ${x.inTagen === 1 ? 'morgen' : `in ${x.inTagen} Tagen`} vorzubereiten${x.thema ? ` (Thema: ${x.thema})` : ''}. Was ist heute dran? Fang gleich mit dem ersten Stück an.` });
  });
  // Nächsten Schultag vorbereiten: am Tag davor, am Wochenende ab Freitag
  const bisNaechster = kal.naechster && kal.naechster <= plusTage(tag, 3);
  if (kal.naechster === plusTage(tag, 1) || (bisNaechster && ['Fr', 'Sa', 'So'].includes(wochentag(tag)))) {
    liste.push({ id: 'morgen', titel: 'Nächsten Schultag vorbereiten', erledigt: !!manuell.morgen,
      hinweis: 'Jedes Fach: letzte Stunde nachlesen, wiederholen, Tasche packen', auftrag: 'Bereite mich auf den nächsten Schultag vor. Geh mit mir jedes Fach durch: Was war in der letzten Stunde dran, was soll ich mir nochmal durchlesen oder wiederholen, was muss in die Tasche?' });
  }
  // Konkrete Anleitungen (von Ace erstellt) an die Punkte hängen
  const a = t?.anleitung?.punkte || {};
  for (const x of liste) {
    const g = a[x.id] || (x.pruefung ? a.pruefung : null);
    if (g?.schritte?.length) { x.schritte = g.schritte; if (g.auftrag) x.auftrag = g.auftrag; }
    if (x.id === 'morgen' && t?.anleitung?.morgenFaecher?.length) x.faecher = t.anleitung.morgenFaecher;
  }
  return { liste, erledigt: liste.filter((x) => x.erledigt).length, gesamt: liste.length, frei: kal.frei };
}

export function tagesplanText(plan) {
  const offen = plan.liste.filter((x) => !x.erledigt).map((x) => x.titel + (x.hinweis ? ` (${x.hinweis})` : ''));
  return `Tagesplan heute: ${plan.erledigt} von ${plan.gesamt} erledigt.${offen.length ? ' Noch offen: ' + offen.join('; ') : ' Alles erledigt!'}`;
}
