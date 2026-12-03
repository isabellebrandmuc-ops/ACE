import postgres from 'postgres';

const g = globalThis;
function make() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error('DATABASE_URL ist nicht gesetzt');
  const local = /localhost|127\.0\.0\.1/.test(url);
  return postgres(url, { ssl: local ? false : 'require', prepare: false, max: 5, idle_timeout: 20 });
}
export function db() {
  if (!g.__aceSql) g.__aceSql = make();
  return g.__aceSql;
}

import { SCHEMA } from './schema';
/** Legt Tabellen an bzw. aktualisiert sie (einmal pro Server-Start). */
export function schemaBereit() {
  if (!g.__aceSchema) g.__aceSchema = db().unsafe('select pg_advisory_xact_lock(424242);\n' + SCHEMA).then(() => true).catch((e) => { g.__aceSchema = null; throw e; });
  return g.__aceSchema;
}
/** Liest einen internen Wert oder legt ihn beim ersten Mal an. */
export async function einstellung(name, erzeugen) {
  await schemaBereit();
  await db()`insert into app_einstellungen (schluessel, wert) values (${name}, ${erzeugen()}) on conflict (schluessel) do nothing`;
  const [r] = await db()`select wert from app_einstellungen where schluessel = ${name}`;
  return r.wert;
}
export async function setzeEinstellung(name, wert) {
  await schemaBereit();
  await db()`insert into app_einstellungen (schluessel, wert) values (${name}, ${wert}) on conflict (schluessel) do update set wert = excluded.wert`;
}
