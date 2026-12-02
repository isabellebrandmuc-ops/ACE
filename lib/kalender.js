// Feiertage (berechnet) und Schulferien (KMK) je Bundesland.
// Ferien: KMK „Ferien im Schuljahr 2026/2027“ und „2027/2028“ (Stand 09.10.2025), Bayern zusätzlich laut Kultusministerium.
// Jedes Jahr im Herbst die Termine des übernächsten Schuljahrs ergänzen (kmk.org > Service > Ferienregelung).
import { plusTage, wochentag } from './zeit';

export const LAENDER = {
  BW: 'Baden-Württemberg', BY: 'Bayern', BE: 'Berlin', BB: 'Brandenburg', HB: 'Bremen', HH: 'Hamburg',
  HE: 'Hessen', MV: 'Mecklenburg-Vorpommern', NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen',
  RP: 'Rheinland-Pfalz', SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt', SH: 'Schleswig-Holstein', TH: 'Thüringen'
};
export function landCode(text = '') {
  const t = String(text).trim().toLowerCase();
  if (!t) return null;
  for (const [c, n] of Object.entries(LAENDER)) if (c.toLowerCase() === t || n.toLowerCase() === t) return c;
  if (t.startsWith('nrw')) return 'NW';
  if (t.includes('bayern') || t.includes('bavaria')) return 'BY';
  if (t.includes('württemberg')) return 'BW';
  return null;
}

