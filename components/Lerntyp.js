'use client';
import { useState } from 'react';
import { api } from '@/lib/api';

const FRAGEN = [
  ['Du sollst dir ein neues Wort merken. Was hilft dir am meisten?', { sehen: 'Es aufschreiben und anschauen', hoeren: 'Es ein paarmal laut sagen', machen: 'Es mit einer Bewegung verbinden', reden: 'Es jemandem erklären' }],
  ['Jemand erklärt dir den Weg. Was ist dir am liebsten?', { sehen: 'Eine Karte oder Skizze', hoeren: 'Eine genaue Beschreibung', machen: 'Einfach mitgehen', reden: 'Nachfragen, bis es klar ist' }],
  ['In welcher Stunde passt du am besten auf?', { sehen: 'Wenn viel an der Tafel steht', hoeren: 'Wenn die Lehrkraft spannend erzählt', machen: 'Bei Experimenten und Gruppenarbeit', reden: 'Wenn wir diskutieren' }],
  ['Wie lernst du am liebsten für eine Probe?', { sehen: 'Zusammenfassung mit Farben schreiben', hoeren: 'Mich abfragen lassen', machen: 'Übungsaufgaben rechnen', reden: 'Mit Freunden zusammen lernen' }],
  ['Du hast ein neues Spiel. Wie findest du heraus, wie es geht?', { sehen: 'Anleitung oder Video ansehen', hoeren: 'Mir erklären lassen', machen: 'Einfach losspielen', reden: 'Mit anderen darüber reden' }],
  ['Woran erinnerst du dich nach einem Ausflug am besten?', { sehen: 'An das, was ich gesehen habe', hoeren: 'An Gespräche und Geräusche', machen: 'An das, was wir gemacht haben', reden: 'An das, was ich erzählt habe' }],
  ['Was nervt dich beim Lernen am meisten?', { sehen: 'Unübersichtliche Seiten', hoeren: 'Laute Geräusche', machen: 'Lange still sitzen', reden: 'Allein vor mich hin lernen' }],
  ['Wie merkst du dir eine Telefonnummer?', { sehen: 'Ich sehe sie vor mir', hoeren: 'Ich sage sie mir vor', machen: 'Ich tippe sie in die Luft', reden: 'Ich bilde einen Satz daraus' }],
];
const NAMEN = { sehen: 'Sehen', hoeren: 'Hören', machen: 'Machen', reden: 'Reden' };
const TIPPS = { sehen: 'Mindmaps, Farben, Skizzen, Lernplakate, Erklärvideos', hoeren: 'Laut lesen, dich abfragen lassen, Merksätze aufsprechen', machen: 'Beim Lernen bewegen, Karteikarten sortieren, Aufgaben selbst lösen, Loci-Methode', reden: 'Ace oder anderen den Stoff erklären, Lernpartner, Fragen stellen' };

/** Freiwilliger Selbsttest: Wie lerne ich am liebsten? */
export default function Lerntyp({ vorher }) {
  const [start, setStart] = useState(false);
  const [i, setI] = useState(0);
  const [werte, setWerte] = useState({ sehen: 0, hoeren: 0, machen: 0, reden: 0 });
  const [ergebnis, setErgebnis] = useState(vorher || null);
  async function antwort(k) {
    const w = { ...werte, [k]: werte[k] + 1 }; setWerte(w);
    if (i + 1 < FRAGEN.length) setI(i + 1);
    else { try { const r = await api('/api/lernen/lerntyp', { werte: w }); setErgebnis(r.lerntyp); } catch { setErgebnis({ werte: w }); } setStart(false); }
  }
  const top = ergebnis ? Object.entries(ergebnis.werte).sort((a, b) => b[1] - a[1]) : [];
  return (
    <div className="karte">
      <h2>Wie lerne ich am liebsten?</h2>
      {!start && !ergebnis && <><p className="hinweis">Ein kurzer, freiwilliger Test mit 8 Fragen. Er zeigt, welche Wege dir beim Lernen am meisten Spaß machen. Ace nutzt das, um dir passende Tricks vorzuschlagen.</p><button onClick={() => setStart(true)}>Test starten</button></>}
      {start && (
        <>
          <p className="klein">Frage {i + 1} von {FRAGEN.length}</p>
          <p style={{ fontWeight: 800, fontSize: '1.1rem' }}>{FRAGEN[i][0]}</p>
          <div className="lt-antworten">{Object.entries(FRAGEN[i][1]).map(([k, t]) => <button key={k} className="rand" onClick={() => antwort(k)}>{t}</button>)}</div>
        </>
      )}
      {!start && ergebnis && (
        <>
          <div className="lt-balken">{top.map(([k, n]) => <div key={k}><span>{NAMEN[k]}</span><div className="fortschritt"><span style={{ width: `${(n / FRAGEN.length) * 100}%` }} /></div></div>)}</div>
          <p>Am liebsten lernst du durch <b>{NAMEN[top[0][0]]}</b>{top[1][1] > 0 ? <> und <b>{NAMEN[top[1][0]]}</b></> : null}.</p>
          <p className="hinweis">Probier zum Beispiel: {TIPPS[top[0][0]]}.</p>
          <p className="klein">Wichtig: Niemand ist nur ein „Lerntyp“. Am meisten bleibt hängen, wenn du verschiedene Wege mischst, zum Beispiel lesen, laut sagen und jemandem erklären.</p>
          <button className="rand klein-btn" onClick={() => { setI(0); setWerte({ sehen: 0, hoeren: 0, machen: 0, reden: 0 }); setStart(true); }}>Nochmal machen</button>
        </>
      )}
    </div>
  );
}
