import { db } from './db';
import { heute } from './zeit';

// Tageslimits pro Familie (alle Kinder zusammen). Über Umgebungsvariablen anpassbar.
const LIMITS = {
  chat: () => Number(process.env.LIMIT_CHAT_PRO_TAG || 120),
  fotos: () => Number(process.env.LIMIT_FOTOS_PRO_TAG || 12),
  abschluss: () => Number(process.env.LIMIT_ABSCHLUSS_PRO_TAG || 10),
  scans: () => Number(process.env.LIMIT_SCANS_PRO_TAG || 40)
};
const TEXT = {
  chat: 'Für heute ist genug gelernt: Das Tageslimit eurer Familie ist erreicht. Morgen geht es weiter!',
  fotos: 'Für heute wurden schon genug Fotos ausgewertet. Morgen geht es weiter!',
  abschluss: 'Für heute wurden schon genug Sitzungen abgeschlossen.',
  scans: 'Für heute wurden schon sehr viele Dokumente ausgelesen. Morgen geht es weiter.'
};

/** Zählt eine KI-Anfrage. Gibt null zurück, wenn erlaubt, sonst eine Meldung. */
export async function verbrauche(familieId, art) {
  const [r] = await db().unsafe(
    `insert into ki_nutzung (familie_id, tag, ${art}) values ($1, $2, 1)
     on conflict (familie_id, tag) do update set ${art} = ki_nutzung.${art} + 1
     returning ${art} as n`,
    [familieId, heute()]
  );
  return r.n > LIMITS[art]() ? TEXT[art] : null;
}
export const ARTEN = Object.keys(LIMITS);
