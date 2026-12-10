import { ki, MODELL } from './ai';

const WEB = { type: 'web_search_20250305', name: 'web_search', max_uses: 3 };
export const WEB_REGEL = `
WEBSUCHE
Du kannst im Internet suchen (web_search). Nutze das nur, wenn du etwas Aktuelles oder Spezielles nachschlagen musst, das du nicht sicher weißt (z. B. Daten, Fakten zu einem Thema, Erklärvideos, Definitionen aus dem Lehrplan). Für normalen Schulstoff brauchst du es nicht. Sag dem Kind kurz, woher die Information kommt (Seitenname), und prüfe, ob sie kindgerecht ist. Nie nach persönlichen Daten suchen.`;

/** Streamt eine Ace-Antwort (mit Websuche, falls verfügbar) und ruft danach fertig(antwort) auf. */
export function antwortStream({ system, messages, maxTokens = 4000, web = true, fertig }) {
  const enc = new TextEncoder();
  return new ReadableStream({
    async start(ctrl) {
      let antwort = '';
      const lauf = async (mitWeb) => {
        const stream = ki().messages.stream({ model: MODELL(), max_tokens: maxTokens, system, messages, ...(mitWeb ? { tools: [WEB] } : {}) });
        let sucht = false;
        for await (const ev of stream) {
          if (ev.type === 'content_block_start' && ev.content_block?.type === 'server_tool_use' && !sucht) {
            sucht = true; ctrl.enqueue(enc.encode(antwort ? '' : '🔎 ')); // kleines Zeichen, dass Ace nachschlägt
          }
          if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') { antwort += ev.delta.text; ctrl.enqueue(enc.encode(ev.delta.text)); }
        }
        const fin = await stream.finalMessage().catch(() => null);
        if (fin?.stop_reason === 'max_tokens') console.warn('Antwort abgeschnitten', fin.usage);
      };
      try {
        try { await lauf(web); }
        catch (e) {
          if (web && !antwort && /web.?search|tool/i.test(String(e?.message || e))) { console.warn('Websuche nicht verfügbar, ohne weiter:', e?.message); await lauf(false); }
          else throw e;
        }
        await fertig?.(antwort);
      } catch (e) {
        console.error(e);
        if (!antwort) ctrl.enqueue(enc.encode('Ups, ich hatte gerade einen Aussetzer. Schick deine Nachricht bitte nochmal.'));
      }
      ctrl.close();
    }
  });
}
