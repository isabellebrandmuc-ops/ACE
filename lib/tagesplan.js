import { db } from './db';
import { heute, plusTage } from './zeit';
import { kalenderInfo } from './ai';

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
  const ha = t?.analyse?.hausaufgaben || [];
  if (!kal.frei) {
    liste.push({ id: 'heft', titel: 'Heftfotos von heute hochladen', auto: true,
      erledigt: !!(t?.analyse || (t?.material || []).length), hinweis: 'Hefteinträge und Hausaufgabenheft fotografieren' });
    liste.push({ id: 'stoff', titel: 'Stoff von heute wiederholen', erledigt: !!manuell.stoff,
      auftrag: 'Lass uns den Stoff von heute durchgehen. Frag mich ab, immer nur eine Frage.' });
    liste.push({ id: 'ueben', titel: 'Übungsaufgaben machen', erledigt: !!manuell.ueben,
      auftrag: 'Gib mir ein paar kurze Übungsaufgaben zum Stoff von heute, gemischt, immer nur eine auf einmal.' });
    const haErledigt = ha.length ? ha.every((_, i) => t?.erledigt?.[i]) : !!manuell.ha;
    liste.push({ id: 'ha', titel: 'Hausaufgaben erledigen', auto: ha.length > 0, erledigt: haErledigt,
      hinweis: ha.length ? `${ha.filter((_, i) => t?.erledigt?.[i]).length} von ${ha.length} abgehakt` : 'Abhaken, wenn alle fertig sind',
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
  if (kal.naechster === plusTage(tag, 1)) {
    liste.push({ id: 'morgen', titel: 'Für den nächsten Schultag vorbereiten', erledigt: !!manuell.morgen,
      hinweis: 'Stundenplan, Tasche, Material', auftrag: 'Bereite mich auf den nächsten Schultag vor.' });
  }
  return { liste, erledigt: liste.filter((x) => x.erledigt).length, gesamt: liste.length, frei: kal.frei };
}

export function tagesplanText(plan) {
  const offen = plan.liste.filter((x) => !x.erledigt).map((x) => x.titel + (x.hinweis ? ` (${x.hinweis})` : ''));
  return `Tagesplan heute: ${plan.erledigt} von ${plan.gesamt} erledigt.${offen.length ? ' Noch offen: ' + offen.join('; ') : ' Alles erledigt!'}`;
}