// [Name, erster Tag, letzter Tag]
const F = (n, a, b = a) => [n, a, b];
export const FERIEN = {
  BW: [F('Herbstferien', '2026-10-26', '2026-10-31'), F('Weihnachtsferien', '2026-12-23', '2027-01-09'), F('Unterrichtsfreier Tag', '2027-03-25'), F('Osterferien', '2027-03-30', '2027-04-03'), F('Pfingstferien', '2027-05-18', '2027-05-29'), F('Sommerferien', '2027-07-29', '2027-09-11'),
    F('Herbstferien', '2027-11-02', '2027-11-06'), F('Weihnachtsferien', '2027-12-23', '2028-01-08'), F('Osterferien', '2028-04-13', '2028-04-22'), F('Pfingstferien', '2028-06-06', '2028-06-17'), F('Sommerferien', '2028-07-27', '2028-09-09')],
  BY: [F('Herbstferien', '2026-11-02', '2026-11-06'), F('Weihnachtsferien', '2026-12-24', '2027-01-08'), F('Frühjahrsferien', '2027-02-08', '2027-02-12'), F('Osterferien', '2027-03-22', '2027-04-02'), F('Pfingstferien', '2027-05-18', '2027-05-28'), F('Sommerferien', '2027-08-02', '2027-09-13'),
    F('Herbstferien', '2027-11-02', '2027-11-05'), F('Weihnachtsferien', '2027-12-24', '2028-01-07'), F('Frühjahrsferien', '2028-02-28', '2028-03-03'), F('Osterferien', '2028-04-10', '2028-04-21'), F('Pfingstferien', '2028-06-06', '2028-06-16'), F('Sommerferien', '2028-07-31', '2028-09-11')],
  BE: [F('Herbstferien', '2026-10-19', '2026-10-31'), F('Weihnachtsferien', '2026-12-23', '2027-01-02'), F('Winterferien', '2027-02-01', '2027-02-06'), F('Osterferien', '2027-03-22', '2027-04-02'), F('Unterrichtsfreier Tag', '2027-05-07'), F('Pfingstferien', '2027-05-18', '2027-05-19'), F('Sommerferien', '2027-07-01', '2027-08-14'),
    F('Herbstferien', '2027-10-11', '2027-10-23'), F('Weihnachtsferien', '2027-12-22', '2027-12-31'), F('Winterferien', '2028-01-31', '2028-02-05'), F('Osterferien', '2028-04-10', '2028-04-22'), F('Unterrichtsfreier Tag', '2028-05-26'), F('Pfingstferien', '2028-06-01', '2028-06-02'), F('Sommerferien', '2028-07-01', '2028-08-12')],
  BB: [F('Herbstferien', '2026-10-19', '2026-10-30'), F('Weihnachtsferien', '2026-12-23', '2027-01-02'), F('Winterferien', '2027-02-01', '2027-02-06'), F('Osterferien', '2027-03-22', '2027-04-03'), F('Pfingstferien', '2027-05-18'), F('Sommerferien', '2027-07-01', '2027-08-14'),
    F('Herbstferien', '2027-10-11', '2027-10-23'), F('Weihnachtsferien', '2027-12-23', '2027-12-31'), F('Winterferien', '2028-01-31', '2028-02-05'), F('Osterferien', '2028-04-10', '2028-04-22'), F('Unterrichtsfreier Tag', '2028-05-26'), F('Sommerferien', '2028-06-29', '2028-08-12')],
  HB: [F('Herbstferien', '2026-10-12', '2026-10-24'), F('Weihnachtsferien', '2026-12-23', '2027-01-09'), F('Winterferien', '2027-02-01', '2027-02-02'), F('Osterferien', '2027-03-22', '2027-04-03'), F('Unterrichtsfreier Tag', '2027-05-07'), F('Pfingstferien', '2027-05-18'), F('Sommerferien', '2027-07-08', '2027-08-18'),
    F('Herbstferien', '2027-10-18', '2027-10-30'), F('Weihnachtsferien', '2027-12-23', '2028-01-08'), F('Winterferien', '2028-01-31', '2028-02-01'), F('Osterferien', '2028-04-10', '2028-04-22'), F('Unterrichtsfreier Tag', '2028-05-26'), F('Pfingstferien', '2028-06-06'), F('Sommerferien', '2028-07-20', '2028-08-30')],
  HH: [F('Herbstferien', '2026-10-19', '2026-10-30'), F('Weihnachtsferien', '2026-12-21', '2027-01-01'), F('Winterferien', '2027-01-29'), F('Frühjahrsferien', '2027-03-01', '2027-03-12'), F('Pfingstferien', '2027-05-07', '2027-05-14'), F('Sommerferien', '2027-07-01', '2027-08-11'),
    F('Herbstferien', '2027-10-11', '2027-10-22'), F('Weihnachtsferien', '2027-12-20', '2027-12-31'), F('Winterferien', '2028-01-28'), F('Frühjahrsferien', '2028-03-06', '2028-03-17'), F('Pfingstferien', '2028-05-22', '2028-05-26'), F('Sommerferien', '2028-07-03', '2028-08-11')],
  HE: [F('Herbstferien', '2026-10-05', '2026-10-17'), F('Weihnachtsferien', '2026-12-23', '2027-01-12'), F('Osterferien', '2027-03-22', '2027-04-02'), F('Sommerferien', '2027-06-28', '2027-08-06'),
    F('Herbstferien', '2027-10-04', '2027-10-16'), F('Weihnachtsferien', '2027-12-23', '2028-01-11'), F('Osterferien', '2028-04-03', '2028-04-14'), F('Sommerferien', '2028-07-03', '2028-08-11')],
  MV: [F('Herbstferien', '2026-10-15', '2026-10-24'), F('Weihnachtsferien', '2026-12-21', '2027-01-02'), F('Winterferien', '2027-02-08', '2027-02-19'), F('Osterferien', '2027-03-24', '2027-04-02'), F('Unterrichtsfreier Tag', '2027-05-07'), F('Pfingstferien', '2027-05-14', '2027-05-18'), F('Sommerferien', '2027-07-05', '2027-08-14'),
    F('Herbstferien', '2027-10-14', '2027-10-23'), F('Weihnachtsferien', '2027-12-22', '2028-01-04'), F('Winterferien', '2028-02-05', '2028-02-18'), F('Osterferien', '2028-04-12', '2028-04-21'), F('Unterrichtsfreier Tag', '2028-05-26'), F('Pfingstferien', '2028-06-02', '2028-06-06'), F('Sommerferien', '2028-06-26', '2028-08-05')],
  NI: [F('Herbstferien', '2026-10-12', '2026-10-24'), F('Weihnachtsferien', '2026-12-23', '2027-01-09'), F('Winterferien', '2027-02-01', '2027-02-02'), F('Osterferien', '2027-03-22', '2027-04-03'), F('Unterrichtsfreier Tag', '2027-05-07'), F('Pfingstferien', '2027-05-18'), F('Sommerferien', '2027-07-08', '2027-08-18'),
    F('Herbstferien', '2027-10-16', '2027-10-30'), F('Weihnachtsferien', '2027-12-23', '2028-01-08'), F('Winterferien', '2028-01-31', '2028-02-01'), F('Osterferien', '2028-04-10', '2028-04-22'), F('Unterrichtsfreier Tag', '2028-05-26'), F('Pfingstferien', '2028-06-06'), F('Sommerferien', '2028-07-20', '2028-08-30')],
  NW: [F('Herbstferien', '2026-10-17', '2026-10-31'), F('Weihnachtsferien', '2026-12-23', '2027-01-06'), F('Osterferien', '2027-03-22', '2027-04-03'), F('Pfingstferien', '2027-05-18'), F('Sommerferien', '2027-07-19', '2027-08-31'),
    F('Herbstferien', '2027-10-23', '2027-11-06'), F('Weihnachtsferien', '2027-12-24', '2028-01-08'), F('Osterferien', '2028-04-10', '2028-04-22'), F('Sommerferien', '2028-07-10', '2028-08-22')],
  RP: [F('Herbstferien', '2026-10-05', '2026-10-16'), F('Weihnachtsferien', '2026-12-23', '2027-01-08'), F('Osterferien', '2027-03-22', '2027-04-02'), F('Sommerferien', '2027-06-28', '2027-08-06'),
    F('Herbstferien', '2027-10-04', '2027-10-15'), F('Weihnachtsferien', '2027-12-23', '2028-01-07'), F('Osterferien', '2028-04-10', '2028-04-21'), F('Sommerferien', '2028-07-03', '2028-08-11')],
  SL: [F('Herbstferien', '2026-10-05', '2026-10-16'), F('Weihnachtsferien', '2026-12-21', '2026-12-31'), F('Winterferien', '2027-02-08', '2027-02-12'), F('Osterferien', '2027-03-30', '2027-04-09'), F('Sommerferien', '2027-06-28', '2027-08-06'),
    F('Herbstferien', '2027-10-04', '2027-10-15'), F('Weihnachtsferien', '2027-12-20', '2027-12-31'), F('Winterferien', '2028-02-21', '2028-02-29'), F('Osterferien', '2028-04-12', '2028-04-21'), F('Sommerferien', '2028-07-03', '2028-08-11')],
  SN: [F('Herbstferien', '2026-10-12', '2026-10-24'), F('Weihnachtsferien', '2026-12-23', '2027-01-02'), F('Winterferien', '2027-02-08', '2027-02-19'), F('Osterferien', '2027-03-26', '2027-04-02'), F('Unterrichtsfreier Tag', '2027-05-07'), F('Pfingstferien', '2027-05-15', '2027-05-18'), F('Sommerferien', '2027-07-10', '2027-08-20'),
    F('Herbstferien', '2027-10-11', '2027-10-23'), F('Weihnachtsferien', '2027-12-23', '2028-01-01'), F('Winterferien', '2028-02-14', '2028-02-26'), F('Osterferien', '2028-04-14', '2028-04-22'), F('Unterrichtsfreier Tag', '2028-05-26'), F('Sommerferien', '2028-07-22', '2028-09-01')],
  ST: [F('Herbstferien', '2026-10-19', '2026-10-30'), F('Weihnachtsferien', '2026-12-21', '2027-01-02'), F('Winterferien', '2027-02-01', '2027-02-06'), F('Osterferien', '2027-03-22', '2027-03-27'), F('Pfingstferien', '2027-05-15', '2027-05-22'), F('Sommerferien', '2027-07-10', '2027-08-20'),
    F('Herbstferien', '2027-10-18', '2027-10-23'), F('Weihnachtsferien', '2027-12-20', '2027-12-31'), F('Winterferien', '2028-02-07', '2028-02-12'), F('Osterferien', '2028-04-10', '2028-04-22'), F('Pfingstferien', '2028-06-03', '2028-06-10'), F('Sommerferien', '2028-07-22', '2028-09-01')],
  SH: [F('Herbstferien', '2026-10-12', '2026-10-24'), F('Weihnachtsferien', '2026-12-21', '2027-01-06'), F('Osterferien', '2027-03-30', '2027-04-10'), F('Unterrichtsfreier Tag', '2027-05-07'), F('Sommerferien', '2027-07-03', '2027-08-14'),
    F('Herbstferien', '2027-10-11', '2027-10-23'), F('Weihnachtsferien', '2027-12-23', '2028-01-08'), F('Osterferien', '2028-04-03', '2028-04-15'), F('Unterrichtsfreier Tag', '2028-05-26'), F('Sommerferien', '2028-06-24', '2028-08-04')],
  TH: [F('Herbstferien', '2026-10-12', '2026-10-24'), F('Weihnachtsferien', '2026-12-23', '2027-01-02'), F('Winterferien', '2027-02-01', '2027-02-06'), F('Osterferien', '2027-03-22', '2027-04-03'), F('Unterrichtsfreier Tag', '2027-05-07'), F('Sommerferien', '2027-07-10', '2027-08-20'),
    F('Herbstferien', '2027-10-09', '2027-10-23'), F('Weihnachtsferien', '2027-12-23', '2027-12-31'), F('Winterferien', '2028-02-07', '2028-02-12'), F('Osterferien', '2028-04-03', '2028-04-15'), F('Unterrichtsfreier Tag', '2028-05-26'), F('Sommerferien', '2028-07-22', '2028-09-01')]
};
export const FERIEN_DATEN_BIS = '2028-09-15';

