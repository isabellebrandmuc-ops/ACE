import { db } from './db';

export const PUNKTE = { punkt: 10, alles: 30, note: 20, serie5: 50 };

/** Punkte für erledigte Tagesplan-Punkte vergeben (jeder Grund nur einmal pro Tag). */
export async function punkteFuerPlan(kind, plan, tag, serie = 0) {
  if (!plan?.liste?.length) return;
  for (const x of plan.liste.filter((x) => x.erledigt)) {
    await db()`insert into punkte (kind_id, tag, grund, punkte) values (${kind.id}, ${tag}, ${'plan:' + x.id}, ${PUNKTE.punkt}) on conflict do nothing`;
  }
  if (plan.liste.every((x) => x.erledigt)) await db()`insert into punkte (kind_id, tag, grund, punkte) values (${kind.id}, ${tag}, 'plan:alles', ${PUNKTE.alles}) on conflict do nothing`;
  if (serie > 0 && serie % 5 === 0) await db()`insert into punkte (kind_id, tag, grund, punkte) values (${kind.id}, ${tag}, ${'serie:' + serie}, ${PUNKTE.serie5}) on conflict do nothing`;
}

export async function punkteStand(kindId) {
  const [p] = await db()`select coalesce(sum(punkte), 0)::int as s from punkte where kind_id = ${kindId}`;
  const [e] = await db()`select coalesce(sum(kosten), 0)::int as s from einloesungen where kind_id = ${kindId} and status <> 'abgelehnt'`;
  const [h] = await db()`select coalesce(sum(punkte), 0)::int as s from punkte where kind_id = ${kindId} and tag = current_date`;
  return { gesammelt: p.s, ausgegeben: e.s, stand: p.s - e.s, heute: h.s };
}

const GRUND = { 'plan:alles': 'Alles im Tagesplan geschafft', 'plan:check': 'Hausaufgaben-Check', 'plan:heft': 'Heftfotos hochgeladen', 'plan:stoff': 'Stoff wiederholt', 'plan:ueben': 'Übungen gemacht', 'plan:ha': 'Hausaufgaben erledigt', 'plan:morgen': 'Nächsten Tag vorbereitet' };
export const grundText = (g) => GRUND[g] || (g.startsWith('plan:vok') ? 'Vokabeln gelernt' : g.startsWith('plan:pr-') ? 'Prüfung vorbereitet' : g.startsWith('serie:') ? `${g.slice(6)} Tage am Stück` : g.startsWith('note:') ? 'Note eingetragen' : g.startsWith('bonus:') ? `Extra von deinen Eltern: ${g.split(':').slice(2).join(':')}` : g);
