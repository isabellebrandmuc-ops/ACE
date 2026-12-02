export const WT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export const SCHULTAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr'];
export const WT_LANG = { Mo: 'Montag', Di: 'Dienstag', Mi: 'Mittwoch', Do: 'Donnerstag', Fr: 'Freitag', Sa: 'Samstag', So: 'Sonntag' };
export function heute(tz = process.env.APP_TIMEZONE || 'Europe/Berlin') {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
const toUTC = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
export const wochentag = (iso) => WT[toUTC(iso).getUTCDay()];
export function plusTage(iso, n) { const d = toUTC(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
export function naechsterSchultag(iso) { let x = iso; do { x = plusTage(x, 1); } while (!SCHULTAGE.includes(wochentag(x))); return x; }
export const INTERVALLE = [0, 1, 2, 4, 7, 14];