// Ostersonntag (Gauß/Meeus)
function ostern(j) {
  const a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const monat = Math.floor((h + l - 7 * m + 114) / 31), tag = ((h + l - 7 * m + 114) % 31) + 1;
  return `${j}-${String(monat).padStart(2, '0')}-${String(tag).padStart(2, '0')}`;
}
const ALLE = Object.keys(LAENDER);
export function feiertage(jahr, land) {
  const o = ostern(jahr), d = (md) => `${jahr}-${md}`;
  // Buß- und Bettag: Mittwoch vor dem 23. November
  let buss = d('11-22'); while (wochentag(buss) !== 'Mi') buss = plusTage(buss, -1);
  const liste = [
    ['Neujahr', d('01-01'), ALLE], ['Heilige Drei Könige', d('01-06'), ['BW', 'BY', 'ST']], ['Internationaler Frauentag', d('03-08'), ['BE', 'MV']],
    ['Karfreitag', plusTage(o, -2), ALLE], ['Ostermontag', plusTage(o, 1), ALLE], ['Tag der Arbeit', d('05-01'), ALLE],
    ['Christi Himmelfahrt', plusTage(o, 39), ALLE], ['Pfingstmontag', plusTage(o, 50), ALLE], ['Fronleichnam', plusTage(o, 60), ['BW', 'BY', 'HE', 'NW', 'RP', 'SL']],
    ['Mariä Himmelfahrt', d('08-15'), ['SL', 'BY']], ['Weltkindertag', d('09-20'), ['TH']], ['Tag der Deutschen Einheit', d('10-03'), ALLE],
    ['Reformationstag', d('10-31'), ['BB', 'HB', 'HH', 'MV', 'NI', 'SN', 'ST', 'SH', 'TH']], ['Allerheiligen', d('11-01'), ['BW', 'BY', 'NW', 'RP', 'SL']],
    ['Buß- und Bettag', buss, ['SN', 'BY']], // in Bayern kein gesetzlicher Feiertag, aber unterrichtsfrei
    ['1. Weihnachtstag', d('12-25'), ALLE], ['2. Weihnachtstag', d('12-26'), ALLE]
  ];
  return liste.filter(([, , l]) => !land || l.includes(land)).map(([name, tag]) => ({ name, tag }));
}

