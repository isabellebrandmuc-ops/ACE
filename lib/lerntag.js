import { db } from './db';
import { heute } from './zeit';

export async function lerntag(kid, tag = heute()) {
  const [t] = await db()`select kind_id, tag, auswertung as analyse, erledigt, chat, abschluss, material, aufgaben, reflexion, fokusrunden, anleitung, hausaufgaben from lerntage where kind_id = ${kid} and tag = ${tag}`;
  return t || { kind_id: kid, tag, analyse: null, erledigt: {}, chat: [], abschluss: null, material: [], aufgaben: {}, reflexion: null, fokusrunden: 0, anleitung: null, hausaufgaben: null };
}
export async function speichern(t) {
  await db()`insert into lerntage (kind_id, tag, auswertung, erledigt, chat, abschluss, material, aufgaben, reflexion, fokusrunden, anleitung, hausaufgaben, aktualisiert_am)
    values (${t.kind_id}, ${t.tag}, ${t.analyse == null ? null : db().json(t.analyse)}, ${db().json(t.erledigt || {})}, ${db().json(t.chat || [])}, ${t.abschluss == null ? null : db().json(t.abschluss)}, ${db().json(t.material || [])}, ${db().json(t.aufgaben || {})}, ${t.reflexion == null ? null : db().json(t.reflexion)}, ${t.fokusrunden || 0}, ${t.anleitung == null ? null : db().json(t.anleitung)}, ${t.hausaufgaben == null ? null : db().json(t.hausaufgaben)}, now())
    on conflict (kind_id, tag) do update set auswertung = excluded.auswertung, erledigt = excluded.erledigt, chat = excluded.chat, abschluss = excluded.abschluss, material = excluded.material, aufgaben = excluded.aufgaben, reflexion = excluded.reflexion, fokusrunden = excluded.fokusrunden, anleitung = excluded.anleitung, hausaufgaben = excluded.hausaufgaben, aktualisiert_am = now()`;
}
export async function faelligeVokabeln(kid, tag = heute()) {
  const [r] = await db()`select count(*)::int as n from vokabeln where kind_id = ${kid} and faellig <= ${tag}`;
  return r.n;
}
