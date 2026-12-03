// Worauf es beim Vokabellernen ankommt – Standardregeln pro Fach, Eltern können sie ersetzen oder ergänzen.
export const STANDARD_REGELN = {
  Latein: 'Bei Verben immer alle Stammformen mitlernen (z. B. vertere, verto, verti, versum: drehen, wenden). Bei Nomen immer Genitiv Singular und Geschlecht (z. B. carmen, carminis, n.: das Lied, das Gedicht). Bei Adjektiven alle drei Endungen (bonus, bona, bonum).',
  Englisch: 'Bei unregelmäßigen Verben alle drei Formen mitlernen (go, went, gone). Auf die richtige Schreibweise achten.',
  Französisch: 'Nomen immer mit Artikel lernen (le livre, la table). Bei unregelmäßigen Verben die wichtigsten Formen.',
  Spanisch: 'Nomen immer mit Artikel lernen (el libro, la mesa).'
};
const norm = (s) => String(s || '').toLowerCase().slice(0, 3);

/** Regeln als Liste [{fach, regel}]: Zeilen der Eltern im Format „Fach: Regel“, sonst Standard für die Vokabelfächer. */
export function vokabelRegeln(p = {}) {
  const eigene = String(p.vokabelregeln || '').split('\n').map((z) => z.trim()).filter(Boolean).map((z) => {
    const m = z.match(/^([A-Za-zÄÖÜäöüß ]{2,20}):\s*(.+)$/);
    return m ? { fach: m[1].trim(), regel: m[2].trim() } : { fach: '', regel: z };
  });
  const faecher = `${p.vokabelfaecher || ''},${p.sprachen || ''}`.split(/[,;/]+/).map((x) => x.trim()).filter(Boolean);
  const std = Object.entries(STANDARD_REGELN)
    .filter(([f]) => faecher.some((x) => norm(x) === norm(f)))
    .filter(([f]) => !eigene.some((e) => norm(e.fach) === norm(f)))
    .map(([fach, regel]) => ({ fach, regel }));
  return [...eigene, ...std];
}
export function regelFuer(fach, p) {
  const l = vokabelRegeln(p);
  const r = l.filter((x) => !x.fach || norm(x.fach) === norm(fach)).map((x) => x.regel);
  if (!r.length && STANDARD_REGELN[Object.keys(STANDARD_REGELN).find((f) => norm(f) === norm(fach))]) return STANDARD_REGELN[Object.keys(STANDARD_REGELN).find((f) => norm(f) === norm(fach))];
  return r.join(' ');
}
export const regelnText = (p) => { const l = vokabelRegeln(p); return l.length ? l.map((x) => `${x.fach ? x.fach + ': ' : ''}${x.regel}`).join('\n') : 'keine besonderen Vorgaben'; };