/** Was ist an diesem Tag? null = normaler Schultag (Mo–Fr). */
export function schulfrei(iso, land) {
  const wt = wochentag(iso);
  if (land) {
    const fe = (FERIEN[land] || []).find(([, a, b]) => iso >= a && iso <= b);
    if (fe) return { art: 'ferien', name: fe[0], von: fe[1], bis: fe[2] };
    const ft = feiertage(Number(iso.slice(0, 4)), land).find((f) => f.tag === iso);
    if (ft) return { art: 'feiertag', name: ft.name };
  }
  if (wt === 'Sa' || wt === 'So') return { art: 'wochenende', name: 'Wochenende' };
  return null;
}
export function naechsterSchultagLand(iso, land) {
  let x = iso;
  for (let i = 0; i < 120; i++) { x = plusTage(x, 1); if (!schulfrei(x, land)) return x; }
  return plusTage(iso, 1);
}
/** Nächste Ferien (oder laufende) ab Datum. */
export function naechsteFerien(iso, land) {
  const fe = (FERIEN[land] || []).filter(([n, , b]) => b >= iso && n !== 'Unterrichtsfreier Tag').sort((a, b) => a[1].localeCompare(b[1]))[0];
  return fe ? { name: fe[0], von: fe[1], bis: fe[2] } : null;
}
/** Freie Tage (Ferien, Feiertage) in einem Zeitraum, ohne Wochenenden. */
export function freieTageImZeitraum(von, bis, land) {
  const out = []; let x = von;
  while (x <= bis) { const s = schulfrei(x, land); if (s && s.art !== 'wochenende') out.push({ tag: x, ...s }); x = plusTage(x, 1); }
  return out;
}
export function schultageBis(von, bis, land) {
  let n = 0, x = von;
  while (x < bis) { x = plusTage(x, 1); if (x < bis && !schulfrei(x, land)) n++; }
  return n;
}
